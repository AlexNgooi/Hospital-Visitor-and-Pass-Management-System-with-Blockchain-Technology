import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';

/** Only immutable, non-personal attributes are passed to the contract. */
export interface Job extends RowDataPacket {
  event_id: string; card_id: string; pass_key: string; token_id: string | null;
  event_key: string; sequence_no: number; occurred_at: string; event_type: string;
  origin: string; legacy_reference: string; evidence_hash: string;
  chain_id: string; package_id: string; index_id: string;
  lease_token: string; digest: string | null; signed_bytes: string | null; signature: string | null;
  attempts: number;
}

export function legacyHash(canonical: string, nonce: string): string {
  if (!/^[0-9a-f]{64}$/.test(nonce)) throw new Error('LOCAL_MISMATCH');
  return createHash('sha256').update('HSAAS_COMMITMENT_V1\0').update(canonical, 'utf8').update(Buffer.from(nonce, 'hex')).digest('hex');
}
export function uuidBytes(uuid: string): Uint8Array {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) throw new Error('LOCAL_MISMATCH');
  return Buffer.from(uuid.replaceAll('-', ''), 'hex');
}

export function activity(job: Job) {
  const kind = ['CARD_REGISTERED','ISSUED','RETURNED','OVERDUE','MARKED_LOST','DISABLED','RESTORED',
    'CARD_RENAMED','FOLLOWUP_RECORDED'].indexOf(job.event_type === 'CONTACT_REVEALED' ? 'FOLLOWUP_RECORDED' : job.event_type);
  const origin = ['LIVE','LEGACY_LINK','BACKFILL'].indexOf(job.origin);
  const occurred = Date.parse(job.occurred_at.replace(' ', 'T') + 'Z');
  if (kind < 0 || origin < 0 || !Number.isSafeInteger(occurred) || occurred < 0 ||
      !/^[0-9a-f]{64}$/i.test(job.evidence_hash) ||
      !(origin === 1 ? /^[0-9a-f]{352}$/i.test(job.legacy_reference) : job.legacy_reference === '') ||
      (kind === 0) !== (job.sequence_no === 0)) throw new Error('LOCAL_MISMATCH');
  return { event_key: uuidBytes(job.event_key), kind, occurred_ms: BigInt(occurred), origin,
    commitment: Buffer.from(job.evidence_hash, 'hex'), legacy_reference: Buffer.from(job.legacy_reference, 'hex') };
}
