import { access, mkdir, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { decodeSuiPrivateKey } from '@mysten/sui/cryptography';

/** Explicit offline provisioning creates a NEW project identity and CLI bundle; no existing key is read. */
async function provision() {
  const requested = process.argv[2];
  if (process.argv.length !== 3 || !requested || !isAbsolute(requested)) throw new Error();
  const repo = await realpath(resolve(fileURLToPath(new URL('../../..', import.meta.url))));
  const destination = resolve(await realpath(dirname(requested)), basename(requested));
  const rel = relative(repo, destination);
  if (!rel.startsWith('..') && !isAbsolute(rel)) throw new Error();
  // Reject other repositories/worktrees too, including parent paths resolved through junctions.
  for (let ancestor = dirname(destination); ; ancestor = dirname(ancestor)) {
    let gitPresent = true;
    try { await access(resolve(ancestor, '.git')); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') gitPresent = false; else throw error; }
    if (gitPresent) throw new Error();
    if (dirname(ancestor) === ancestor) break;
  }
  // Atomic directory creation refuses existing identities; partial output is retained for operator inspection.
  await mkdir(destination, { mode: 0o700 });
  const key = Ed25519Keypair.generate();
  const secret = key.getSecretKey();
  const decoded = decodeSuiPrivateKey(secret);
  if (decoded.scheme !== 'ED25519') throw new Error();
  const address = key.toSuiAddress();
  // Sui FileBasedKeystore stores base64(flag || secret); Ed25519 has scheme flag zero.
  const encoded = Buffer.concat([Buffer.from([0]), Buffer.from(decoded.secretKey)]).toString('base64');
  const keystore = resolve(destination, 'sui.keystore').replaceAll('\\', '/');
  const config = `keystore:\n  File: ${JSON.stringify(keystore)}\nenvs:\n  - alias: testnet\n    rpc: https://fullnode.testnet.sui.io:443\nactive_env: testnet\nactive_address: ${JSON.stringify(address)}\n`;
  const options = { encoding: 'utf8' as const, flag: 'wx', mode: 0o600 };
  await writeFile(resolve(destination, 'project-testnet.key'), `${secret}\n`, options);
  await writeFile(keystore, `${JSON.stringify([encoded])}\n`, options);
  await writeFile(resolve(destination, 'client.yaml'), config, options);
  // Written last: only this public marker identifies a completely provisioned bundle.
  await writeFile(resolve(destination, 'wallet-public.json'), `${JSON.stringify({ network: 'testnet', address }, null, 2)}\n`, options);
  console.log(`Project Testnet address: ${address}`);
  console.log('Offline bundle complete. Restrict Windows ACLs and back up privately before funding. No network or transaction was used.');
}
provision().catch(() => {
  console.error('Provisioning incomplete. Use a NEW absolute directory outside every checkout with an existing private parent. Preserve any partial files for local inspection; do not print or reuse them automatically.');
  process.exitCode = 1;
});
