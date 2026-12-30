import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { parseEnv } from 'node:util';

const names = new Set(['BLOCKCHAIN_MODE', 'HSAAS_SUI_WORKER_ENABLED', 'SUI_CHAIN_IDENTIFIER', 'SUI_PACKAGE_ID',
  'SUI_REGISTRY_ID', 'SUI_PASS_TOKENS', 'SUI_SIGNER_FILE', 'SUI_GAS_BUDGET_MIST', 'SUI_WORKER_DB_HOST', 'SUI_WORKER_DB_PORT',
  'SUI_WORKER_DB_NAME', 'SUI_WORKER_DB_USER', 'SUI_WORKER_DB_PASSWORD']);

/** Explicit native opt-in reads one private file in place; secrets belong only to the worker child environment. */
export async function nativeBlockchainWorker(path, native, capture, explicitCapture) {
  if (typeof path !== 'string' || !isAbsolute(path)) throw new Error('Absolute worker configuration required');
  const values = parseEnv(await readFile(path, 'utf8'));
  if (Object.keys(values).some(name => !names.has(name)) || values.BLOCKCHAIN_MODE !== 'testnet'
      || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(values.SUI_CHAIN_IDENTIFIER ?? '')
      || ![values.SUI_PACKAGE_ID, values.SUI_REGISTRY_ID].every(value => /^0x[0-9a-f]{64}$/.test(value ?? ''))
      || !isAbsolute(values.SUI_SIGNER_FILE ?? '')
      || !['127.0.0.1', 'localhost', '::1'].includes(values.SUI_WORKER_DB_HOST ?? '127.0.0.1')
      || Number(values.SUI_WORKER_DB_PORT ?? '3306') !== native.port
      || values.SUI_WORKER_DB_NAME !== 'hsaas_manual_native'
      || !values.SUI_WORKER_DB_USER || ['root', native.user.toLowerCase()].includes(values.SUI_WORKER_DB_USER.toLowerCase())
      || !values.SUI_WORKER_DB_PASSWORD || values.SUI_WORKER_DB_PASSWORD.startsWith('REPLACE_'))
    throw new Error('Invalid native worker configuration');
  const gas = Number(values.SUI_GAS_BUDGET_MIST ?? '10000000');
  if (!Number.isSafeInteger(gas) || gas < 1000000 || gas > 50000000) throw new Error('Invalid worker gas budget');
  const binding = { SUI_CHAIN_IDENTIFIER: values.SUI_CHAIN_IDENTIFIER, SUI_PACKAGE_ID: values.SUI_PACKAGE_ID,
    SUI_REGISTRY_ID: values.SUI_REGISTRY_ID };
  // One source of public coordinates prevents a running worker from silently targeting another deployment.
  if (explicitCapture && (capture.mode !== 'testnet' || Object.entries(binding).some(([name, value]) => capture.environment[name] !== value)))
    throw new Error('Capture and worker deployment must match');
  // The legacy registry cannot accept pass tokens. Existing worker files stay connected in local mode.
  const active = values.SUI_PASS_TOKENS === 'true';
  if (explicitCapture && !active) throw new Error('Pass token deployment must be enabled explicitly');
  return { capture: active ? { mode: 'testnet', environment: binding } : { mode: 'disabled', environment: {} },
    environment: { ...values, HSAAS_SUI_WORKER_ENABLED: 'true' } };
}
