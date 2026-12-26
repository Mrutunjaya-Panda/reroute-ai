import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { foundationFixturesSchema } from './fixtures/fixture-schemas.js';

const root = new URL('../../', import.meta.url);

function git(...args) {
  const result = spawnSync('git', args, { cwd: fileURLToPath(root), encoding: 'utf8' });
  const allowed = args[0] === 'check-ignore' ? [0, 1] : [0];
  if (result.error || !allowed.includes(result.status)) {
    throw new Error(`Repository hygiene requires Git and repository metadata: git ${args[0]} failed`);
  }
  return result;
}

test.each([
  '.env', '.env.local', '.env.production', 'pilot-data/sample.jsonl', 'data/raw/sample.jsonl',
  'eval-outputs/report.json', 'local-keys/test.txt', 'sandbox-keys/test.txt', 'secrets/test.txt',
  'logs/app.log', 'coverage/report.txt', 'tmp/scratch.tmp', 'frontend/dist/index.html',
  'node_modules/pkg/index.js', '.local-verification/sample.txt',
])('Git ignores %s', path => {
  expect(git('check-ignore', '-q', '--', path).status).toBe(0);
});

test('Git permits the public environment example even without the index', () => {
  expect(git('check-ignore', '-q', '--', '.env.example').status).toBe(1);
  expect(git('check-ignore', '--no-index', '-q', '--', '.env.example').status).toBe(1);
});

test('tracked paths exclude private data, credentials and generated files', () => {
  const tracked = git('ls-files', '-z').stdout.split('\0').filter(Boolean);
  expect(tracked).toContain('.env.example');
  const forbidden = [
    /(^|\/)\.env(\.|$)/i,
    /(^|\/)(pilot-data|data\/raw|eval-outputs|local-eval|local-evaluation|\.local-verification)\//i,
    /(^|\/)(secrets|sandbox-keys|local-keys|keys|logs|coverage|dist|node_modules)\//i,
    /\.(pem|key|p12|pfx|jks|keystore|log)$/i,
  ];
  const violations = tracked.filter(path => path !== '.env.example' && forbidden.some(rule => rule.test(path)));
  expect(violations, 'Forbidden tracked paths').toEqual([]);
});

test('.env.example contains only validated defaults/placeholders and blank secrets', () => {
  const text = readFileSync(new URL('.env.example', root), 'utf8');
  expect(/AIza|sk-|ghp_|-----BEGIN|\.mongodb\.net/i.test(text), 'Sensitive marker in example').toBe(false);
  const expected = {
    NODE_ENV: 'development', PORT: '5000', HOST: '0.0.0.0',
    MONGODB_URI: 'mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/DATABASE',
    MONGODB_MAX_POOL_SIZE: '10', MONGODB_MIN_POOL_SIZE: '0',
    MONGODB_SERVER_SELECTION_TIMEOUT_MS: '5000', MONGODB_CONNECT_TIMEOUT_MS: '5000',
    LOG_LEVEL: 'info', TRUST_PROXY_HOPS: '1',
    TMS_ENABLED: '', TMS_DEMO_ENABLED: '', TMS_ENCRYPTION_KEY: '',
    TMS_FINGERPRINT_KEY: '', DEMO_TMS_API_KEY: '', TMS_BATCH_SIZE: '',
    TMS_LEASE_MS: '', TMS_CALLER_BUDGET_MS: '', TMS_TIMEOUT_MS: '',
    TMS_MAX_ATTEMPTS: '', TMS_BACKOFF_BASE_MS: '', TMS_BACKOFF_CAP_MS: '',
    TMS_TOTAL_PER_MINUTE: '', TMS_BULK_PER_MINUTE: '',
    EVAL_ROUTES_ENABLED: '', EVAL_TURN_BUDGET_MS: '',
    GEMINI_API_KEY: '', GEMINI_MODEL: 'gemini-3.5-flash-lite',
    GEMINI_TIMEOUT_MS: '', GEMINI_MAX_ATTEMPTS: '', GEMINI_CIRCUIT_COOLDOWN_MS: '',
    REMINDER_DELAY_MS: '', HANDOFF_DELAY_MS: '',
    BROWSER_AUTH_ENABLED: '', BROWSER_SESSION_SECRET: '',
    DEMO_OPERATOR_USER: '', DEMO_OPERATOR_PASS_HASH: '',
    PRIVATE_OPERATOR_USER: '', PRIVATE_OPERATOR_PASS_HASH: '',
    PRIVATE_TENANT_ACL: '', DEMO_POOL_SIZE: '', CHAT_RATE_LIMIT: '',
    DEMO_ASSIGNMENT_TTL_MS: '', COST_MODEL: '', COST_AS_OF: '',
    COST_INPUT_USD_PER_MILLION: '', COST_OUTPUT_USD_PER_MILLION: '',
    COST_INR_PER_USD: '', OWNER_SMOKE_ENABLED: '', OWNER_SMOKE_START: '',
    OWNER_SMOKE_END: '', OWNER_SMOKE_AWB: '', OWNER_SMOKE_DATE: '', OWNER_SMOKE_SLOT: '',
  };
  const seen = new Set();
  for (const line of text.split(/\r?\n/).map(line => line.trim())) {
    if (!line || line.startsWith('#')) continue;
    const match = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line);
    if (!match) throw new Error('Malformed environment example assignment');
    const [, key, value] = match;
    expect(Object.hasOwn(expected, key), 'Unexpected environment variable').toBe(true);
    expect(seen.has(key), `Duplicate ${key}`).toBe(false);
    expect(value === expected[key], `Unexpected value for ${key}`).toBe(true);
    seen.add(key);
  }
  expect(seen).toEqual(new Set(Object.keys(expected)));
});

const forbiddenKeys = new Set([
  'phone', 'name', 'address', 'customer', 'email', 'password', 'secret', 'token',
  'api_key', 'apiKey', 'authorization', 'courier_remark',
]);

function audit(value) {
  if (typeof value === 'string') {
    const sensitive = /mongodb(?:\+srv)?:\/\/|-----BEGIN|Bearer\s|@|(?:\d[ -]?){10}|AIza|ghp_|sk-[a-z0-9]{12}/i;
    expect(sensitive.test(value), 'Sensitive marker in fixture').toBe(false);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      expect(forbiddenKeys.has(key), 'Forbidden fixture key').toBe(false);
      audit(child);
    }
  }
}

test('public conversations contain no sensitive fields or markers', () => {
  audit(JSON.parse(readFileSync(new URL('./fixtures/public-conversations.json', import.meta.url), 'utf8')));
});

test('published fixtures contain only synthetic identifiers and safe fields', () => {
  const file = new URL('./fixtures/foundation-fixtures.json', import.meta.url);
  const fixtures = JSON.parse(readFileSync(file, 'utf8'));
  audit(fixtures);
  expect(foundationFixturesSchema.safeParse(fixtures).success).toBe(true);
  const shell = fixtures.syntheticEventShell;
  for (const key of ['fixture_id', 'phone_placeholder', 'awb_placeholder']) {
    expect(shell[key].startsWith('SYNTH-'), key).toBe(true);
  }
  for (const key of ['customer_label', 'address_line', 'city']) {
    expect(shell[key].startsWith('Synthetic '), key).toBe(true);
  }
});
