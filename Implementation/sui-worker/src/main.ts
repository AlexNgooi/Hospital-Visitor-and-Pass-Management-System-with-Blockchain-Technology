import mysql from 'mysql2/promise';
import { configuration, databaseConfiguration, enabled } from './config.js';
import { Store } from './store.js';
import { Chain } from './chain.js';
import type { Job } from './evidence.js';

/** Never replace an uncertain signed transaction. Reconcile by pass index and ordered activity. */
async function processJob(job: Job, store: Store, chain: Chain) {
  let submitted = Boolean(job.digest);
  try {
    await chain.binding();
    const existing = await chain.receipt(job);
    if (existing) return await store.confirm(job, existing.token, existing.digest);
    if (job.digest) {
      const transaction = await chain.transaction(job.digest);
      if (transaction && !transaction.status.success) throw new Error('CHAIN_MISMATCH');
      throw new Error('UNKNOWN');
    }
    const signed = await chain.sign(job);
    await store.update(job, "status='SUBMITTING',digest=?,signed_bytes=?,signature=?", [signed.digest, signed.bytes, signed.signature]);
    submitted = true;
    job.digest = signed.digest;
    const result = await chain.execute(signed.bytes, signed.signature);
    if (result.FailedTransaction) throw new Error('CHAIN_MISMATCH');
    const receipt = await chain.receipt(job);
    if (!receipt) throw new Error('UNKNOWN');
    await store.confirm(job, receipt.token, receipt.digest);
  } catch (error) {
    const blocked = error instanceof Error && ['BINDING_MISMATCH','LOCAL_MISMATCH','CHAIN_MISMATCH','LOW_TESTNET_GAS'].includes(error.message);
    await store.update(job, "status=?,next_attempt=TIMESTAMPADD(SECOND,?,UTC_TIMESTAMP(6)),lease_token=NULL,lease_until=NULL",
      [blocked ? 'BLOCKED' : submitted ? 'UNKNOWN' : 'RETRY', Math.min(300, 5 * 2 ** job.attempts)]);
  }
}

async function main() {
  if (!enabled()) { console.log('Pass worker disabled.'); return; }
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some(arg => !['--once','--watch'].includes(arg))) throw new Error('INVALID_ARGUMENTS');
  const active = process.env.SUI_PASS_TOKENS === 'true';
  const chain = active ? new Chain(await configuration()) : null;
  const pool = mysql.createPool(databaseConfiguration());
  const store = new Store(pool);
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
    if (chain) await chain.binding();
    if (process.connected) process.send?.({ type: 'worker-ready', active }, () => {});
    do {
      if (stopping) break;
      const job = chain ? await store.claim() : undefined;
      if (job && chain) await processJob(job, store, chain);
      if (!args.includes('--watch') || stopping) break;
      if (!job) await new Promise(resolve => setTimeout(resolve, active ? 2000 : 10000));
    } while (!stopping);
  } finally {
    try { await pool.end(); }
    finally { if (process.connected) process.disconnect?.(); }
  }
}
// Never print raw errors: SDK/database failures can include credentials, signed payloads or endpoint diagnostics.
main().catch(() => { console.error('Blockchain worker stopped. Check private configuration and pass queue status.'); process.exitCode = 1; });
