import { useRef, useState } from "react";
import { z } from "zod";
import { useAuth } from "../../app/auth-context";
import { Button, StatusPanel } from "../../components/ui/primitives";
import { ToastNotice } from "../../components/ui/toast";
import { apiClient, type Command } from "../../lib/api-client";
import { ClientError, safeError } from "../../lib/errors";
import { formatMyt } from "../../lib/time";
import { useRemote } from "../administration/hooks";
import "./notifications.css";

const states = ["QUEUED", "SUBMITTING", "ACCEPTED", "SENT", "DELIVERED", "FAILED", "UNKNOWN", "CANCELLED"] as const;
const pageSchema = z.object({ capability: z.enum(["NOT_ENABLED", "AVAILABLE", "TRYOUT_RESTRICTED", "TRIAL_DEMO"]), workerEnabled: z.boolean(),
  callbackConfigured: z.boolean(), page: z.number().int().nonnegative(), more: z.boolean(), items: z.array(z.object({
    id: z.uuid(), assignmentId: z.uuid(), registrationId: z.string().regex(/^[1-9][0-9]*$/), passReference: z.string().max(64),
    status: z.enum(states), version: z.number().int().nonnegative().safe(), providerKnown: z.boolean(),
    safeError: z.string().regex(/^[A-Z0-9_]+$/).max(64).nullable(), updatedAt: z.iso.datetime(),
    messageType: z.enum(["PASS_DETAILS", "TRIAL_DEMO"]),
  }).strict()).max(25),
}).strict();
const doneSchema = z.object({ recorded: z.literal(true) }).strict();
const descriptions: Record<typeof states[number], string> = {
  QUEUED: "Waiting for the local worker. Consent and the active pass are checked before submission.",
  SUBMITTING: "Submission is in progress. Do not create another message.",
  ACCEPTED: "Twilio accepted the request. Delivery has not been confirmed.",
  SENT: "The provider reports sent. Delivery has not been confirmed.",
  DELIVERED: "Twilio reported delivery to WhatsApp. This does not prove the visitor read it.",
  FAILED: "A definite failure was recorded. No automatic resend is scheduled.",
  UNKNOWN: "Submission may have succeeded. Never resend without resolving the original outcome.",
  CANCELLED: "Stopped before submission. No message was submitted by this task.",
};
const errors: Record<string, string> = {
  RESTORED_OUTCOME_UNKNOWN: "This task came from a restored backup. Its external outcome may have changed after the backup; it will never be resubmitted automatically.",
  SESSION_WINDOW_CLOSED: "A verified incoming WhatsApp message within the last 24 hours is required. This task will not retry automatically.",
  SUBMISSION_LEASE_EXPIRED: "The worker lease expired after submission began. The provider may already have accepted the message.",
  NO_LONGER_ELIGIBLE: "The pass or consent is no longer eligible.", CONSENT_REVOKED: "The visitor's WhatsApp consent was revoked.",
  CHANNEL_STOPPED: "The WhatsApp sender requested STOP. A new registration grant alone does not unblock the channel.",
  PROVIDER_CONFIGURATION_CHANGED: "The sender, account or template configuration changed after this task was created. The original details were not submitted.",
  PHONE_INVALID: "The registration has no valid international phone number.",
  PROVIDER_UNCERTAIN: "Twilio's response could not be confirmed.",
  NOTIFICATION_CONTENT_TOO_LONG: "The pass details exceed the supported message size.",
  TRIAL_RECIPIENT_MISMATCH: "This trial task does not match the configured verified test phone. Nothing was submitted.",
  CONSENT_POLICY_CHANGED: "The visitor consent belongs to a different notification mode. Nothing was submitted.",
  TWILIO_131031: "WhatsApp reports an account restriction. Resolve the restriction in Twilio before another deliberate test; no resend is scheduled.",
};

/** Each role receives an operational status view only; no message body, phone or patient fields enter this page. */
export function NotificationPage() {
  const { state } = useAuth();
  if (state.kind !== "authenticated" || state.user.role === "COUNTER_STAFF" && !state.user.staffAccessEnabled)
    return <StatusPanel kind="empty" title="Current access required">Sign in with an authorized active account.</StatusPanel>;
  const prefix = state.user.role === "ADMIN" ? "/api/admin" : "/api/staff";
  return <NotificationWorkspace key={`${state.user.id}:${state.user.role}`} prefix={prefix} />;
}

