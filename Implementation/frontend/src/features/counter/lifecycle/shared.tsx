import { Button } from "../../../components/ui/primitives";
import { Link } from "react-router-dom";
import { formatMyt } from "../../../lib/time";
import type { RecentEvents } from "./contracts";

/** Manual custody confirmation remains explicitly synthetic and never claims a live hospital or reader integration. */
export function SimulationNotice() {
  return <aside className="lc-mode"><strong>MANUAL · synthetic demonstration data</strong><span>Confirm card custody in this demonstration. Local audit records · Blockchain proofs do not confirm physical custody · No live hospital or reader claim.</span></aside>;
}
/** Keep the modal concise; full details belong to Audit and navigation respects pending-command guards. */
export function RecentLifecycleEvents({ items, auditDisabled }: { items: RecentEvents | null; auditDisabled: boolean }) {
  if (!items) return null;
  const labels = { ISSUED: "Issued", RETURNED: "Returned", CARD_REGISTERED: "Registered" };
  return <section className="lc-panel"><h3>Recent events</h3>
    {items.length === 0 ? <p>No recent events recorded.</p> : <ol className="lc-history">
      {items.map(event => <li key={event.id}><strong>{labels[event.eventType]}</strong>
        <span><time dateTime={event.occurredAt}>{formatMyt(event.occurredAt)} MYT</time></span></li>)}
    </ol>}
    <p className="muted">Latest issued, returned and registered events only. View full history and details in Audit.</p>
    <div>{auditDisabled ? <Button variant="secondary" disabled>Open Audit</Button>
      : <Link to="/admin/audit" className="button button-secondary">Open Audit</Link>}</div>
  </section>;
}
export function Pager({ page, total, disabled, change }: { page: number; total: number; disabled: boolean; change: (page: number) => void }) {
  return <nav className="lc-row" aria-label="Results pages"><Button variant="secondary" disabled={disabled || page === 0} onClick={() => change(page - 1)}>Previous</Button><span>Page {page + 1} · {total} records</span><Button variant="secondary" disabled={disabled || (page + 1) * 25 >= total} onClick={() => change(page + 1)}>Next</Button></nav>;
}
