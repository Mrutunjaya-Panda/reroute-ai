function invalid() {
  throw new Error('Invalid Gemini configuration');
}

function bounded(value, min, max, fallback) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) invalid();
  const n = Number(value);
  if (n < min || n > max) invalid();
  return n;
}

const MODEL_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

export function loadGeminiConfig(env = {}) {
  const rawKey = env.GEMINI_API_KEY;
  if (rawKey !== undefined && typeof rawKey !== 'string') invalid();
  const enabled = typeof rawKey === 'string' && rawKey.length > 0;

  const rawModel = env.GEMINI_MODEL;
  if (rawModel !== undefined && typeof rawModel !== 'string') invalid();
  const model = typeof rawModel === 'string' && rawModel.length > 0 ? rawModel : null;

  if (model !== null && !MODEL_PATTERN.test(model)) invalid();
  if (enabled) {
    if (!/^[!-~]+$/.test(rawKey)) invalid();
    if (model === null) invalid();
  }

  const config = {
    enabled,
    model,
    timeoutMs: bounded(env.GEMINI_TIMEOUT_MS, 250, 10000, 4000),
    maxAttempts: bounded(env.GEMINI_MAX_ATTEMPTS, 1, 3, 2),
    circuitCooldownMs: bounded(env.GEMINI_CIRCUIT_COOLDOWN_MS, 1000, 300000, 60000),
  };

  if (enabled) {
    Object.defineProperty(config, 'apiKey', { value: rawKey });
  }

  return Object.freeze(config);
}