/** One immutable recovery handle fences uncertain writes; refresh and explicit reads never send a WhatsApp message. */
function NotificationWorkspace({ prefix }: { prefix: string }) {
  const [page, setPage] = useState(0), [confirmed, setConfirmed] = useState<string | null>(null);
  const remote = useRemote(`${prefix}/notifications?page=${page}`, pageSchema);
  const [pending, setPending] = useState<{ command: Command<z.infer<typeof doneSchema>>; label: string } | null>(null);
  const [busy, setBusy] = useState(false), [unknown, setUnknown] = useState(false), [message, setMessage] = useState("");
  const lock = useRef(false);
  const denied = remote.error instanceof ClientError && [401, 403].includes(remote.error.status ?? 0);
  const data = denied ? null : remote.data;
  async function execute(operation: NonNullable<typeof pending>, recovering = false) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage("");
    try {
      await operation.command.execute(); setPending(null); setUnknown(false); setConfirmed(null);
      setMessage("Request recorded. Refreshing notification status."); remote.reload();
    } catch (error) {
      const uncertain = recovering || !(error instanceof ClientError) || error.kind !== "api" || (error.status ?? 500) >= 500;
      setUnknown(uncertain);
      if (!uncertain) setPending(null);
      setMessage(uncertain ? "The request outcome is unknown. Refresh status or repeat only this original request. No new WhatsApp send will be created." : safeError(error));
      remote.reload();
    } finally { lock.current = false; setBusy(false); }
  }
  function run(path: string, body: unknown, label: string) {
    if (pending || lock.current) return;
    const operation = { command: apiClient.command(path, body, doneSchema, { authRequired: true }), label };
    setPending(operation); setUnknown(false); void execute(operation);
  }
  return <div className="whatsapp-page">
    <header className="whatsapp-heading"><div><h1>WhatsApp notifications</h1><p className="muted">One notification per issued pass. Multiple passes produce separate messages.</p></div>
      <Button variant="secondary" busy={remote.busy} onClick={remote.reload}>Refresh status</Button></header>
    {message && <ToastNotice tone="info">{message}</ToastNotice>}
    {Boolean(remote.error) && <StatusPanel kind="error" title="Notification status unavailable">{safeError(remote.error)}</StatusPanel>}
    {remote.busy && !data && <p role="status">Loading notification status…</p>}
    {pending && <section className="whatsapp-notice" aria-live="polite"><strong>{pending.label}: {busy ? "checking…" : "outcome unknown"}</strong>
      {unknown && !denied && <Button disabled={busy} variant="secondary" onClick={() => void execute(pending, true)}>Repeat original request</Button>}</section>}
    {data && <>
      <section className="whatsapp-notice" aria-label="Integration status">
        <strong>{data.capability === "TRIAL_DEMO" ? "Twilio preset test mode" : data.capability === "AVAILABLE" ? "Twilio configured" : data.capability === "TRYOUT_RESTRICTED" ? "Tryout account restricted" : "WhatsApp disabled"}</strong>
        {data.capability === "TRYOUT_RESTRICTED" ? <p>This Tryout account supports Twilio demonstration templates. HSAAS pass details, opt-in collection and notification jobs remain unavailable.</p>
          : data.capability === "NOT_ENABLED" ? <p>No opt-in is collected and no new sending jobs are created. Historical task states remain visible; existing records are never backfilled.</p>
          : <><p>Local worker: {data.workerEnabled ? "enabled" : "paused"}. Status callback: {data.callbackConfigured ? "configured; live verification still required" : "not configured; callback delivery cannot be verified"}.</p>
            {data.capability === "TRIAL_DEMO" && <p>After approval and physical pass handover, an opted-in test registration sends the unchanged Twilio preset to the configured verified test phone. The message contains no HSAAS pass details.</p>}
            <p>Accepted and sent are separate from delivered. A message already submitted to Twilio cannot be recalled.</p></>}
      </section>
      <div className="whatsapp-jobs" aria-label="Notification tasks" aria-busy={remote.busy}>
        {!data.items.length && <p className="muted">No notification tasks on this page.</p>}
        {data.items.map(item => <article className="whatsapp-job" key={item.id} aria-label={`Pass ${item.passReference}`}>
          <div className="whatsapp-job-heading"><h2>{item.passReference}</h2><strong>{item.status.replaceAll("_", " ")}</strong></div>
          <p>{item.messageType === "TRIAL_DEMO" ? "Twilio preset test message · no pass details" : "HSAAS pass details"}</p>
          <p>{descriptions[item.status]}</p><p className="muted">Updated {formatMyt(item.updatedAt)} MYT</p>
          {item.safeError && <p>{errors[item.safeError] ?? (item.safeError.startsWith("TWILIO_") ? `Twilio error ${item.safeError.slice(7)}. Check the existing task in Twilio logs; no automatic resend is scheduled.` : "Provider processing did not complete normally. Review the task in Twilio logs using authorized access.")}</p>}
          {item.status === "UNKNOWN" && !item.providerKnown && <p>No provider message ID is known. Inspect Twilio logs and await a verified callback; automated recovery cannot prove non-delivery.</p>}
          {(data.capability === "AVAILABLE" || data.capability === "TRIAL_DEMO") && <div className="whatsapp-actions">
            {item.providerKnown && <Button variant="secondary" disabled={Boolean(pending)} onClick={() => run(`${prefix}/notifications/${item.id}/reconcile`, { expectedVersion: item.version }, "Check provider status")}>Check provider status</Button>}
            <label className="whatsapp-confirm"><input type="checkbox" checked={confirmed === item.id} disabled={Boolean(pending)} onChange={event => setConfirmed(event.target.checked ? item.id : null)} />Visitor asked to stop WhatsApp messages for this registration</label>
            <Button variant="secondary" disabled={Boolean(pending) || confirmed !== item.id} onClick={() => run(`${prefix}/notifications/consents/${item.registrationId}/revoke`, { confirmed: true }, "Stop pending messages")}>Stop pending messages</Button>
          </div>}
        </article>)}
      </div>
      <nav className="whatsapp-actions" aria-label="Notification pages"><Button variant="secondary" disabled={page === 0 || remote.busy || Boolean(pending)} onClick={() => { setConfirmed(null); setPage(page - 1); }}>Previous</Button>
        <span>Page {page + 1}</span><Button variant="secondary" disabled={!data.more || remote.busy || Boolean(pending) || page >= 1000} onClick={() => { setConfirmed(null); setPage(page + 1); }}>Next</Button></nav>
    </>}
  </div>;
}
