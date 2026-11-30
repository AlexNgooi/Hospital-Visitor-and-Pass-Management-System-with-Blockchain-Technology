import { writeFile, realpath } from 'node:fs/promises';
import { isAbsolute, relative, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';

/** Explicit local provisioning only: creates one dedicated key outside the checkout and never prints secret material. */
async function create() {
  const requested = process.argv[2];
  if (!requested || process.argv.length !== 3 || !isAbsolute(requested)) throw new Error();
  const repo = await realpath(resolve(fileURLToPath(new URL('../../..', import.meta.url))));
  const destination = resolve(await realpath(dirname(requested)), basename(requested));
  const rel = relative(repo, destination);
  if (!rel.startsWith('..') && !isAbsolute(rel)) throw new Error();
  const key = Ed25519Keypair.generate();
  await writeFile(destination, `${key.getSecretKey()}\n`, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
  console.log(`Project Testnet address: ${key.toSuiAddress()}`);
  console.log('Key created in the explicitly selected file. Restrict its Windows ACL before use.');
}
create().catch(() => { console.error('Wallet not created. Choose a new absolute file outside the checkout in an existing private directory.'); process.exitCode = 1; });
