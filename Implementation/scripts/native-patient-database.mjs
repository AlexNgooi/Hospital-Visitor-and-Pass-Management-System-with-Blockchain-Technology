import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { parseEnv } from 'node:util';

/** Only the backend receives this separately provisioned view-only database credential. */
export async function nativePatientDatabase(path) {
  if (typeof path !== 'string' || !isAbsolute(path)) throw new Error('Absolute patient database configuration required');
  const values = parseEnv(await readFile(path, 'utf8'));
  const allowed = new Set(['PATIENT_DB_PORT', 'PATIENT_DB_USER', 'PATIENT_DB_PASSWORD']);
  const port = Number(values.PATIENT_DB_PORT ?? '3306');
  if (Object.keys(values).some(name => !allowed.has(name)) || !Number.isInteger(port) || port < 1 || port > 65535
      || values.PATIENT_DB_USER !== 'hsaas_patient_reader' || !values.PATIENT_DB_PASSWORD?.trim()
      || values.PATIENT_DB_PASSWORD.startsWith('REPLACE_')) throw new Error('Invalid dummy patient database configuration');
  return { ...values, PATIENT_DB_PORT: String(port), HSAAS_PATIENT_LOOKUP: 'database' };
}
