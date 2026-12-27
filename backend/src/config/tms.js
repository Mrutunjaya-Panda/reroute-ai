function invalid() {
  throw new Error('Invalid TMS configuration');
}

function flag(value) {
  if (value === 'true') return true;
  if (value === undefined || value === '' || value === 'false') return false;
  invalid();
}

function bounded(value, min, max, fallback = max) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) invalid();
  const n = Number(value);
  if (n < min || n > max) invalid();
  return n;
}

export function parseTmsKey(value) {
  if (typeof value !== 'string' || value.length !== 44) invalid();
  const bytes = Buffer.from(value, 'base64');
  // Reject obvious placeholders; randomness must come from provisioning.
  if (bytes.length !== 32 || bytes.toString('base64') !== value || new Set(bytes).size < 20) invalid();
  return bytes;
}

function key(value) {
  return parseTmsKey(value);
}

export function loadTmsConfig(env = {}) {
  const enabled = flag(env.TMS_ENABLED);
  const demoEnabled = flag(env.TMS_DEMO_ENABLED);
  if (demoEnabled && !enabled) invalid();
  if (env.TMS_HOST || env.TMS_BASE_URL || env.TMS_URL) invalid();

  const config = {
    enabled, demoEnabled,
    batchSize: bounded(env.TMS_BATCH_SIZE, 1, 50, 10),
    leaseMs: bounded(env.TMS_LEASE_MS, 30000, 300000, 60000),
    callerBudgetMs: bounded(env.TMS_CALLER_BUDGET_MS, 1, 25000),
    timeoutMs: bounded(env.TMS_TIMEOUT_MS, 1, 8000),
    maxAttempts: bounded(env.TMS_MAX_ATTEMPTS, 1, 5),
    backoffBaseMs: bounded(env.TMS_BACKOFF_BASE_MS, 1000, 30000, 1000),
    backoffCapMs: bounded(env.TMS_BACKOFF_CAP_MS, 1000, 30000),
    totalPerMinute: bounded(env.TMS_TOTAL_PER_MINUTE, 2, 28),
    bulkPerMinute: bounded(env.TMS_BULK_PER_MINUTE, 1, 14),
    windowMs: 60000,
    cleanupMs: 500,
  };
  if (config.timeoutMs + config.cleanupMs > config.callerBudgetMs ||
      config.backoffBaseMs > config.backoffCapMs || config.bulkPerMinute >= config.totalPerMinute) invalid();

  if (enabled) {
    const encryptionKey = key(env.TMS_ENCRYPTION_KEY);
    const fingerprintKey = key(env.TMS_FINGERPRINT_KEY);
    if (encryptionKey.equals(fingerprintKey)) invalid();
    Object.defineProperties(config, {
      encryptionKey: { value: encryptionKey },
      fingerprintKey: { value: fingerprintKey },
    });
    if (demoEnabled) {
      const token = env.DEMO_TMS_API_KEY;
      if (typeof token !== 'string' || !/^[!-~]+$/.test(token) ||
          token === env.TMS_ENCRYPTION_KEY || token === env.TMS_FINGERPRINT_KEY) invalid();
      Object.defineProperty(config, 'demoApiKey', { value: token });
    }
  }
  return Object.freeze(config);
}
