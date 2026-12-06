import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';

/** Read only an explicitly selected private file; expose secrets solely to the backend child environment. */
export async function whatsappEnvironment(filename) {
  if (!isAbsolute(filename)) throw new Error('WhatsApp configuration requires an absolute private file path');
  const value = JSON.parse(await readFile(filename, 'utf8'));
  const fields = ['accountType', 'deliveryMode', 'accountSid', 'authToken', 'from', 'contentSid', 'callbackBaseUrl', 'returnLocation', 'workerEnabled'];
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => ![...fields, 'trialRecipient'].includes(key))
      || fields.some(key => key === 'workerEnabled' ? typeof value[key] !== 'boolean' : typeof value[key] !== 'string')
      || value.trialRecipient !== undefined && typeof value.trialRecipient !== 'string'
      || !['tryout', 'tryout-demo', 'sandbox-api', 'approved-template'].includes(value.accountType)
      || !['session', 'template'].includes(value.deliveryMode)
      || value.accountType === 'tryout' && value.workerEnabled) throw new Error('Invalid WhatsApp configuration');
  // Actual enabled-mode validation occurs at backend startup. No configuration value is printed or passed on argv.
  if (value.accountType === 'tryout-demo' && (value.deliveryMode !== 'template'
      || !/^HX[0-9a-fA-F]{32}$/.test(value.contentSid) || !/^\+[1-9][0-9]{7,14}$/.test(value.trialRecipient ?? '')))
    throw new Error('Trial demo requires the Console preset Content SID and exact verified test recipient');
  return {
    WHATSAPP_ACCOUNT_TYPE: value.accountType, WHATSAPP_DELIVERY_MODE: value.deliveryMode,
    TWILIO_ACCOUNT_SID: value.accountSid, TWILIO_AUTH_TOKEN: value.authToken, TWILIO_WHATSAPP_FROM: value.from,
    TWILIO_CONTENT_SID: value.contentSid, WHATSAPP_CALLBACK_BASE_URL: value.callbackBaseUrl,
    WHATSAPP_RETURN_LOCATION: value.returnLocation, WHATSAPP_WORKER_ENABLED: String(value.workerEnabled),
    WHATSAPP_TRIAL_RECIPIENT: value.trialRecipient ?? '',
  };
}
