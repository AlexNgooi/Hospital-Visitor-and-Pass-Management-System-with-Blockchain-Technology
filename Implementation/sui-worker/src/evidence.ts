import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { RowDataPacket } from 'mysql2/promise';

/** Queue data is untrusted until its exact bytes, audit origin and deployment binding have been recomputed. */
export interface Job extends RowDataPacket {
  event_id: string; canonical_snapshot: string; nonce_hex: string; payload_hash: string; actor_token: string;
  chain_identifier: string; package_id: string; registry_id: string; status: string; attempts: number;
  submitted_digest: string | null; confirmed_digest: string | null; signed_bytes: string | null;
  signed_signature: string | null; verify_requested: number; lease_token: string;
  audit_action: string; audit_target: string; audit_actor: string | null; audit_snapshot: unknown; audit_time: string;
}
export function commitment(canonical: string, nonce: string): string {
  if (!/^[0-9a-f]{64}$/.test(nonce)) throw new Error('LOCAL_MISMATCH');
  return createHash('sha256').update('HSAAS_COMMITMENT_V1\0').update(canonical, 'utf8').update(Buffer.from(nonce, 'hex')).digest('hex');
}
export function uuidBytes(uuid: string): Uint8Array {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) throw new Error('LOCAL_MISMATCH');
  return Buffer.from(uuid.replaceAll('-', ''), 'hex');
}
export function validateLocal(job: Job): void {
  try { validateCaptured(job); }
  catch { throw new Error('LOCAL_MISMATCH'); }
}
function validateCaptured(job: Job): void {
  const parts: unknown = JSON.parse(job.canonical_snapshot);
  if (!Array.isArray(parts) || !parts.every(value => typeof value === 'string') || parts.length < 12
      || parts[0] !== 'HSAAS_PROOF_V1' || parts[1] !== 'testnet' || parts[2] !== job.chain_identifier
      || parts[3] !== job.package_id || parts[4] !== job.registry_id || parts[5] !== job.event_id
      || parts[6] !== job.actor_token || parts[7] !== job.audit_action || parts[8] !== job.audit_target
      || parts[9] !== (job.audit_actor === null ? '-' : String(job.audit_actor)) || parts[11] !== job.audit_time
      || commitment(job.canonical_snapshot, job.nonce_hex) !== job.payload_hash) throw new Error('LOCAL_MISMATCH');
  const snapshot = typeof job.audit_snapshot === 'string' ? JSON.parse(job.audit_snapshot) : job.audit_snapshot;
  if (!isDeepStrictEqual(JSON.parse(parts[10]!), snapshot)) throw new Error('LOCAL_MISMATCH');
  // These source fields cannot legitimately change after their event. Later returns are excluded from issue evidence.
  if (['ISSUED', 'RETURNED'].includes(job.audit_action)) {
    if (parts.length % 2 !== 0 || !job.source_assignment || job.source_event_type !== job.audit_action
        || job.source_actor !== job.audit_actor) throw new Error('LOCAL_MISMATCH');
    const facts = new Map<string, string>();
    for (let index = 12; index < parts.length; index += 2) facts.set(parts[index]!, parts[index + 1]!);
    const fields = ['pass_reference', 'card_id', 'registration_id', 'issued_at', 'due_at', 'issued_by', 'returned_at', 'returned_by', 'closed_at', 'closure_reason', 'return_rule_key', 'return_rule_version', 'operation_origin', 'environment'];
    if (facts.get('id') !== job.source_assignment || fields.some(field => facts.get(field) !== (job[`source_${field}`] ?? '-'))) throw new Error('LOCAL_MISMATCH');
  }
  uuidBytes(job.event_id); uuidBytes(job.actor_token);
}
