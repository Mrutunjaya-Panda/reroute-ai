function invalid() {
  throw new Error('Invalid conversation configuration');
}

function bounded(value, min, max, fallback) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) invalid();
  const n = Number(value);
  if (n < min || n > max) invalid();
  return n;
}

export function loadConversationConfig(env = {}) {
  const config = {
    reminderDelayMs: bounded(env.REMINDER_DELAY_MS, 1, 86400000, 600000),
    handoffDelayMs: bounded(env.HANDOFF_DELAY_MS, 1, 86400000, 600000),
  };

  return Object.freeze(config);
}
