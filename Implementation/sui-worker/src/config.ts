import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { fromBase58 } from '@mysten/sui/utils';

/** Explicit opt-in is evaluated before opening a database, key file or network connection. */
export function enabled(): boolean {
  return process.env.BLOCKCHAIN_MODE === 'testnet' && process.env.HSAAS_SUI_WORKER_ENABLED === 'true';
}
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error('CONFIGURATION_REQUIRED');
  return value;
}
export async function configuration() {
  const chain = required('SUI_CHAIN_IDENTIFIER');
  if (fromBase58(chain).length !== 32) throw new Error('INVALID_CHAIN_IDENTIFIER');
  const packageId = required('SUI_PACKAGE_ID'), registryId = required('SUI_REGISTRY_ID');
  if (![packageId, registryId].every(value => /^0x[0-9a-f]{64}$/.test(value))) throw new Error('INVALID_DEPLOYMENT_BINDING');
  const keyPath = required('SUI_SIGNER_FILE');
  const repo = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
  const rel = relative(repo, keyPath);
  // The dedicated project key is provisioned by the operator outside any checkout, never discovered automatically.
  if (!isAbsolute(keyPath) || (!rel.startsWith('..') && !isAbsolute(rel))) throw new Error('SIGNER_MUST_BE_OUTSIDE_REPOSITORY');
  const key = (await readFile(keyPath, 'utf8')).trim();
  if (!key.startsWith('suiprivkey1')) throw new Error('INVALID_SIGNER_FILE');
  const signer = Ed25519Keypair.fromSecretKey(key);
  const gas = Number(process.env.SUI_GAS_BUDGET_MIST ?? '10000000');
  if (!Number.isSafeInteger(gas) || gas < 1000000 || gas > 50000000) throw new Error('INVALID_GAS_BUDGET');
  return { chain, packageId, registryId, signer, gas, database: databaseConfiguration() };
}

/** Local-only startup checks connectivity without opening a signing key. */
export function databaseConfiguration() {
  const database = required('SUI_WORKER_DB_NAME');
  if (!/^hsaas_[a-zA-Z0-9_]+$/.test(database) || database.toLowerCase() === 'hsaas_db') throw new Error('DEDICATED_DATABASE_REQUIRED');
  const host = process.env.SUI_WORKER_DB_HOST ?? '127.0.0.1';
  if (!['127.0.0.1', 'localhost', '::1'].includes(host)) throw new Error('LOCAL_DATABASE_REQUIRED');
  const port = Number(process.env.SUI_WORKER_DB_PORT ?? '3306');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('INVALID_DATABASE_PORT');
  return {host, port, database, user: required('SUI_WORKER_DB_USER'), password: required('SUI_WORKER_DB_PASSWORD'),
    timezone: 'Z', dateStrings: true, supportBigNumbers: true, bigNumberStrings: true, connectionLimit: 2,
    connectTimeout: 5000, enableKeepAlive: true };
}
export type Configuration = Awaited<ReturnType<typeof configuration>>;
