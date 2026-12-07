import { useEffect, useRef, useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Copy, Eye, EyeOff, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { Button, InputField } from "../../components/ui/primitives";
import { preserveToastInteraction } from "../../components/ui/dialog-feedback";
import { ToastNotice } from "../../components/ui/toast";
import { apiClient } from "../../lib/api-client";
import { ClientError, safeError } from "../../lib/errors";
import { formatMyt } from "../../lib/time";
import { handoverSchema, savedSchema, type Handover, type User } from "./contracts";

type Step = "edit" | "reset" | "handover";
/** One focus-managed modal owns edit, explicit reset confirmation and the ephemeral handover result. */
export function AccountDialog({ user, self, lastAdmin, onClose, reload, onBusy, restoreFocus }: {
  user: User | null; self: boolean; lastAdmin: boolean; onClose: () => void; reload: () => void;
  onBusy: (busy: boolean) => void; restoreFocus: (event: Event) => void;
}) {
  const [step, setStep] = useState<Step>("edit");
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [inspect, setInspect] = useState(false);
  const [feedbackRevision, setFeedbackRevision] = useState(0), [administratorError, setAdministratorError] = useState("");
  const [handover, setHandover] = useState<Handover | null>(null);
  const [administratorPassword, setAdministratorPassword] = useState(""), [visible, setVisible] = useState(false), [identityVerified, setIdentityVerified] = useState(false);
  const lock = useRef(false), alive = useRef(true), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { heading.current?.focus(); }, [step]);
  // Keep an invalid password associated with its field and restore input focus after the request unlocks.
  useEffect(() => { if (!busy && administratorError) document.getElementById("reset-admin-password")?.focus(); }, [busy, administratorError]);
  /** Never retry create/reset writes: a lost response requires inspecting the account and deliberately generating a replacement. */
  async function run(action: () => Promise<Handover | null>) {
    if (lock.current || inspect) return;
    lock.current = true; setBusy(true); onBusy(true); setMessage(""); setAdministratorError("");
    try {
      const result = await action();
      if (!alive.current) return;
      if (result) { setHandover(result); setStep("handover"); } else onClose();
      reload();
    } catch (error) {
      if (!alive.current) return;
      const unknown = !(error instanceof ClientError) || error.kind !== "api" || error.status === 503;
      setInspect(unknown || error instanceof ClientError && error.code === "VERSION_CONFLICT");
      setMessage(unknown ? "The result could not be confirmed. Close and refresh accounts before another change. If this account was created or reset, open Edit and reset again to generate a replacement temporary password." : safeError(error));
      // A repeated identical failure must produce a fresh, announced toast after dismissal.
      setFeedbackRevision(value => value + 1);
      if (error instanceof ClientError && error.code === "ADMIN_PASSWORD_INVALID") setAdministratorError(safeError(error));
      if (unknown || error instanceof ClientError && error.code === "VERSION_CONFLICT") reload();
    } finally {
      lock.current = false;
      if (alive.current) { setBusy(false); onBusy(false); }
    }
  }
  /** Reset is separate from profile edits and reauthenticates the current administrator. */
  function reset(event: FormEvent) {
    event.preventDefault();
    if (!user || !identityVerified || !administratorPassword || lock.current || inspect) return;
    const body = { version: user.version, administratorPassword, identityVerified: true };
    setAdministratorPassword(""); setVisible(false); setIdentityVerified(false);
    void run(() => apiClient.post(`/api/admin/users/${user.id}/password/reset`, body, handoverSchema, { authRequired: true }));
  }
  const title = step === "handover" ? user ? "Password reset" : "Account created" : step === "reset" ? "Reset password?" : user ? "Edit staff account" : "Create staff account";
  return <Dialog.Root open onOpenChange={open => { if (!open && !lock.current) onClose(); }}><Dialog.Portal><Dialog.Overlay className="dialog-overlay" />
    <Dialog.Content className="dialog-content admin-dialog admin-account-dialog" onInteractOutside={preserveToastInteraction} onEscapeKeyDown={event => { if (lock.current) event.preventDefault(); }} onPointerDownOutside={event => { if (lock.current) event.preventDefault(); }} onCloseAutoFocus={restoreFocus}>
      <div className="admin-dialog-heading"><Dialog.Title ref={heading} tabIndex={-1}>{title}</Dialog.Title><Dialog.Close asChild><Button variant="ghost" disabled={busy} aria-label="Close account form"><X size={21} aria-hidden="true" /></Button></Dialog.Close></div>
      <Dialog.Description>{step === "handover" ? "Verify the account owner’s identity and hand over these temporary sign-in details in person." : step === "reset" ? "Confirm to replace the current password and end all existing sessions." : user ? "Update staff details, account type and account status." : "The system generates a temporary password. The account owner must set a personal password before using the workspace."}</Dialog.Description>
      {step === "edit" && <AccountForm user={user} busy={busy || inspect} self={self} lastAdmin={lastAdmin} onCancel={onClose} onReset={() => { setMessage(""); setStep("reset"); }} onSubmit={body => { void run(async () => {
        if (!user) return apiClient.post("/api/admin/users", body, handoverSchema, { authRequired: true });
        await apiClient.command(`/api/admin/users/${user.id}`, body, savedSchema, { method: "PATCH", authRequired: true }).execute();
        return null;
      }); }} />}
      {step === "reset" && user && <form onSubmit={reset} aria-busy={busy}>
        <div className="account-summary"><strong>{user.fullName}</strong><span>{user.login} · {user.role === "ADMIN" ? "Administrator" : "Counter staff"}</span></div>
        <p className="account-security-notice">The current password will stop working and all sessions will end. A new temporary password will be generated. The user must then set a personal password.</p>
        <div className="password-field"><InputField id="reset-admin-password" label="Your administrator password" type={visible ? "text" : "password"} required maxLength={72} autoComplete="current-password" value={administratorPassword} disabled={busy || inspect} error={administratorError || undefined} onChange={event => { setAdministratorPassword(event.target.value); setAdministratorError(""); setMessage(""); }} />
          <button type="button" className="password-toggle" aria-label={visible ? "Hide administrator password" : "Show administrator password"} aria-pressed={visible} disabled={busy || inspect} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
        </div>
        <label className="admin-check"><input type="checkbox" checked={identityVerified} required disabled={busy || inspect} onChange={event => setIdentityVerified(event.target.checked)} />I have verified this account owner’s identity in person.</label>
        <div className="dialog-actions"><Button variant="secondary" disabled={busy} onClick={() => { setAdministratorPassword(""); setVisible(false); setIdentityVerified(false); setAdministratorError(""); setMessage(""); setStep("edit"); }}>Back to edit</Button><Button type="submit" busy={busy} disabled={inspect || !identityVerified || !administratorPassword}>Confirm reset</Button></div>
      </form>}
      {step === "handover" && handover && <HandoverDetails handover={handover} onClose={() => { setHandover(null); onClose(); }} />}
      {message && <ToastNotice tone="error" revision={feedbackRevision} title={step === "reset" ? "Password reset failed" : user ? "Account update failed" : "Account creation failed"}>{message}</ToastNotice>}
      {inspect && <Button variant="secondary" onClick={() => { onClose(); reload(); }}>Close & refresh accounts</Button>}
    </Dialog.Content></Dialog.Portal></Dialog.Root>;
}

