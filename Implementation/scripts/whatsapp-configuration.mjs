import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';

/** Read only an explicitly selected private file; expose secrets solely to the backend child environment. */
export async function whatsappEnvironment(filename) {
  if (!isAbsolute(filename)) throw new Error('WhatsApp configuration requires an absolute private file path');
  const value = JSON.parse(await readFile(filename, 'utf8'));
  const fields = ['accountType', 'deliveryMode', 'accountSid', 'authToken', 'from', 'contentSid', 'callbackBaseUrl', 'returnLocation', 'workerEnabled'];
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !fields.includes(key))
      || fields.some(key => key === 'workerEnabled' ? typeof value[key] !== 'boolean' : typeof value[key] !== 'string')
      || !['tryout', 'sandbox-api', 'approved-template'].includes(value.accountType)
      || !['session', 'template'].includes(value.deliveryMode)
      || value.accountType === 'tryout' && value.workerEnabled) throw new Error('Invalid WhatsApp configuration');
  // Actual enabled-mode validation occurs at backend startup. No configuration value is printed or passed on argv.
  return {
    WHATSAPP_ACCOUNT_TYPE: value.accountType, WHATSAPP_DELIVERY_MODE: value.deliveryMode,
    TWILIO_ACCOUNT_SID: value.accountSid, TWILIO_AUTH_TOKEN: value.authToken, TWILIO_WHATSAPP_FROM: value.from,
    TWILIO_CONTENT_SID: value.contentSid, WHATSAPP_CALLBACK_BASE_URL: value.callbackBaseUrl,
    WHATSAPP_RETURN_LOCATION: value.returnLocation, WHATSAPP_WORKER_ENABLED: String(value.workerEnabled),
  };
}
