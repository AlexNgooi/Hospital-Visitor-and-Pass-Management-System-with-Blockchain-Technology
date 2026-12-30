import { ToastNotice } from "../../components/ui/toast";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button, InputField } from "../../components/ui/primitives";
import { apiClient } from "../../lib/api-client";
import { savedSchema, settingsSchema, type Reason } from "./contracts";
import { LoadNotice, ReasonSelect } from "./data";
import { useRemote, useSave } from "./hooks";

/** Default deadlines apply only to future assignments. */
export function SettingsPage() {
  const settings = useRemote("/api/admin/settings", settingsSchema);
  return <div className="admin-page admin-task-page admin-pass-settings">
    <header className="admin-heading">
      <h1>Pass settings</h1>
      <Link className="button button-secondary" to="/admin/cards">
        <ArrowLeft size={17} aria-hidden="true" />Back to Pass management
      </Link>
    </header>
    <div className="admin-settings-scroll admin-task-fill" role="region" aria-label="Pass settings" tabIndex={0}>
      <section className="admin-card">
        <h2>Return deadline defaults</h2>
        <p className="muted">Changes apply to future passes only.</p>
        <LoadNotice busy={settings.busy} error={settings.error} reload={settings.reload} />
        {settings.data?.map(setting => <SettingRow key={setting.id} setting={setting}
          reload={settings.reload} disabled={Boolean(settings.error) || settings.busy} />)}
      </section>
    </div>
  </div>;
}

type Setting = { id: string; key: string; value: number | null; version: number };

/** Keep save feedback mounted while a refreshed version resets only the editable fields. */
function SettingRow({ setting, reload, disabled }: { setting: Setting; reload: () => void; disabled: boolean }) {
  const save = useSave(reload);
  return <>{save.message && <ToastNotice tone={save.tone}>{save.message}</ToastNotice>}<SettingEditor key={setting.version} setting={setting} save={save} disabled={disabled} /></>;
}

/** Each setting form retains its loaded version; stale writes receive a conflict and require a refreshed value. */
function SettingEditor({ setting, save, disabled }: { setting: Setting; save: ReturnType<typeof useSave>; disabled: boolean }) {
  const [value, setValue] = useState<number | "">(setting.value ?? ""), [noDeadline, setNoDeadline] = useState(setting.value === null), [reason, setReason] = useState<Reason>("POLICY_UPDATE");
  const choice = noDeadline ? null : value;
  // Enter and Save default share the same validation and versioned submission.
  const canSave = !disabled && !save.busy && choice !== setting.value &&
    (choice === null || (typeof choice === "number" && Number.isInteger(choice) && choice >= 1 && choice <= 720));
  const category = setting.key.replace("return_hours_", "");
  return <form className="admin-inline-form" onSubmit={event => {
    event.preventDefault();
    if (!canSave) return;
    void save.run(() => apiClient.command(`/api/admin/settings/${setting.id}`,
      { version: setting.version, value: choice, reason }, savedSchema, { method: "PATCH", authRequired: true }).execute());
  }}>
    <div className="admin-setting-category">
      <strong>{category}</strong>
      <small className="muted">Version {setting.version}</small>
    </div>
    <label className="admin-field">Default deadline
      <select aria-label={`${category} default deadline`} value={noDeadline ? "NONE" : "HOURS"}
        disabled={save.busy} onChange={event => setNoDeadline(event.target.value === "NONE")}>
        <option value="HOURS">Suggested deadline</option>
        <option value="NONE">No return deadline</option>
      </select>
    </label>
    {!noDeadline && <InputField id={`hours-${setting.id}`} label="Hours after issue"
      type="number" min={1} max={720} step={1} required disabled={save.busy} value={value}
      onChange={event => setValue(event.target.value === "" ? "" : Number(event.target.value))} />}
    <ReasonSelect value={reason} onChange={setReason} />
    <Button type="submit" busy={save.busy} disabled={!canSave}>Save default</Button>
  </form>;
}
