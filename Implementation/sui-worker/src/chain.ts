import { SuiGrpcClient } from '@mysten/sui/grpc';
import { ObjectError, TransactionError } from '@mysten/sui/client';
import { bcs } from '@mysten/sui/bcs';
import { Transaction } from '@mysten/sui/transactions';
import { normalizeSuiAddress } from '@mysten/sui/utils';
import type { Configuration } from './config.js';
import { activity, uuidBytes, type Job } from './evidence.js';

const Activity = bcs.struct('Activity', {
  event_key: bcs.vector(bcs.u8()), kind: bcs.u8(), occurred_ms: bcs.u64(), origin: bcs.u8(),
  commitment: bcs.vector(bcs.u8()), legacy_reference: bcs.vector(bcs.u8()),
});

export class Chain {
  readonly client = new SuiGrpcClient({ network: 'testnet', baseUrl: 'https://fullnode.testnet.sui.io:443',
    fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000) }) });
  constructor(private readonly config: Configuration) {}
  get address(): string { return this.config.signer.toSuiAddress(); }
  async binding() {
    this.client.cache.clear();
    const actual = await this.client.getChainIdentifier();
    const { object } = await this.client.getObject({ objectId: this.config.registryId, include: { json: true } });
    if (actual.chainIdentifier !== this.config.chain || object.type !== `${this.config.packageId}::audit::PassIndex`
        || normalizeSuiAddress(String(object.json?.publisher)) !== this.address) throw new Error('BINDING_MISMATCH');
  }

  private async field(parentId: string, type: string, bytes: Uint8Array) {
    try {
      return (await this.client.getDynamicField({ parentId, name: { type, bcs: bytes } })).dynamicField;
    } catch (error) {
      if (error instanceof ObjectError && error.reason === 'notFound') return undefined;
      throw error;
    }
  }

  /** A missing transaction lookup is distinct from an absent or conflicting activity. */
  async receipt(job: Job) {
    if (job.chain_id !== this.config.chain || job.package_id !== this.config.packageId ||
        job.index_id !== this.config.registryId) throw new Error('BINDING_MISMATCH');
    const entry = await this.field(job.index_id, 'vector<u8>', bcs.vector(bcs.u8()).serialize(uuidBytes(job.pass_key)).toBytes());
    if (!entry) {
      if (job.sequence_no || job.token_id) throw new Error('CHAIN_MISMATCH');
      return undefined;
    }
    const token = normalizeSuiAddress(Buffer.from(entry.value.bcs).toString('hex'));
    if (entry.value.bcs.length !== 32 || (job.token_id && token !== job.token_id)) throw new Error('CHAIN_MISMATCH');
    const field = await this.field(token, 'u64', bcs.u64().serialize(job.sequence_no).toBytes());
    if (!field) {
      if (!job.sequence_no) throw new Error('CHAIN_MISMATCH');
      return undefined;
    }
    if (field.value.type !== `${job.package_id}::audit::Activity` ||
        !Buffer.from(Activity.serialize(activity(job)).toBytes()).equals(Buffer.from(field.value.bcs)) ||
        !field.previousTransaction || job.digest && job.digest !== field.previousTransaction) throw new Error('CHAIN_MISMATCH');
    return { token, digest: field.previousTransaction };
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
  async sign(job: Job) {
    const { balance } = await this.client.getBalance({ owner: this.address });
    if (BigInt(balance.balance) < BigInt(this.config.gas)) throw new Error('LOW_TESTNET_GAS');
    const tx = new Transaction();
    tx.setSender(this.address);
    tx.setGasBudget(this.config.gas);
    // Faucet funds can reside in the address balance without a spendable coin object.
    if (BigInt(balance.coinBalance) < BigInt(this.config.gas) &&
        BigInt(balance.addressBalance) >= BigInt(this.config.gas)) {
      const { systemState } = await this.client.getCurrentSystemState();
      const { referenceGasPrice } = await this.client.getReferenceGasPrice();
      tx.setGasPrice(referenceGasPrice);
      tx.setGasPayment([]);
      tx.setExpiration({ ValidDuring: {
        minEpoch: String(systemState.epoch), maxEpoch: String(BigInt(systemState.epoch) + 1n),
        minTimestamp: null, maxTimestamp: null, chain: this.config.chain,
        nonce: crypto.getRandomValues(new Uint32Array(1))[0]!,
      } });
    }
    const record = activity(job);
    const creating = job.sequence_no === 0;
    if (!creating && !job.token_id) throw new Error('LOCAL_MISMATCH');
    const target = creating ? job.index_id : job.token_id!;
    const { object } = await this.client.getObject({ objectId: target });
    if (object.owner.$kind !== 'Shared') throw new Error('CHAIN_MISMATCH');
    const shared = tx.sharedObjectRef({ objectId: target, initialSharedVersion: object.owner.Shared.initialSharedVersion, mutable: true });
    tx.moveCall({
      target: `${job.package_id}::audit::${creating ? 'create_pass' : 'append_activity'}`,
      arguments: [shared, tx.pure.vector('u8', uuidBytes(job.pass_key)),
        ...(creating ? [] : [tx.pure.u64(job.sequence_no)]), tx.pure.vector('u8', record.event_key),
        tx.pure.u8(record.kind), tx.pure.u64(record.occurred_ms), tx.pure.u8(record.origin),
        tx.pure.vector('u8', record.commitment), tx.pure.vector('u8', record.legacy_reference)],
    });
    const bytes = await tx.build({ client: this.client });
    const { signature } = await this.config.signer.signTransaction(bytes);
    return { bytes: Buffer.from(bytes).toString('base64'), signature, digest: await tx.getDigest() };
  }

  async execute(bytes: string, signature: string) {
    return this.client.executeTransaction({ transaction: Buffer.from(bytes, 'base64'), signatures: [signature], signal: AbortSignal.timeout(10000) });
  }
}
