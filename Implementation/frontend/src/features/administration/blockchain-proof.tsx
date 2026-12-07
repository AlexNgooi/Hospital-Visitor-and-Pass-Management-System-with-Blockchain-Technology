import { z } from 'zod';
import { Button } from '../../components/ui/primitives';
import { apiClient } from '../../lib/api-client';
import { formatMyt } from '../../lib/time';
import { LoadNotice } from './data';
import { useRemote, useSave } from './hooks';
import { ToastNotice } from '../../components/ui/toast';

/** Runtime contracts distinguish capture, finality and fresh verification; configuration alone never means success. */
const proofSchema = z.object({
  enabled: z.boolean(), retryAllowed: z.boolean(), network: z.literal('testnet'),
  status: z.enum(['LOCAL_ONLY', 'PENDING', 'RETRY', 'SUBMITTING', 'UNKNOWN', 'CONFIRMED', 'FAILED', 'MISMATCH']),
  verificationStatus: z.enum(['NOT_CHECKED', 'QUEUED', 'VERIFIED', 'LOCAL_MISMATCH', 'CHAIN_MISMATCH', 'RPC_UNAVAILABLE', 'MISSING_ON_CHAIN']),
  submittedDigest: z.string().nullable(), confirmedDigest: z.string().nullable(), checkpoint: z.string().nullable(),
  error: z.string().nullable(), checkedAt: z.iso.datetime().nullable(), attempts: z.number().int().nonnegative(),
  chainIdentifier: z.string().nullable(), packageId: z.string().nullable(), registryId: z.string().nullable(), payloadHash: z.string().nullable(),
  passTransaction: z.object({ assignmentId: z.uuid(), passReference: z.string(), cardId: z.uuid(), registrationId: z.string(),
    issuedAt: z.iso.datetime(), dueAt: z.iso.datetime().nullable(), issuedBy: z.string(), returnedAt: z.iso.datetime().nullable(),
    returnedBy: z.string().nullable(), eventType: z.enum(['ISSUED', 'RETURNED']), operationOrigin: z.string(), environment: z.string() }).nullable(),
});
const states: Record<string, string> = { LOCAL_ONLY: 'Local record only', PENDING: 'Queued', RETRY: 'Waiting to retry', SUBMITTING: 'Submission pending',
  UNKNOWN: 'Submission outcome unknown', CONFIRMED: 'Recorded on Testnet', FAILED: 'Submission failed', MISMATCH: 'Proof mismatch',
  NOT_CHECKED: 'Not checked', QUEUED: 'Verification queued', VERIFIED: 'Verified against local evidence', LOCAL_MISMATCH: 'Local evidence mismatch',
  CHAIN_MISMATCH: 'Chain or deployment mismatch', RPC_UNAVAILABLE: 'Verification unavailable', MISSING_ON_CHAIN: 'Proof not found on this Testnet deployment' };
const errors: Record<string, string> = {
  RECONCILIATION_REQUIRED: 'The worker must reconcile this event and its saved transaction digest. Refresh after the worker runs. An operator can replay the original signed transaction using the runbook.',
  RPC_OR_GAS_UNAVAILABLE: 'The worker could not complete the Testnet request. Check its connection and project wallet, then refresh. Uncertain transactions remain available for reconciliation.',
  LOW_TESTNET_GAS: 'The project signing wallet needs Testnet faucet SUI. Fund that address, then retry. The personal Slush balance is separate.',
  BINDING_MISMATCH: 'The live network, package, registry or publisher does not match this captured deployment. Check the runbook; do not repoint old events.',
  LOCAL_MISMATCH: 'Local evidence no longer matches the captured commitment. Preserve the record and inspect the database backup before retrying.',
  CHAIN_MISMATCH: 'The chain receipt differs from local evidence. Preserve both records for investigation.',
  CHAIN_EXECUTION_FAILED: 'The transaction definitively failed on Testnet. Check gas and deployment configuration before retrying this event.',
  RETRY_LIMIT: 'Automatic attempts stopped. Resolve worker configuration or connectivity, then retry.',
  MISSING_ON_CHAIN: 'The receipt was not found. It may still be pending, or Testnet may have reset. Check the saved deployment and digest; old events are not backfilled.',
};

