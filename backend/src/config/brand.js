import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../conversation/language.js';

const actions = ['REATTEMPT', 'UPDATE_ADDRESS', 'RTO', 'PREPAID', 'STOP', 'HANDOFF'];
const subset = values => z.array(z.enum(values)).min(1).refine(list => new Set(list).size === list.length);
const schema = z.object({
  brandId: z.string().regex(/^[a-z][a-z0-9_-]*$/),
  displayName: z.string().trim().min(1).max(80),
  tone: z.enum(['polite', 'concise', 'friendly']),
  allowedLanguages: subset(SUPPORTED_LANGUAGES),
  defaultFallbackLanguage: z.enum(SUPPORTED_LANGUAGES),
  allowedActions: subset(actions),
}).strict().refine(p => p.allowedLanguages.includes(p.defaultFallbackLanguage));

export function validateBrandConfig(raw) {
  const result = schema.safeParse(raw);
  if (!result.success) throw new Error('Invalid brand configuration');
  const policy = result.data;
  if (!policy.allowedActions.includes('STOP')) policy.allowedActions.push('STOP');
  Object.freeze(policy.allowedActions);
  Object.freeze(policy.allowedLanguages);
  return Object.freeze(policy);
}

const DEFAULT_BRAND = validateBrandConfig({
  brandId: 'default',
  displayName: 'ReRoute Delivery Support',
  tone: 'polite',
  allowedLanguages: SUPPORTED_LANGUAGES,
  defaultFallbackLanguage: 'en',
  allowedActions: actions,
});

const BRANDS = new Map([
  ['default', DEFAULT_BRAND],
  ['express', validateBrandConfig({
    brandId: 'express', displayName: 'Express Courier', tone: 'concise',
    allowedLanguages: ['en', 'hinglish'], defaultFallbackLanguage: 'en',
    allowedActions: ['REATTEMPT', 'UPDATE_ADDRESS', 'HANDOFF'],
  })],
]);

export function resolveBrandConfig(brandId = 'default') {
  return BRANDS.get(brandId) ?? DEFAULT_BRAND;
}
