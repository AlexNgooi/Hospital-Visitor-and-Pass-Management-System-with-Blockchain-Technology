import { readFile, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createChildEnvironment } from './child-environment.mjs';

// Operator-only console maintenance: never imported or invoked by normal start, check, backup or stop.
const implementation = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
try {
  if (args.length !== 2 || args[0] !== '--runtime-root' || !process.stdin.isTTY || !process.stdout.isTTY)
    throw new Error('Run in an interactive terminal with --runtime-root and the existing Implementation path.');
  const runtime = resolve(args[1]);
  try { await access(resolve(runtime, 'tmp/manual-demo-native/launcher.lock')); throw new Error('Stop the owned native application before offline recovery.'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const config = JSON.parse(await readFile(resolve(runtime, 'infra/.env.native.json'), 'utf8'));
  const keys = JSON.parse(await readFile(resolve(runtime, 'tmp/manual-demo-native/runtime-keys.json'), 'utf8'));
  if (config.user !== 'hsaas_manual_native' || !Number.isInteger(config.port) || config.port < 1 || config.port > 65535
      || typeof config.password !== 'string' || !config.password || config.password.startsWith('REPLACE_')
      || keys.owner !== 'hsaas-manual-native-v1' || keys.database !== 'hsaas_manual_native' || keys.port !== config.port
      || !keys.hashing || !keys.signing || !keys.version)
    throw new Error('The existing dedicated native runtime configuration must be valid.');
  const jar = resolve(implementation, 'backend/target/hsaas-backend-0.0.1-SNAPSHOT.jar');
  await access(jar);
  const env = { ...createChildEnvironment(process.env), HSAAS_DB_URL: `jdbc:mysql://127.0.0.1:${config.port}/hsaas_manual_native?connectionTimeZone=UTC`,
    HSAAS_DB_USER: config.user, HSAAS_DB_PASSWORD: config.password, IDEMPOTENCY_HMAC_KEY: keys.hashing,
    SPRING_APPLICATION_JSON: JSON.stringify({ hsaas: { qr: { keys: { [keys.version]: keys.signing } } } }) };
  // Secrets remain in the original runtime and child environment; no arguments, copied config or log file contains them.
  const child = spawn('java', ['-jar', jar, '--spring.main.web-application-type=none', '--spring.flyway.enabled=false',
    '--spring.config.location=classpath:/application.yaml', '--spring.config.additional-location=', '--spring.config.import=',
    '--hsaas.environment=development', '--hsaas.blockchain-mode=disabled', '--hsaas.recovery.enabled=true',
    '--spring.main.banner-mode=off', '--logging.level.root=ERROR'], { env, cwd: implementation, stdio: 'inherit', windowsHide: true });
  child.on('error', () => { console.error('Unable to start offline recovery.'); process.exitCode = 1; });
  child.on('exit', code => { process.exitCode = code ?? 1; });
} catch (error) {
  // Known operational messages contain no parsed configuration values or generated credentials.
  console.error(error instanceof SyntaxError ? 'Invalid native runtime file.' : error.code ? 'Native runtime files are unavailable.' : error.message);
  process.exitCode = 1;
}