/** Background GETs follow asynchronous proof processing; signing, verification requests and retries stay explicit. */
export function BlockchainProof({ eventId, users }: { eventId: string; users: { id: string; fullName: string; login: string }[] }) {
  const path = `/api/admin/blockchain-proofs/${eventId}`;
  const data = useRemote(path, proofSchema, 5000, true), save = useSave(data.reload), proof = data.data;
  const staff = (id: string) => users.find(user => user.id === id)?.fullName ?? `Staff ID ${id}`;
  const pass = proof?.passTransaction;
  const canRetry = proof?.retryAllowed;
  return <section className="admin-proof" aria-label="Testnet proof">
    <h3>Blockchain proof · Testnet</h3>
    <LoadNotice busy={data.busy} error={data.error} reload={data.reload} />
    {save.message && <ToastNotice tone={save.tone}>{save.tone === 'success' ? 'Request recorded. Status updates automatically as processing completes.' : save.message}</ToastNotice>}
    {proof && <>
      <p role="status" aria-atomic="true">{states[proof.status]} · {states[proof.verificationStatus]}{data.stale ? ' · Previous result is stale' : ''}</p>
      <p className="muted">Status updates automatically every 5 seconds while this page is visible. You can continue other work while proofs are processed.</p>
      {!proof.enabled && <p>Capture and worker commands are disabled. Existing proof records remain readable.</p>}
      {proof.status === 'LOCAL_ONLY' && <p>This event has no captured proof. Capture applies only to selected new events while enabled; historical events are not queued.</p>}
      {proof.error && <p role="alert">{errors[proof.error] ?? 'Inspect the persisted worker status and follow the Blockchain runbook.'}</p>}
      <dl><dt>Last checked (MYT)</dt><dd>{proof.checkedAt ? formatMyt(proof.checkedAt) : 'Not checked'}</dd>
        {proof.confirmedDigest && <><dt>Confirmed transaction</dt><dd><a href={`https://suiscan.xyz/testnet/tx/${encodeURIComponent(proof.confirmedDigest)}`} target="_blank" rel="noreferrer">View on Testnet explorer</a></dd></>}
      </dl>
      <div className="admin-actions"><Button variant="secondary" disabled={data.busy || save.busy} onClick={data.reload}>Refresh proof</Button>
        {proof.enabled && proof.status !== 'LOCAL_ONLY' && <Button variant="secondary" disabled={data.busy || save.busy} onClick={() => void save.run(() => apiClient.post(`${path}/verify`, {}, proofSchema, { authRequired: true }))}>Verify proof</Button>}
        {proof.enabled && canRetry && <Button variant="secondary" disabled={data.busy || save.busy} onClick={() => void save.run(() => apiClient.post(`${path}/retry`, {}, proofSchema, { authRequired: true }))}>Retry event</Button>}
      </div>
      <details className="audit-proof-technical"><summary>Technical proof details</summary>
      <dl><dt>Worker processing attempts</dt><dd>{proof.attempts}</dd>
        {proof.submittedDigest && <><dt>Submitted digest</dt><dd className="admin-proof-id">{proof.submittedDigest}</dd></>}
        {proof.checkpoint && <><dt>Checkpoint</dt><dd>{proof.checkpoint}</dd></>}
        {proof.payloadHash && <><dt>Commitment</dt><dd className="admin-proof-id">{proof.payloadHash}</dd><dt>Chain identifier</dt><dd className="admin-proof-id">{proof.chainIdentifier}</dd><dt>Package</dt><dd className="admin-proof-id">{proof.packageId}</dd><dt>Registry</dt><dd className="admin-proof-id">{proof.registryId}</dd></>}
      </dl>
      {pass && <><h3>Pass transaction · {pass.eventType === 'ISSUED' ? 'Issue event' : 'Actual return event'}</h3><dl>
        <dt>Pass / assignment</dt><dd className="admin-proof-id">{pass.passReference} / {pass.assignmentId}</dd><dt>Registration</dt><dd>{pass.registrationId}</dd>
        <dt>Issued (MYT)</dt><dd>{formatMyt(pass.issuedAt)} · {staff(pass.issuedBy)}</dd><dt>Due (MYT)</dt><dd>{pass.dueAt ? formatMyt(pass.dueAt) : 'No deadline'}</dd>
        <dt>Actual return at this event (MYT)</dt><dd>{pass.returnedAt && pass.returnedBy ? `${formatMyt(pass.returnedAt)} · ${staff(pass.returnedBy)}` : 'Not returned at issue time'}</dd>
        <dt>Source</dt><dd>{pass.operationOrigin} · {pass.environment}</dd></dl></>}
      </details>
    </>}
    <p className="muted">The proof verifies captured event evidence. Current record context is separate. It does not prove physical handover; Testnet data may be reset.</p>
  </section>;
}