/** Profile saving never reads or replaces passwords; a dirty form must be saved or discarded before reset. */
function AccountForm({ user, busy, self, lastAdmin, onCancel, onReset, onSubmit }: {
  user: User | null; busy: boolean; self: boolean; lastAdmin: boolean; onCancel: () => void; onReset: () => void; onSubmit: (body: unknown) => void;
}) {
  const [name, setName] = useState(user?.fullName ?? ""), [login, setLogin] = useState(user?.login ?? "");
  const [role, setRole] = useState(user?.role ?? "COUNTER_STAFF"), [active, setActive] = useState(user?.active ?? true), [confirmed, setConfirmed] = useState(false);
  const policyChanged = Boolean(user && (user.role !== role || user.active !== active));
  const changed = !user || policyChanged || user.fullName !== name;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || policyChanged && !confirmed) return;
    onSubmit(user ? { version: user.version, role, active, fullName: name } : { login, fullName: name, role });
  }
  return <form onSubmit={submit} aria-busy={busy}>
    <InputField id="staff-full-name" label="Full name" required maxLength={120} autoComplete="name" value={name} disabled={busy} onChange={event => setName(event.target.value)} />
    <InputField id="staff-login" label="Staff login" required pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,63}" maxLength={64} autoComplete="off" value={login} disabled={busy || Boolean(user)} onChange={event => setLogin(event.target.value)} />
    <label className="admin-field">Account type<select disabled={busy || lastAdmin} value={role} onChange={event => { setRole(event.target.value as User["role"]); setConfirmed(false); }}><option value="COUNTER_STAFF">Counter staff</option><option value="ADMIN">Administrator</option></select></label>
    {user && <><label className="admin-field">Account status<select disabled={busy || lastAdmin} value={String(active)} onChange={event => { setActive(event.target.value === "true"); setConfirmed(false); }}><option value="true">Active</option><option value="false">Inactive</option></select></label><p className="muted">Inactive accounts cannot sign in. Account changes revoke existing sessions.</p></>}
    {lastAdmin && <p className="muted">The last ready administrator cannot be disabled or demoted.</p>}
    {user && <section className="account-password-section"><h3><LockKeyhole size={18} aria-hidden="true" />Password & security</h3><p>The user’s password is private and cannot be viewed. {user.passwordRequired ? "Personal password setup is required." : "Personal password setup is complete."}</p>
      <Button variant="secondary" className="account-reset-button" disabled={busy || changed || self || lastAdmin} onClick={onReset}>Reset password</Button>
      <p className="muted">{self ? "Ask another administrator to reset your account. If none can sign in, use authorised local maintenance recovery." : changed ? "Save or discard your account changes before resetting the password." : "Generates a temporary password only after a separate confirmation."}</p>
    </section>}
    {!user && <p className="account-security-notice">A temporary password will be generated for in-person handover. The account owner must set a personal password on first sign-in.</p>}
    {policyChanged && <label className="admin-check"><input type="checkbox" checked={confirmed} required disabled={busy} onChange={event => setConfirmed(event.target.checked)} />I confirm the account type/status change and session revocation.</label>}
    <div className="dialog-actions"><Button variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button><Button type="submit" busy={busy} disabled={!changed || policyChanged && !confirmed}>{user ? "Save changes" : "Create account"}</Button></div>
  </form>;
}

