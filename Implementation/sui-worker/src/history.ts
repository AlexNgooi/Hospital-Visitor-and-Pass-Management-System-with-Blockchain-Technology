import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import mysql, { type RowDataPacket, type ResultSetHeader } from 'mysql2/promise';
import { bcs } from '@mysten/sui/bcs';
import { ObjectError } from '@mysten/sui/client';
import { fromBase58 } from '@mysten/sui/utils';
import { Chain } from './chain.js';
import { configuration, enabled } from './config.js';
import { legacyHash, uuidBytes } from './evidence.js';

interface Source extends RowDataPacket {
  card_id: string; code: string; version: number; card_version: number; event_id: string;
  action: string; occurred: string; enrolled: string; target_ref: string; event_type: string;
  status: string | null; canonical_snapshot: string; nonce_hex: string; payload_hash: string;
  actor_token: string; confirmed_digest: string; chain_identifier: string; package_id: string; registry_id: string;
  sequence_no: number | null; current_state: string; state: string; previous_state: string;
}

const Receipt = bcs.struct('Receipt', { event_id: bcs.vector(bcs.u8()), commitment: bcs.vector(bcs.u8()),
  actor: bcs.vector(bcs.u8()), schema: bcs.u64() });

/** Check legacy evidence in the original deployment. This importer never signs or submits transactions. */
async function legacy(chain: Chain, row: Source, old: Source) {
  let field;
  try {
    field = (await chain.client.getDynamicField({ parentId: old.registry_id,
      name: { type: 'vector<u8>', bcs: bcs.vector(bcs.u8()).serialize(uuidBytes(row.event_id)).toBytes() } })).dynamicField;
  } catch (error) {
    if (!(error instanceof ObjectError && error.reason === 'notFound' && row.status === null)) throw error;
    return { origin: 'BACKFILL', check: null, reference: '' };
  }
  if (row.status !== 'CONFIRMED' || row.registry_id !== old.registry_id || row.package_id !== old.package_id ||
      row.chain_identifier !== old.chain_identifier || field.value.type !== `${old.package_id}::audit::Receipt` ||
      field.previousTransaction !== row.confirmed_digest ||
      legacyHash(row.canonical_snapshot,row.nonce_hex) !== row.payload_hash) throw new Error('LEGACY_MISMATCH');
  const receipt = Receipt.parse(field.value.bcs);
  if (receipt.schema !== '1' || !Buffer.from(receipt.event_id).equals(uuidBytes(row.event_id)) ||
      !Buffer.from(receipt.actor).equals(uuidBytes(row.actor_token)) ||
      Buffer.from(receipt.commitment).toString('hex') !== row.payload_hash) throw new Error('LEGACY_MISMATCH');
  const transaction = await chain.transaction(row.confirmed_digest);
  if (transaction && !transaction.status.success) throw new Error('LEGACY_FAILURE');
  const reference = Buffer.concat([fromBase58(old.chain_identifier),Buffer.from(old.package_id.slice(2),'hex'),
    Buffer.from(old.registry_id.slice(2),'hex'),uuidBytes(row.event_id),Buffer.from(row.payload_hash,'hex'),
    fromBase58(row.confirmed_digest)]).toString('hex');
  if (reference.length !== 352) throw new Error('LEGACY_FORMAT');
  return { origin: 'LEGACY_LINK', check: transaction ? 'TRANSACTION' : 'RECEIPT_ONLY', reference };
}

const sources = `
  SELECT c.id card_id,c.card_code code,c.version card_version,c.status current_state,c.enrolled_at enrolled,
    a.event_id,a.target_ref,a.action,COALESCE(e.event_type,a.action) event_type,
    COALESCE(e.occurred_at,a.occurred_at) occurred,
    JSON_UNQUOTE(JSON_EXTRACT(a.safe_snapshot,'$.version')) version,
    JSON_UNQUOTE(JSON_EXTRACT(a.safe_snapshot,'$.state')) state,
    JSON_UNQUOTE(JSON_EXTRACT(a.safe_snapshot,'$.previousState')) previous_state,
    p.sequence_no,o.status,o.canonical_snapshot,o.nonce_hex,o.payload_hash,o.actor_token,o.confirmed_digest,
    o.chain_identifier,o.package_id,o.registry_id
  FROM cards c JOIN audit_events a ON a.target_ref=CONCAT('CARD:',c.id)
  LEFT JOIN lifecycle_events e ON e.commitment_event_id=a.event_id AND e.card_id=c.id
  LEFT JOIN blockchain_outbox o ON o.event_id=a.event_id
  LEFT JOIN pass_activities p ON p.event_id=a.event_id
  WHERE c.environment='test' AND (e.id IS NOT NULL OR a.action='CARD_RENAMED')
  ORDER BY c.id,occurred,CAST(version AS UNSIGNED),a.event_id`;

