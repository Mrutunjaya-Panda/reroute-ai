import { setTimeout as sleep } from 'node:timers/promises';
import { createVault } from '../security/vault.js';
import { loadTmsConfig } from '../config/tms.js';
import { decodeResponse, encodeRequest, syntheticReason, syntheticEvent } from './contracts.js';
import { canStartAttempt, decideRetry } from './retry.js';
import { createScheduler } from './scheduler.js';

const origin = 'https://d2fx6o52qv8n2b.cloudfront.net';
const denied = code => ({ ok: false, code });

async function exchange(fetchImpl, wire, headers, input, timeoutMs, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetchImpl(origin + wire.path, {
      method: wire.method, headers, redirect: 'manual', signal: controller.signal,
      body: wire.body && JSON.stringify(wire.body),
    });
    const { status } = response;
    const retryAfter = response.headers.get('retry-after');
    let json;
    try { json = await response.json(); } catch (error) {
      // Status (especially 429) remains authoritative even if its body fails.
      if (status === 200 && (controller.signal.aborted || !(error instanceof SyntaxError))) throw error;
    }
    if (wire.path === '/v1/sandbox/ndr' && status === 201) {
      const parsed = syntheticEvent.safeParse(json);
      return parsed.success && parsed.data.reason_code === wire.body.reason_code ?
        { ok: true, data: parsed.data } : denied('MALFORMED_SUCCESS');
    }
    const result = decodeResponse(input, status, json);
    return result.ok ? result : { ...result, status, kind: status === 200 ? 'schema' : 'http', retryAfter };
  } catch {
    return { ...denied('TRANSPORT_ERROR'), kind: controller.signal.aborted ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

// Bind once at composition. authorizeWrite must fence the persisted intent against
// the supplied credential fingerprint and exact request, returning its stored key.
export function createTmsAdapter(connection, keys, {
  authorizeWrite, fetchImpl = globalThis.fetch, now = Date.now, dbNow, wait = sleep,
  random = Math.random, config = loadTmsConfig(),
} = {}) {
  const schedule = createScheduler(connection, { dbNow, now, wait, config });
  const vault = createVault(keys, dispatch);

  async function dispatch(key, options) {
    let sent = false;
    let post = false;
    try {
      if (typeof key !== 'string' || !/^[A-Za-z0-9._~+/-]+=*$/.test(key)) return denied('INVALID_CREDENTIAL');
      const { input: raw, deadlineMs = now() + config.callerBudgetMs, signal, permit, background, ...extra } = options;
      if (Object.keys(extra).length) return denied('INVALID_REQUEST');
      const input = structuredClone(raw);
      const wire = encodeRequest(input);
      if (!wire.ok) return wire;
      post = wire.method === 'POST';
      if (post && (!permit || !authorizeWrite)) return denied('WRITE_DENIED');
      const headers = { Authorization: `Bearer ${key}`, Accept: 'application/json' };
      const policy = { deadlineMs, now, random, config, method: wire.method };
      const token = vault.budgetToken(key);
      let attempts = 0;
      const guard = post ? async () => {
        const saved = await authorizeWrite({ permit, input: structuredClone(input), fingerprint: vault.fingerprint(key) });
        if (saved?.persisted !== true || typeof saved.idempotencyKey !== 'string' || !/^[!-~]{1,256}$/.test(saved.idempotencyKey)) return false;
        attempts = saved.previousAttempts;
        headers['Idempotency-Key'] = saved.idempotencyKey;
        headers['Content-Type'] = 'application/json';
        return canStartAttempt({ ...policy, attempts });
      } : undefined;
      while (canStartAttempt({ ...policy, attempts })) {
        const result = await schedule({
          token, bulk: background === true || input.operation === 'open', latestMs: deadlineMs - config.timeoutMs - config.cleanupMs,
          signal, guard,
        }, async cooldown => {
          sent = true;
          attempts++;
          const response = await exchange(fetchImpl, wire, headers, input, config.timeoutMs, signal);
          if (response.ok) return { ...response, attempts };
          const retry = decideRetry({ ...policy, failure: response, attempts });
          if (response.status === 429) cooldown(retry.delayMs);
          const { retryAfter, ...safe } = response;
          return { ...safe, attempts, retry };
        });
        if (result.ok || post || result.retry.action !== 'retry') return result;
        while (now() < result.retry.notBeforeMs) {
          await wait(Math.min(60000, result.retry.notBeforeMs - now()), undefined, { signal });
        }
      }
      return denied('DEADLINE');
    } catch {
      return { ...denied('DISPATCH_UNAVAILABLE'), reconcile: post && sent };
    }
  }

  async function createSynthetic(key, reasonCode) {
    if (!key || key !== config.demoApiKey || !syntheticReason.safeParse(reasonCode).success) return denied('WRITE_DENIED');
    const wire = { method: 'POST', path: '/v1/sandbox/ndr', body: {
      reason_code: reasonCode, language: 'en', customer_name: 'Demo Customer',
    } };
    return schedule({ token: vault.budgetToken(key), bulk: true,
      latestMs: now() + config.callerBudgetMs - config.timeoutMs - config.cleanupMs }, async cooldown => {
      const result = await exchange(fetchImpl, wire, { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        {}, config.timeoutMs);
      if (result.status === 429) cooldown(decideRetry({ method: 'POST', failure: result, attempts: 1,
        now, random, config, deadlineMs: now() + config.callerBudgetMs }).delayMs);
      return result;
    });
  }
  // Bootstrap proves access only, never tenant association for rotation.
  return Object.freeze({ vault, createSynthetic, bootstrap: (key, deadlineMs) => dispatch(key, {
    input: { operation: 'open', page: 1 }, deadlineMs,
  }).then(result => result.ok) });
}
