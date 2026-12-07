import { useEffect, useRef, useState, type ReactNode } from "react";
import { Minus } from "lucide-react";
import { Button } from "../../../components/ui/primitives";
import { ToastNotice } from "../../../components/ui/toast";
import { formatMyt } from "../../../lib/time";
import { ClientError } from "../../../lib/errors";
import { lifecycleApi } from "./client";
import { lifecycleAccessLost, lifecycleError, type useLifecycleCommands } from "./commands";
import type { Card, IssueContext, PassSelection } from "./contracts";
import { Pager } from "./shared";
import "./lifecycle.css";

type Deadline = { value: string; noDeadline: boolean };
/** Edit explicit MYT wall time regardless of the browser timezone. */
function wallTime(instant: string, hours: number): string {
  return new Date(Date.parse(instant) + (hours + 8) * 3600000).toISOString().slice(0, 16);
}
/** Shared selection form for combined approval and existing approved registrations. */
export function ManualIssue({ registrationId, commands, disabled, onDone, onAccessLost, reviewVersion, footer }: {
  registrationId: string; commands: ReturnType<typeof useLifecycleCommands>; disabled: boolean;
  onDone: () => void; onAccessLost: () => void; reviewVersion?: number; footer?: ReactNode;
}) {
  const [context, setContext] = useState<IssueContext | null>(null);
  const [page, setPage] = useState(0), [attempt, setAttempt] = useState(0);
  const [choices, setChoices] = useState<Record<string, Card>>({});
  const [deadline, setDeadline] = useState<Deadline | null>(null);
  const picker = useRef<HTMLSelectElement>(null);
  const [noPass, setNoPass] = useState(false);
  const [error, setError] = useState(""), [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController(); let active = true;
    void lifecycleApi.issueContext(registrationId, page, controller.signal).then(value => {
      if (!active) return;
      if (value.registrationId !== registrationId) throw new Error("Scope mismatch");
      setContext(value); setError(""); setLoading(false);
    }).catch(error => {
      if (active) {
        setContext(null); setError(lifecycleError(error)); setLoading(false);
        if (lifecycleAccessLost(error)) { setChoices({}); setDeadline(null); onAccessLost(); }
      }
    });
    return () => { active = false; controller.abort(); };
  }, [registrationId, page, attempt, onAccessLost]);
  const selected = Object.values(choices);
  const changed = context !== null && reviewVersion !== undefined && context.version !== reviewVersion;
  const blocked = disabled || commands.locked || loading || !context || changed || (!context.multipleActivePassesAllowed && context.activePassCount > 0);
  const noPassBlocked = noPass && !!context && (context.activePassCount > 0 || context.noPassRecorded);
  /** Adding or replacing cards preserves one deadline choice for this entire issue command. */
  function choose(id: string) {
    if (blocked) return;
    setError("");
    // No pass is an explicit, mutually exclusive choice rather than an empty physical issue batch.
    if (id === "NO_PASS") { setChoices({}); setDeadline(null); setNoPass(true); return; }
    setNoPass(false);
    if (!id) { setChoices({}); setDeadline(null); return; }
    const card = context?.cards.items.find(value => value.id === id);
    if (!context || !card) return;
    setDeadline(current => current ?? { noDeadline: context.defaultReturnHours === null,
      value: wallTime(context.cards.serverNow, context.defaultReturnHours ?? 1) });
    setChoices(current => context.multipleActivePassesAllowed ? { ...current, [id]: card } : { [id]: card });
  }
  /** Removing the focused chip returns focus to the picker and retains the shared deadline for another selection. */
  function remove(id: string) {
    if (blocked) return;
    setChoices(current => { const next = { ...current }; delete next[id]; return next; });
    picker.current?.focus();
  }
  function reload() { setChoices({}); setDeadline(null); setNoPass(false); setLoading(true); setAttempt(value => value + 1); }
  function submit() {
    if (blocked || noPassBlocked || !context || (!noPass && selected.length === 0) || commands.locked) return;
    try {
      // Serialize MYT once so every selected pass receives the exact same UTC instant or explicit null.
      if (!noPass && !deadline) return;
      const dueAt = !noPass && deadline && !deadline.noDeadline ? new Date(`${deadline.value}:00+08:00`).toISOString() : null;
      const passes: PassSelection[] = selected.map(card => ({ cardId: card.id, expectedVersion: card.version, dueAt }));
      if (dueAt !== null && Date.parse(dueAt) <= Date.now()) {
        setError("Choose a future deadline, or select no deadline."); return;
      }
      // Only a physical issue attests handover; no pass uses its own immutable command and audit action.
      const original = noPass
        ? reviewVersion === undefined ? lifecycleApi.noPass(registrationId, context.version) : lifecycleApi.approveWithoutPass(registrationId, reviewVersion)
        : reviewVersion === undefined ? lifecycleApi.issue(registrationId, context.version, passes) : lifecycleApi.approveAndIssue(registrationId, reviewVersion, passes);
      // Validate the receipt before the shared hook announces success; retry retains this exact original handle.
      const command = { key: original.key, execute: async (signal?: AbortSignal) => {
        const result = await original.execute(signal);
        if (result.id !== registrationId || result.status !== (noPass ? "VERIFIED" : "ISSUED") || result.version !== (reviewVersion === undefined ? context.version : reviewVersion + 1)) throw new ClientError("invalid-response");
        return result;
      } };
      commands.submit(command, noPass ? "No pass" : reviewVersion === undefined ? "Pass issuance" : "Registration approval and pass issuance", onDone,
        noPass ? reviewVersion === undefined ? "No pass recorded." : "Registration approved. No pass recorded." : undefined);
    } catch { setError("Enter a valid return date and time, or select no deadline."); }
  }
  return <section className="pass-issue-form" aria-label="Pass issuance">
    <h2>Pass issuance</h2><p className="muted">Choose an available pass or select No pass to complete this registration.</p>
    {error && <ToastNotice>{error}</ToastNotice>}
    {loading && <p role="status">Loading eligible passes…</p>}
    {!loading && !context && <Button variant="secondary" disabled={disabled || commands.locked} onClick={reload}>Retry inventory</Button>}
    {changed && <p role="alert">This registration changed. Refresh its details before issuing a pass.</p>}
    {context && <>
      {context.activePassCount > 0 && <p>{context.activePassCount} active pass(es). {context.multipleActivePassesAllowed ? "Additional passes are allowed for this category." : "Return the active pass before issuing another."}</p>}
      {context.noPassRecorded && <p className="pass-summary" role="status">A No pass decision was previously recorded. You can still issue a physical pass if needed.</p>}
      <label className="lc-field">{context.multipleActivePassesAllowed ? "Add available pass" : "Available pass"}
        <select ref={picker} value={noPass ? "NO_PASS" : context.multipleActivePassesAllowed ? "" : selected[0]?.id ?? ""} disabled={blocked} onChange={event => choose(event.target.value)}>
          <option value="">Choose a pass</option>
          <option value="NO_PASS" disabled={context.activePassCount > 0 || context.noPassRecorded}>No pass</option>
          {!context.multipleActivePassesAllowed && selected[0] && !context.cards.items.some(card => card.id === selected[0].id) && <option value={selected[0].id}>{selected[0].cardCode}</option>}
          {context.cards.items.filter(card => !context.multipleActivePassesAllowed || !choices[card.id]).map(card => <option key={card.id} value={card.id} disabled={context.multipleActivePassesAllowed && selected.length >= 50}>{card.cardCode}</option>)}
        </select>
      </label>
      {noPass && <p className="pass-summary" role="status">No pass will be issued. This decision is saved with the registration and will not appear in Pass returns.</p>}
      {!noPass && context.cards.total === 0 && <p role="status">No compatible passes are available. Select No pass, refresh inventory or try again when a pass is returned.</p>}
      {!noPass && context.cards.total > 25 && <Pager page={page} total={context.cards.total} disabled={disabled || commands.locked || loading} change={value => { setLoading(true); setPage(value); }} />}
      {selected.length > 0 && <section className="assigned-passes" aria-label="Selected passes">
        <h3>Selected passes</h3>
        <ul>{selected.map(card => <li className="assigned-pass" key={card.id}>
          <span className="assigned-pass-code">{card.cardCode}</span>
          <Button variant="ghost" className="lc-icon-button" disabled={blocked} aria-label={`Remove ${card.cardCode} from selected passes`} title={`Remove ${card.cardCode}`} onClick={() => remove(card.id)}><Minus size={18} aria-hidden="true" /></Button>
          <span className="badge">Available</span>
        </li>)}</ul>
        <p className="muted">Registered destinations: {context.destinations.map(destination => destination.label).join("; ") || "Unavailable"}</p>
      </section>}
      {selected.length > 0 && deadline && <fieldset className="pass-choice" disabled={blocked}>
        <legend>Return deadline</legend>
        <div className="deadline-choice" role="group" aria-label="Shared return deadline">
          <span>{selected.length > 1 ? "Applies to all selected passes" : "Applies to the selected pass"}</span><div className="deadline-options">
            <Button variant="secondary" aria-pressed={deadline.noDeadline} onClick={() => setDeadline({ ...deadline, noDeadline: true })}>No deadline</Button>
            <Button variant="secondary" aria-pressed={!deadline.noDeadline} onClick={() => setDeadline({ ...deadline, noDeadline: false })}>Set date &amp; time</Button>
          </div>
        </div>
        {!deadline.noDeadline && <label className="lc-field">Return deadline (MYT)<input type="datetime-local" required value={deadline.value} onChange={event => setDeadline({ ...deadline, value: event.target.value })} /></label>}
        <p className="pass-summary">{deadline.noDeadline ? "No return deadline · Return is still required" : `Return by ${deadline.value.replace("T", " ")} MYT`}</p>
      </fieldset>}
      <div className="pass-stock-meta"><small className="muted">Inventory checked {formatMyt(context.cards.serverNow)} MYT</small><Button variant="ghost" disabled={disabled || commands.locked || loading} onClick={reload}>Refresh inventory</Button></div>
      <p className="pass-attestation">{noPass
        ? reviewVersion === undefined ? "Select Record no pass to save this decision." : "Compare the visitor’s identity, registration and destination details, then select Approve without pass."
        : <>{reviewVersion === undefined ? "Select Issue pass" : "Compare the visitor’s identity, registration and destination details, then select Approve & issue pass"} after handing over the physical {selected.length > 1 ? "passes" : "pass"}.</>}</p>
    </>}
    <div className="review-modal-footer">{footer}<Button busy={commands.pending} disabled={blocked || noPassBlocked || (!noPass && selected.length === 0)} onClick={submit}>{noPass ? reviewVersion === undefined ? "Record no pass" : "Approve without pass" : reviewVersion === undefined ? "Issue pass" : "Approve & issue pass"}{selected.length > 1 ? ` (${selected.length})` : ""}</Button></div>
  </section>;
}
