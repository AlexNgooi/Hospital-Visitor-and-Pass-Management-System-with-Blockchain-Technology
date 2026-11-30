import { readFile } from 'node:fs/promises';

/** Native capture accepts only public deployment coordinates from an explicitly selected operator file. */
export async function blockchainConfiguration(path) {
  if (!path) return { mode: 'disabled', environment: {} };
  const config = JSON.parse(await readFile(path, 'utf8'));
  if (!config || typeof config !== 'object' || Array.isArray(config)
      || Object.keys(config).some(key => !['mode', 'chainIdentifier', 'packageId', 'registryId'].includes(key))
      || !['disabled', 'testnet'].includes(config.mode)) throw new Error('Invalid blockchain capture configuration');
  if (config.mode === 'disabled') return { mode: 'disabled', environment: {} };
  if (typeof config.chainIdentifier !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(config.chainIdentifier)
      || ![config.packageId, config.registryId].every(value => typeof value === 'string' && /^0x[0-9a-f]{64}$/.test(value)))
    throw new Error('Invalid Testnet deployment binding');
  return { mode: 'testnet', environment: { SUI_CHAIN_IDENTIFIER: config.chainIdentifier, SUI_PACKAGE_ID: config.packageId, SUI_REGISTRY_ID: config.registryId } };
}
