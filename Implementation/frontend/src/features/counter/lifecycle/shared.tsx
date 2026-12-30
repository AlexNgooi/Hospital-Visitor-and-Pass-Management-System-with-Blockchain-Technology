import { Button } from "../../../components/ui/primitives";
import { Link } from "react-router-dom";
import { formatMyt } from "../../../lib/time";
import type { ActivityPage } from "./contracts";

/** Manual custody confirmation remains explicitly synthetic and never claims a live hospital or reader integration. */
export function SimulationNotice() {
  return <aside className="lc-mode"><strong>MANUAL · synthetic demonstration data</strong><span>Confirm card custody in this demonstration. Local audit records · No live hospital or reader claim.</span></aside>;
}
const labels: Record<string, string> = {
  CARD_REGISTERED: "Registered", ISSUED: "Issued", RETURNED: "Returned", OVERDUE: "Overdue",
  MARKED_LOST: "Marked lost", DISABLED: "Disabled", RESTORED: "Restored", CARD_RENAMED: "Renamed",
  FOLLOWUP_RECORDED: "Follow-up recorded", CONTACT_REVEALED: "Contact details viewed",
};
const states: Record<string, string> = {
  LOCAL: "Local only", PENDING: "Waiting for Testnet", CONFIRMED: "Confirmed", RETRY: "Delayed",
  SUBMITTING: "Submitting", UNKNOWN: "Checking transaction", BLOCKED: "Needs operator attention",
};
const origins: Record<string, string> = {
  LIVE: "Live activity", LEGACY_LINK: "Linked to earlier receipt", BACKFILL: "Historical backfill",
};

/** Keep the same history boundary when paging and refresh it explicitly for new activity. */
export function ActivityHistory({ data, cardId, disabled, load }: {
  data: ActivityPage & { offset: number; newest: boolean }; cardId: string; disabled: boolean;
  load: (offset: number, newest: boolean, total?: number) => void;
}) {
  const { items, total, offset, newest, tokenId, confirmed } = data;
  return <section className="lc-panel lc-activities">
    <h3>Activity history · {total}</h3>
    <div className="lc-token">{tokenId ? <>Sui token <code>{tokenId}</code></> : "Sui token not created"} · {confirmed} of {total} confirmed on token</div>
    <div className="lc-row">
      <Button variant="secondary" disabled={disabled} onClick={() => load(0, !newest, total)}>{newest ? "Oldest first" : "Newest first"}</Button>
      <Button variant="secondary" disabled={disabled} onClick={() => load(0, newest)}>Refresh</Button>
    </div>
    {items.length === 0 ? <p>No activity recorded.</p> : <ol className="lc-history">
      {items.map(event => <li key={event.sequence}>
        <details>
          <summary><strong>{labels[event.eventType] ?? event.eventType}</strong> · {states[event.status] ?? event.status}
            <span>{formatMyt(event.occurredAt)} MYT · {event.actor}{event.loan !== null && ` · Loan ${event.loan}`}</span>
          </summary>
          <div className="lc-activity-facts">
            <span>Sequence {event.sequence}{origins[event.origin] && ` · ${origins[event.origin]}`}</span>
            {event.state && event.previousState !== event.state && <span>{event.previousState && `${event.previousState} → `}{event.state}</span>}
            {event.reason && <span>{event.reason.replaceAll("_", " ").toLowerCase()}</span>}
            {event.confirmedAt && <span>Confirmed {formatMyt(event.confirmedAt)} MYT</span>}
            {event.digest && <span>Transaction <code>{event.digest}</code></span>}
            {event.legacyDigest && <span>Earlier receipt <code>{event.legacyDigest}</code>
              {event.legacyCheck === "RECEIPT_ONLY" && " · Transaction details unavailable"}</span>}
          </div>
        </details>
      </li>)}
    </ol>}
    {total > 25 && <Pager page={offset / 25} total={total} disabled={disabled} change={page => load(page * 25, newest, total)} />}
    <div>{disabled ? <Button variant="secondary" disabled>Open Audit</Button>
      : <Link to={`/admin/audit?cardId=${encodeURIComponent(cardId)}`} className="button button-secondary">Open Audit</Link>}</div>
  </section>;
}
export function Pager({ page, total, disabled, change }: { page: number; total: number; disabled: boolean; change: (page: number) => void }) {
  return <nav className="lc-row" aria-label="Results pages"><Button variant="secondary" disabled={disabled || page === 0} onClick={() => change(page - 1)}>Previous</Button><span>Page {page + 1} · {total} records</span><Button variant="secondary" disabled={disabled || (page + 1) * 25 >= total} onClick={() => change(page + 1)}>Next</Button></nav>;
}
