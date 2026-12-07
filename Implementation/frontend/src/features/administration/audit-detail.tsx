import { Button } from "../../components/ui/primitives";
import { safeError } from "../../lib/errors";
import { formatMyt } from "../../lib/time";
import type { AuditContext, AuditEvent } from "./contracts";
import { BlockchainProof } from "./blockchain-proof";
import { auditValue, staffLabel, type Staff } from "./audit-display";
import type { useAuditDetails } from "./use-audit-details";

const kinds: Record<string, string> = { CARD: "Pass inventory", ASSIGNMENT: "Pass assignment", REGISTRATION: "Visitor registration", USER: "Staff account", DESTINATION: "Destination", CATEGORY: "Visitor type", SETTING: "System setting", REPORT_EXPORT: "Report", PERMISSION: "Staff permission" };

/** The object's human label is primary; its lookup basis remains visible so current data is not mistaken for history. */
export function AuditSubject({ context, fallback }: { context?: AuditContext | null; fallback: string }) {
  const category = context?.facts.find(field => field.format === "CATEGORY");
  const rule = context?.kind === "SETTING" ? /^return_hours_(EXECUTIVE|PENJAGA|VENDOR|CONTRACTOR)$/.exec(context.title) : null;
  const title = rule ? `${auditValue(rule[1], "CATEGORY")} default return deadline` : context?.title ?? fallback;
  return <div className="audit-subject"><strong>{title}</strong>{context && <span>{category ? `${auditValue(category.value, "CATEGORY")} · ` : ""}{kinds[context.kind] ?? context.kind}{context.basis === "CURRENT" ? " · Current reference" : context.basis === "UNAVAILABLE" ? " · Details unavailable" : ""}</span>}</div>;
}

/** Business facts stay above proof internals; explicit name reads are cleared on selection or authority changes. */
export function AuditEventDetails({ event, title, users, details }: { event: AuditEvent; title: string; users: Staff[]; details: ReturnType<typeof useAuditDetails> }) {
  const loaded = details.data?.event.id === event.id ? details.data : null;
  const selected = loaded?.event ?? event, context = selected.context;
  const destinationActions = context?.kind === "DESTINATION" ? loaded?.changes.find(field => field.format === "DESTINATION_ACTIONS") : undefined;
  const recorded = context?.facts.filter(field => field.basis !== "CURRENT") ?? [], current = context?.facts.filter(field => field.basis === "CURRENT") ?? [];
  const facts = (items: NonNullable<AuditContext>["facts"]) => <dl className="audit-facts">{items.map(field => <div key={field.label}><dt>{field.label}{field.format === "TIME" ? " (MYT)" : ""}</dt><dd>{auditValue(field.value, field.format, users)}{field.format === "STAFF" && field.value && <small className="audit-field-basis">Name from current staff directory</small>}</dd></div>)}</dl>;
  return <>
    <h3>{destinationActions?.after ? auditValue(destinationActions.after, "DESTINATION_ACTIONS") : title}</h3><AuditSubject context={context} fallback={event.target} />
    {context?.basis === "CURRENT" && <p className="audit-context-note">This label comes from the current directory / inventory. The event did not capture that label.</p>}
    <dl className="audit-facts"><div><dt>When (MYT)</dt><dd>{formatMyt(event.occurredAt)}</dd></div><div><dt>Performed by</dt><dd>{staffLabel(event.actorId, users, event.action)}{event.actorId && <small className="audit-field-basis">Current staff directory name</small>}</dd></div></dl>
    {details.busy && <p role="status">Loading event details…</p>}
    {details.error !== null && <div role="alert"><p>{safeError(details.error)}</p><Button variant="secondary" disabled={details.busy} onClick={() => void details.open(event.id)}>Reload event details</Button></div>}
    {loaded?.visitorName && <dl className="audit-facts"><div><dt>Registered visitor</dt><dd>{loaded.visitorName}</dd></div></dl>}
    {loaded && <section className="audit-changes" aria-label="Recorded changes"><h3>What changed</h3>
      {event.action === "PASSWORD_CHANGED" && <p>Password replacement recorded for this account. Password values are not displayed.</p>}
      {event.action === "PASSWORD_RESET" && <p>A temporary password was generated and previous sessions were revoked. Password values are not recorded or displayed.</p>}
      {loaded.changes.length ? <div className="admin-table-scroll"><table><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>{loaded.changes.map((field, index) => <tr key={`${field.label}:${index}`}><td>{field.label}<small className="audit-field-basis">{field.basis === "HISTORY" ? "Saved change history" : "Event snapshot"}</small></td><td>{field.beforeKnown ? field.before === null ? field.format === "HOURS" ? "No return deadline" : "No previous value" : auditValue(field.before, field.format, users) : "Not recorded"}</td><td>{field.afterKnown ? auditValue(field.after, field.format, users) : "Not recorded"}</td></tr>)}</tbody></table></div> : <p>No additional before / after values were captured for this event.</p>}
    </section>}
    {recorded.length > 0 && <section><h3>Related event records</h3>{facts(recorded)}</section>}
    {current.length > 0 && <details className="audit-current-context"><summary>Current record context</summary><p className="audit-context-note">These values describe the record now, rather than its state at the event time.</p>{facts(current)}</details>}
    <BlockchainProof key={event.id} eventId={event.id} users={users} />
    <details className="audit-identifiers"><summary>Internal identifiers</summary><dl><dt>Record ID</dt><dd>{event.target}</dd><dt>Audit event ID</dt><dd>{event.id}</dd><dt>Actor account ID</dt><dd>{event.actorId ?? (event.action === "REGISTRATION_SUBMITTED" ? "Anonymous visitor" : "System")}</dd>{context?.registrationId && <><dt>Registration ID</dt><dd>{context.registrationId}</dd></>}</dl></details>
  </>;
}
