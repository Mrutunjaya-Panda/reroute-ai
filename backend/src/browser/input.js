import { z } from 'zod';
import { classifySensitive } from '../ai/privacy.js';

export const reasons = Object.freeze(['CUSTOMER_NOT_REACHABLE', 'ADDRESS_ISSUE', 'FUTURE_DELIVERY_REQUESTED',
  'CUSTOMER_REFUSED', 'COD_NOT_READY']);

// Only an ISO calendar date may contain digits. Reject even spaced-out contacts,
// invisible separators, credentials, URLs and likely address fragments locally.
export function safeText(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 1000) return false;
  const text = value.normalize('NFKC').trim();
  const rest = text.replace(/\b20\d\d-(?:0[1-9]|1[012])-(?:0[1-9]|[12]\d|3[01])\b/g, '');
  if (/[^\p{L}\p{M} .,!?।'’()-]/u.test(rest) || /\p{L}\.\p{L}|\p{Script=Latin}{25}/u.test(rest)) return false;
  if (/\b(?:awb|ndr|token|bearer|secret|password|api\s*key|credential|canary|tracking|www|https?|phone|mobile|email|contact|my name|plot|gali|ghar|makan|society|tower|building|chowk|gaon|village|district|bazaar|cross|avenue|st)\b|पता|मकान|घर|सड़क|गली|नगर|पिन|फोन|नाम|வீடு|தெரு|முகவரி|நகர்|சாலை|பெயர்|தொலைபேசி/iu.test(rest)) return false;
  return !classifySensitive(rest).sensitive;
}

export const browserText = z.string().trim().refine(safeText);
export const startSchema = z.strictObject({ reasonCode: z.enum(reasons).optional(), startOver: z.boolean().optional() });
export const messageSchema = z.strictObject({ text: browserText, addressAlias: z.enum(['sample-a', 'sample-b','same-area']).optional() });
export function syntheticDraft(alias) {
  if (alias === 'same-area') return { house: 'Demo Unit', addressLine: 'Example Road', landmark: 'Sample Park', sameArea: true };
  if (!['sample-a', 'sample-b'].includes(alias)) return null;
  return { house: 'Demo Unit', addressLine: 'Example Road', landmark: 'Sample Park', pin: alias === 'sample-a' ? '560001' : '600001' };
}
