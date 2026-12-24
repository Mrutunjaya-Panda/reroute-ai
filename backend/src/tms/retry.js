import { loadTmsConfig } from '../config/tms.js';

const defaults = loadTmsConfig();

function serverDelay(header, now, status) {
  const value = typeof header === 'string' ? header.trim() : '';
  if (/^\d+$/.test(value)) {
    const ms = Number(value) * 1000;
    return Number.isSafeInteger(now + ms) ? ms : Infinity;
  }
  // Avoid Date.parse interpreting malformed numeric delays as calendar dates.
  if (/^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(value)) {
    const date = new Date(value);
    if (date.toUTCString() === value) return Math.max(0, date.getTime() - now);
  }
  return status === 429 ? defaults.windowMs : 0;
}

// attempts counts already dispatched calls. Check again after any limiter/queue wait.
export function canStartAttempt({ attempts, deadlineMs, now, config = defaults, notBeforeMs = 0 }) {
  const time = now();
  return Number.isSafeInteger(attempts) && attempts >= 0 &&
    attempts < Math.min(config.maxAttempts, defaults.maxAttempts) &&
    Number.isSafeInteger(time) && time >= notBeforeMs && Number.isSafeInteger(deadlineMs) &&
    deadlineMs - time >= config.timeoutMs + config.cleanupMs;
}

// Decide once on failure; persist notBeforeMs rather than re-rolling jitter on resume.
// POST retries always belong to the durable action owner, never a transport loop.
export function decideRetry({ method, failure, attempts, deadlineMs, now, random, config = defaults }) {
  const { kind, status, retryAfter } = failure;
  const throttled = kind === 'http' && status === 429;
  const transient = throttled || kind === 'network' || kind === 'timeout' ||
    (kind === 'http' && Number.isInteger(status) && status >= 500 && status <= 599);
  const reconcile = method === 'POST' && !throttled && (transient || kind === 'schema');
  if (!transient || !['GET', 'POST'].includes(method) || !Number.isSafeInteger(attempts) || attempts < 1) {
    return { action: 'stop', reconcile };
  }

  const time = now();
  const cap = Math.min(config.backoffCapMs, defaults.backoffCapMs);
  const base = config.backoffBaseMs * 2 ** (attempts - 1);
  const jitter = Math.min(1, Math.max(0, random()));
  const backoff = Math.min(cap, Math.ceil(base * (1 + jitter)));
  const delayMs = Math.max(backoff, serverDelay(retryAfter, time, status));
  const notBeforeMs = time + delayMs;
  const fits = canStartAttempt({ attempts, deadlineMs, config, now: () => notBeforeMs });
  const action = attempts >= Math.min(config.maxAttempts, defaults.maxAttempts) ? 'stop'
    : method === 'POST' || !fits ? 'defer' : 'retry';
  return { action, reconcile, delayMs, notBeforeMs };
}