async function main() {
  const [mode, runtime, approval, ...extra] = process.argv.slice(2);
  if (!enabled() || process.env.SUI_PASS_TOKENS !== 'true' || !runtime || !isAbsolute(runtime) ||
      !['--preview','--stage','--release'].includes(mode ?? '') || extra.length ||
      (mode === '--preview' ? approval !== undefined : !approval)) throw new Error('ARGUMENTS');
  const config = await configuration();
  const native = JSON.parse(await readFile(runtime,'utf8'));
  if (native.user !== 'hsaas_manual_native' || config.database.database !== native.user ||
      native.port !== config.database.port || config.database.host !== '127.0.0.1') throw new Error('DATABASE');
  const chain = new Chain(config);
  await chain.binding();
  const db = await mysql.createConnection({ ...config.database, user: native.user, password: native.password });
  try {
    await db.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY');
    const [rows] = await db.query<Source[]>(sources);
    const [cards] = await db.query<RowDataPacket[]>("SELECT id FROM cards WHERE environment='test'");
    const [count] = await db.query<RowDataPacket[]>("SELECT COUNT(*) n FROM lifecycle_events e JOIN cards c ON c.id=e.card_id WHERE c.environment='test'");
    await db.rollback();
    const old = rows.find(row => row.status === 'CONFIRMED');
    if (!old || old.chain_identifier !== config.chain || old.registry_id === config.registryId) throw new Error('LEGACY_BINDING');
    const registry = (await chain.client.getObject({ objectId: old.registry_id, include: {json:true} })).object;
    if (registry.type !== `${old.package_id}::audit::Registry` || String(registry.json?.schema) !== '1') throw new Error('LEGACY_BINDING');
    if (rows.filter(row => row.action !== 'CARD_RENAMED').length !== Number(count[0]?.n)) throw new Error('MISSING_EVENT');
    const groups = new Map<string,Source[]>();
    for (const row of rows) {
      const group = groups.get(row.card_id) ?? [];
      group.push(row);
      groups.set(row.card_id,group);
    }
    if (groups.size !== cards.length) throw new Error('MISSING_CARD');
    const plan = [];
    for (const group of groups.values()) {
      const first = group[0]!;
      if (first.action !== 'CARD_REGISTERED' || first.occurred !== first.enrolled) throw new Error('MISSING_CREATION');
      let version = -1;
      let state = 'AVAILABLE';
      for (const [sequence,row] of group.entries()) {
        if (row.action !== row.event_type || row.target_ref !== 'CARD:'+row.card_id ||
            (row.sequence_no !== null && row.sequence_no !== sequence)) throw new Error('SOURCE_MISMATCH');
        if (!['FOLLOWUP_RECORDED','CONTACT_REVEALED'].includes(row.action)) {
          if (Number(row.version) !== ++version || sequence && row.previous_state !== state) throw new Error('HISTORY_GAP');
          state = row.state;
        }
        const evidence = await legacy(chain,row,old);
        plan.push({ row, sequence, evidence });
      }
      if (version !== Number(first.card_version) || state !== first.current_state) throw new Error('FINAL_STATE');
      console.log(first.code,group.length,'activities');
    }
    const fingerprint = createHash('sha256').update(JSON.stringify([config.chain,config.packageId,config.registryId,rows])).digest('hex');
    console.log({ cards:groups.size, activities:plan.length, linked:plan.filter(x=>x.evidence.origin==='LEGACY_LINK').length, fingerprint });
    if (mode === '--preview') return;
    if (mode === '--stage' && approval !== fingerprint) throw new Error('PREVIEW_CHANGED');
    await db.beginTransaction();
    if (mode === '--release') {
      if (rows.some(row => row.sequence_no === null)) throw new Error('STAGING_REQUIRED');
      const [result] = await db.execute<ResultSetHeader>(`UPDATE pass_tokens t JOIN cards c ON c.id=t.card_id
        SET t.released=TRUE WHERE c.card_code=? AND c.environment='test' AND t.chain_id=? AND t.package_id=?
        AND t.index_id=? AND t.next_sequence>0 AND t.released=FALSE`,[approval!,config.chain,config.packageId,config.registryId]);
      if (result.affectedRows !== 1) throw new Error('RELEASE');
    } else {
      await db.query("SELECT id FROM cards WHERE environment='test' ORDER BY id FOR UPDATE");
      const [current] = await db.query<Source[]>(sources);
      if (JSON.stringify(current) !== JSON.stringify(rows)) throw new Error('PREVIEW_CHANGED');
      await db.execute('INSERT INTO pass_deployment VALUES(1,?,?,?) ON DUPLICATE KEY UPDATE singleton=1',
        [config.chain,config.packageId,config.registryId]);
      const [binding] = await db.execute<RowDataPacket[]>('SELECT singleton FROM pass_deployment WHERE chain_id=? AND package_id=? AND index_id=?',
        [config.chain,config.packageId,config.registryId]);
      if (binding.length !== 1) throw new Error('DEPLOYMENT');
      for (const { row, evidence } of plan) {
        if (row.sequence_no !== null) continue;
        await db.execute('CALL queue_pass_activity(?,?,?,?,?,?,?)',[row.card_id,row.event_id,row.action,row.occurred,
          evidence.origin,evidence.check,evidence.reference]);
      }
    }
    await db.commit();
    console.log('Local pass history updated.');
  } catch (error) { await db.rollback(); throw error; }
  finally { await db.end(); }
}
main().catch(() => { console.error('Pass history operation stopped. Check configuration, deployment and source history.'); process.exitCode=1; });