/** The secret lives only in the mounted result. Copy failure retains selectable text and never creates a download. */
function HandoverDetails({ handover, onClose }: { handover: Handover; onClose: () => void }) {
  const [copied, setCopied] = useState(false), [copyError, setCopyError] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const login = handover.login, secret = handover.temporaryPassword;
  const expired = Date.parse(handover.expiresAt) <= now;
  return <div className="account-handover">
    <div className="account-summary"><strong>{login}</strong><span>Personal password setup required</span></div>
    <div className="temporary-password"><label htmlFor="handover-password">Temporary password</label><input id="handover-password" readOnly value={secret} autoComplete="off" spellCheck={false} onFocus={event => event.target.select()} /><p>Expires: {formatMyt(handover.expiresAt)} · 24-hour validity</p></div>
    <p className="account-security-notice">Shown only on this screen. Once closed, the temporary password cannot be viewed again. If it is lost or expires, use Edit → Reset password to generate a replacement.</p>
    {expired && <p className="admin-inline-error">This temporary password has expired. Close and reset again to generate a replacement.</p>}
    <p className="muted">The user signs in with this temporary password, sets a personal password, then signs in again using their personal password.</p>
    <div className="dialog-actions"><Button variant="secondary" disabled={expired} onClick={() => {
      void navigator.clipboard?.writeText(`Username: ${login}\nTemporary password: ${secret}\nExpires: ${formatMyt(handover.expiresAt)}`).then(() => { setCopied(true); setCopyError(false); }).catch(() => setCopyError(true));
      if (!navigator.clipboard) setCopyError(true);
    }}><Copy size={17} aria-hidden="true" />{copied ? "Copied" : "Copy details"}</Button><Button onClick={onClose}>Done</Button></div>
    {copyError && <p role="status" className="muted">Copy is unavailable. Select the temporary password above and copy it manually.</p>}
    <p className="password-setup-security"><ShieldCheck size={17} aria-hidden="true" />The administrator cannot view the user’s personal password.</p>
  </div>;
}
