import { SuiGrpcClient } from '@mysten/sui/grpc';
import { ObjectError, TransactionError } from '@mysten/sui/client';
import { bcs } from '@mysten/sui/bcs';
import { Transaction } from '@mysten/sui/transactions';
import { normalizeSuiAddress } from '@mysten/sui/utils';
import type { Configuration } from './config.js';
import { uuidBytes, type Job } from './evidence.js';

const Receipt = bcs.struct('Receipt', { event_id: bcs.vector(bcs.u8()), commitment: bcs.vector(bcs.u8()), actor: bcs.vector(bcs.u8()), schema: bcs.u64() });
/** The only remote endpoint is official Testnet; the live genesis, registry type and publisher are checked per job. */
export class Chain {
  readonly client = new SuiGrpcClient({ network: 'testnet', baseUrl: 'https://fullnode.testnet.sui.io:443',
    fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000) }) });
  constructor(private readonly config: Configuration) {}
  get address(): string { return this.config.signer.toSuiAddress(); }
  async binding(job: Job): Promise<void> {
    if (job.chain_identifier !== this.config.chain || job.package_id !== this.config.packageId || job.registry_id !== this.config.registryId)
      throw new Error('BINDING_MISMATCH');
    this.client.cache.clear();
    const actual = await this.client.getChainIdentifier({ signal: AbortSignal.timeout(10000) });
    if (actual.chainIdentifier !== job.chain_identifier) throw new Error('BINDING_MISMATCH');
    const { object } = await this.client.getObject({ objectId: job.registry_id, include: { json: true }, signal: AbortSignal.timeout(10000) });
    if (object.type !== `${job.package_id}::audit::Registry` || !object.json || String(object.json.schema) !== '1'
        || !/^0x[0-9a-fA-F]{64}$/.test(String(object.json.publisher))
        || normalizeSuiAddress(String(object.json.publisher)) !== this.config.signer.toSuiAddress()) throw new Error('BINDING_MISMATCH');
  }
  /** Missing objects are distinguished from transport failures; RPC errors never mean absence. */
  async receipt(job: Job): Promise<{ digest: string; checkpoint: string | null } | undefined> {
    let field;
    try {
      field = (await this.client.getDynamicField({ parentId: job.registry_id,
        name: { type: 'vector<u8>', bcs: bcs.vector(bcs.u8()).serialize(uuidBytes(job.event_id)).toBytes() },
        signal: AbortSignal.timeout(10000) })).dynamicField;
    } catch (error) {
      if (error instanceof ObjectError && error.reason === 'notFound') return undefined;
      throw error;
    }
    if (field.value.type !== `${job.package_id}::audit::Receipt`) throw new Error('CHAIN_MISMATCH');
    let actual;
    try { actual = Receipt.parse(field.value.bcs); }
    catch { throw new Error('CHAIN_MISMATCH'); }
    if (Buffer.from(actual.event_id).toString('hex') !== Buffer.from(uuidBytes(job.event_id)).toString('hex')
        || Buffer.from(actual.commitment).toString('hex') !== job.payload_hash
        || Buffer.from(actual.actor).toString('hex') !== Buffer.from(uuidBytes(job.actor_token)).toString('hex')
        || actual.schema !== '1' || !field.previousTransaction) throw new Error('CHAIN_MISMATCH');
    const transaction = await this.transaction(field.previousTransaction);
    if (!transaction?.status.success) throw new Error('CHAIN_MISMATCH');
    return { digest: transaction.digest, checkpoint: transaction.checkpoint };
  }
  async transaction(digest: string) {
    try {
      const result = await this.client.getTransaction({ digest, signal: AbortSignal.timeout(10000) });
      return result.Transaction ?? result.FailedTransaction;
    } catch (error) {
      if (error instanceof TransactionError && error.reason === 'notFound') return undefined;
      throw error;
    }
  }
  /** Building and signing happen without database locks; caller persists these exact bytes before executing them. */
  async sign(job: Job) {
    const { balance } = await this.client.getBalance({ owner: this.address, signal: AbortSignal.timeout(10000) });
    if (BigInt(balance.balance) < BigInt(this.config.gas)) throw new Error('LOW_TESTNET_GAS');
    const tx = new Transaction();
    tx.setSender(this.config.signer.toSuiAddress()); tx.setGasBudget(this.config.gas);
    tx.moveCall({ target: `${job.package_id}::audit::commit`, arguments: [tx.object(job.registry_id),
      tx.pure.vector('u8', uuidBytes(job.event_id)), tx.pure.vector('u8', Buffer.from(job.payload_hash, 'hex')),
      tx.pure.vector('u8', uuidBytes(job.actor_token))] });
    const bytes = await tx.build({ client: this.client });
    const { signature } = await this.config.signer.signTransaction(bytes);
    return { bytes: Buffer.from(bytes).toString('base64'), signature, digest: await tx.getDigest() };
  }
  /** Replays must contain exactly the expected commitment call, without unrelated transfers, calls or oversized gas. */
  async validateSigned(job: Job): Promise<void> {
    try { await this.validateSignedContents(job); }
    catch { throw new Error('LOCAL_MISMATCH'); }
  }
  private async validateSignedContents(job: Job): Promise<void> {
    if (!job.signed_bytes || !job.signed_signature || !job.submitted_digest) throw new Error('LOCAL_MISMATCH');
    const tx = Transaction.from(job.signed_bytes), data = tx.getData(), call = data.commands[0]?.MoveCall;
    if (data.sender !== this.address || data.commands.length !== 1 || !call || data.inputs.length !== 4
        || call.package !== job.package_id || call.module !== 'audit' || call.function !== 'commit' || call.typeArguments.length
        || call.arguments.length !== 4 || call.arguments.some((arg, index) => arg.$kind !== 'Input' || arg.Input !== index)
        || data.inputs[0]?.Object?.SharedObject?.objectId !== job.registry_id
        || !data.inputs[0]?.Object?.SharedObject?.mutable
        || data.gasData.owner !== this.address || !data.gasData.budget || BigInt(data.gasData.budget) > BigInt(this.config.gas)
        || await tx.getDigest() !== job.submitted_digest) throw new Error('LOCAL_MISMATCH');
    const expected = [uuidBytes(job.event_id), Buffer.from(job.payload_hash, 'hex'), uuidBytes(job.actor_token)];
    if (expected.some((value, index) => data.inputs[index + 1]?.Pure?.bytes !== bcs.vector(bcs.u8()).serialize(value).toBase64())) throw new Error('LOCAL_MISMATCH');
  }
  async execute(bytes: string, signature: string) {
    return this.client.executeTransaction({ transaction: Buffer.from(bytes, 'base64'), signatures: [signature], signal: AbortSignal.timeout(10000) });
  }
}
