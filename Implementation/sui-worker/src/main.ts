import mysql from 'mysql2/promise';
import { verifyTransactionSignature } from '@mysten/sui/verify';
import { enabled, configuration } from './config.js';
import { validateLocal, uuidBytes, type Job } from './evidence.js';
import { Store, LeaseLost } from './store.js';
import { Chain } from './chain.js';

/** A single leased event is processed outside row locks; a crash after signing always resumes with reconciliation. */
async function processJob(job: Job, store: Store, chain: Chain, replay: boolean): Promise<void> {
  try {
    validateLocal(job);
    await chain.binding(job);
    const receipt = await chain.receipt(job);
    if (receipt) {
      await store.update(job, `status='CONFIRMED',confirmed_digest=?,checkpoint=?,verification_status='VERIFIED',
        verify_requested=FALSE,checked_at=UTC_TIMESTAMP(6),last_error=NULL,next_attempt_at=TIMESTAMPADD(SECOND,30,UTC_TIMESTAMP(6))`, [receipt.digest, receipt.checkpoint]);
      return;
    }
    if (job.verify_requested) {
      await store.update(job, `verification_status='MISSING_ON_CHAIN',verify_requested=FALSE,checked_at=UTC_TIMESTAMP(6),
        next_attempt_at=TIMESTAMPADD(SECOND,30,UTC_TIMESTAMP(6)),last_error='MISSING_ON_CHAIN'`);
      return;
    }
    if (job.submitted_digest) {
      // Query the durable digest before any replay. A missing response alone never creates another transaction.
      const transaction = await chain.transaction(job.submitted_digest);
      if (transaction && !transaction.status.success) {
        await store.update(job, `status='FAILED',submission_failed=TRUE,last_error='CHAIN_EXECUTION_FAILED',next_attempt_at=TIMESTAMPADD(SECOND,300,UTC_TIMESTAMP(6))`);
        return;
      }
      if (transaction || !replay) {
        await store.update(job, `status='UNKNOWN',last_error='RECONCILIATION_REQUIRED',next_attempt_at=TIMESTAMPADD(SECOND,30,UTC_TIMESTAMP(6))`);
        return;
      }
      if (!job.signed_bytes || !job.signed_signature) throw new Error('LOCAL_MISMATCH');
      const bytes = Buffer.from(job.signed_bytes, 'base64');
      try {
        const key = await verifyTransactionSignature(bytes, job.signed_signature, { offline: true, address: chain.address });
        if (key.toSuiAddress() !== chain.address) throw new Error();
      } catch { throw new Error('LOCAL_MISMATCH'); }
      await chain.validateSigned(job);
      // Deliberate replay sends the original signed bytes/digest only after both reconciliation reads showed absence.
      await store.update(job, "status='SUBMITTING',lease_until=TIMESTAMPADD(SECOND,45,UTC_TIMESTAMP(6))");
      await chain.execute(job.signed_bytes, job.signed_signature);
    } else {
      if (job.attempts > 20) {
        await store.update(job, "status='FAILED',last_error='RETRY_LIMIT'"); return;
      }
      const signed = await chain.sign(job);
      // Fencing succeeds before the first possible submission. A stale worker cannot submit newly signed bytes.
      await store.update(job, `status='SUBMITTING',submitted_digest=?,signed_bytes=?,signed_signature=?,
        lease_until=TIMESTAMPADD(SECOND,45,UTC_TIMESTAMP(6)),last_error=NULL`, [signed.digest, signed.bytes, signed.signature]);
      job.submitted_digest = signed.digest;
      await chain.execute(signed.bytes, signed.signature);
    }
    const confirmed = await chain.receipt(job);
    if (confirmed) await store.update(job, `status='CONFIRMED',confirmed_digest=?,checkpoint=?,verification_status='VERIFIED',checked_at=UTC_TIMESTAMP(6),last_error=NULL`, [confirmed.digest, confirmed.checkpoint]);
    else await store.update(job, "status='UNKNOWN',last_error='RECONCILIATION_REQUIRED',next_attempt_at=TIMESTAMPADD(SECOND,30,UTC_TIMESTAMP(6))");
  } catch (error) {
    if (error instanceof LeaseLost) return;
    const code = error instanceof Error && ['LOCAL_MISMATCH', 'CHAIN_MISMATCH', 'BINDING_MISMATCH', 'LOW_TESTNET_GAS'].includes(error.message) ? error.message : 'RPC_OR_GAS_UNAVAILABLE';
    const mismatch = ['LOCAL_MISMATCH', 'CHAIN_MISMATCH', 'BINDING_MISMATCH'].includes(code);
    await store.update(job, `status=?,last_error=?,verification_status=?,verify_requested=FALSE,checked_at=UTC_TIMESTAMP(6),
      next_attempt_at=TIMESTAMPADD(SECOND,?,UTC_TIMESTAMP(6))`, [mismatch ? 'MISMATCH' : job.verify_requested ? job.status : job.submitted_digest ? 'UNKNOWN' : 'RETRY', code,
      code === 'LOCAL_MISMATCH' ? 'LOCAL_MISMATCH' : mismatch ? 'CHAIN_MISMATCH' : 'RPC_UNAVAILABLE', Math.min(300, 5 * 2 ** Math.min(job.attempts, 6))]);
  } finally {
    try { await store.release(job); } catch (error) { if (!(error instanceof LeaseLost)) throw error; }
  }
}
async function main() {
  if (!enabled()) { console.log('Blockchain worker disabled; no resources opened.'); return; }
  const args = process.argv.slice(2);
  const replayArg = args.find(arg => arg.startsWith('--replay-signed='));
  if (args.some(arg => !['--once', '--watch'].includes(arg) && arg !== replayArg) || args.includes('--once') && args.includes('--watch')) throw new Error('INVALID_ARGUMENTS');
  const replayEvent = replayArg?.slice('--replay-signed='.length);
  if (replayEvent) uuidBytes(replayEvent);
  if (replayArg && (!replayEvent || args.includes('--watch'))) throw new Error('REPLAY_REQUIRES_SINGLE_EVENT');
  const config = await configuration();
  const pool = mysql.createPool(config.database), store = new Store(pool), chain = new Chain(config);
  let stopping = false;
  process.once('SIGINT', () => { stopping = true; }); process.once('SIGTERM', () => { stopping = true; });
  // The native launcher uses IPC for graceful Windows shutdown and startup reporting, never for job payloads.
  process.on('message', (message: unknown) => {
    if (message && typeof message === 'object' && 'type' in message && message.type === 'worker-stop') stopping = true;
  });
  process.once('disconnect', () => { stopping = true; });
  try {
    const connection = await pool.getConnection();
    connection.release();
    if (process.connected) process.send?.({ type: 'worker-ready' }, () => {});
    do {
      if (stopping) break;
      const job = await store.claim(replayEvent);
      if (job) { await processJob(job, store, chain, Boolean(replayEvent)); console.log(`Proof ${job.event_id} processed; inspect persisted status.`); }
      else if (!args.includes('--watch')) console.log('No eligible proof: check lease, backoff or settled status.');
      if (!args.includes('--watch') || stopping) break;
      if (!job) await new Promise(resolve => setTimeout(resolve, 2000));
    } while (!stopping);
  } finally {
    try { await pool.end(); }
    finally { if (process.connected) process.disconnect?.(); }
  }
}
// Never print raw errors: SDK/database failures can include credentials, signed payloads or endpoint diagnostics.
main().catch(() => { console.error('Blockchain worker stopped. Check private configuration and persisted proof status.'); process.exitCode = 1; });
