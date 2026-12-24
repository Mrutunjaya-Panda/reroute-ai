import { randomBytes } from 'node:crypto';
import { expect, test } from 'vitest';
import { loadTmsConfig } from '../src/config/tms.js';

const enabled = {
  TMS_ENABLED: 'true',
  TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64'),
};

test('disabled and blank settings preserve safe defaults', () => {
  expect(loadTmsConfig({ TMS_ENABLED: '', TMS_TIMEOUT_MS: '' })).toEqual(loadTmsConfig());
  expect(loadTmsConfig()).toMatchObject({ enabled: false, demoEnabled: false, batchSize: 10,
    leaseMs: 60000, timeoutMs: 8000, callerBudgetMs: 25000, maxAttempts: 5,
    backoffBaseMs: 1000, backoffCapMs: 30000, totalPerMinute: 28, bulkPerMinute: 14, windowMs: 60000 });
});

test('non-demo ignores demo credentials; secrets omitted from serialization', () => {
  const env = { ...enabled, DEMO_TMS_API_KEY: 'synthetic-only' };
  expect(loadTmsConfig(env).demoApiKey).toBeUndefined();
  const config = loadTmsConfig({ ...env, TMS_DEMO_ENABLED: 'true' });
  expect(config.demoApiKey).toBe(env.DEMO_TMS_API_KEY);
  expect(config.encryptionKey.length).toBe(32);
  expect(config.fingerprintKey.length).toBe(32);
  expect(JSON.stringify(config)).not.toMatch(/synthetic|Key|Buffer/);
});

test('missing, malformed, repeated or shared keys and invalid demo settings fail without echo', () => {
  for (const override of [
    { TMS_ENCRYPTION_KEY: undefined }, { TMS_FINGERPRINT_KEY: '' },
    { TMS_ENCRYPTION_KEY: enabled.TMS_FINGERPRINT_KEY }, { TMS_ENCRYPTION_KEY: 'synthetic-bad' },
    { TMS_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64') },
    { TMS_DEMO_ENABLED: 'true' }, { TMS_DEMO_ENABLED: 'true', DEMO_TMS_API_KEY: 'bad\nvalue' },
    { TMS_ENABLED: 'false', TMS_DEMO_ENABLED: 'true' },
  ]) expect(() => loadTmsConfig({ ...enabled, ...override })).toThrow(/^Invalid TMS configuration$/);
});

test('unsafe host, bounds and inconsistent overrides rejected', () => {
  for (const env of [
    { TMS_HOST: 'invalid' }, { TMS_BASE_URL: 'invalid' }, { TMS_ENABLED: 'yes' },
    { TMS_BATCH_SIZE: '51' }, { TMS_LEASE_MS: '29999' }, { TMS_LEASE_MS: '300001' },
    { TMS_CALLER_BUDGET_MS: '25001' }, { TMS_CALLER_BUDGET_MS: '8499' },
    { TMS_TIMEOUT_MS: '8001' }, { TMS_MAX_ATTEMPTS: '6' }, { TMS_MAX_ATTEMPTS: '1.5' },
    { TMS_BACKOFF_BASE_MS: '999' }, { TMS_BACKOFF_CAP_MS: '30001' },
    { TMS_BACKOFF_BASE_MS: '2000', TMS_BACKOFF_CAP_MS: '1000' },
    { TMS_TOTAL_PER_MINUTE: '29' }, { TMS_TOTAL_PER_MINUTE: '14' },
    { TMS_BULK_PER_MINUTE: '15' }, { TMS_BATCH_SIZE: '0' },
  ]) expect(() => loadTmsConfig(env)).toThrow('Invalid TMS configuration');
});

test('accepts narrower limits', () => {
  expect(loadTmsConfig({ TMS_TIMEOUT_MS: '2000', TMS_MAX_ATTEMPTS: '2' }))
    .toMatchObject({ timeoutMs: 2000, maxAttempts: 2 });
});
