import { expect, test } from 'vitest';
import { canStartAttempt, decideRetry } from '../src/tms/retry.js';
import { loadTmsConfig } from '../src/config/tms.js';

const start = Date.UTC(2026, 11, 24);
const input = { method: 'GET', attempts: 1, deadlineMs: start + 25000, now: () => start,
  random: () => 0, failure: { kind: 'network' } };
const decide = (options) => decideRetry({ ...input, ...options });
const http = (status, retryAfter) => ({ kind: 'http', status, retryAfter });

test('queue consumes the original deadline, reserving a full call and cleanup', () => {
  let time = start;
  const args = { ...input, attempts: 0, now: () => time, notBeforeMs: start + 16500 };
  expect(canStartAttempt(args)).toBe(false);
  time += 16500;
  expect(canStartAttempt(args)).toBe(true);
  time++;
  expect(canStartAttempt(args)).toBe(false);
  expect(decide({ deadlineMs: start + 9500 }).action).toBe('retry');
  expect(decide({ deadlineMs: start + 9499 }).action).toBe('defer');
});

test('exponential backoff plus jitter never exceeds local cap', () => {
  expect([1, 2, 3, 4].map(attempts => decide({ attempts }).delayMs)).toEqual([1000, 2000, 4000, 8000]);
  expect(decide({ attempts: 3, random: () => 0.5 }).delayMs).toBe(6000);
  const config = loadTmsConfig({ TMS_BACKOFF_BASE_MS: '3000' });
  expect(decide({ attempts: 4, config, random: () => 0.9 }).delayMs).toBe(30000);
});

test('persisted count never permits a sixth dispatch or invalid reset', () => {
  for (const attempts of [5, 6, -1, NaN, 1.5, undefined]) {
    expect(canStartAttempt({ ...input, attempts })).toBe(false);
    expect(decide({ attempts }).action).toBe('stop');
  }
  expect(decide({ config: loadTmsConfig({ TMS_MAX_ATTEMPTS: '1' }) }).action).toBe('stop');
});

test('server delays outlive both local cap and caller deadline', () => {
  for (const value of ['90', new Date(start + 90000).toUTCString()]) {
    expect(decide({ failure: http(503, value) })).toMatchObject({
      action: 'defer', delayMs: 90000, notBeforeMs: start + 90000 });
  }
  expect(decide({ failure: http(429, '3') })).toMatchObject({ action: 'retry', delayMs: 3000 });
  expect(decide({ failure: http(429, '0') }).delayMs).toBe(1000);
  expect(decide({ failure: http(429, '9'.repeat(50)) }).action).toBe('defer');
});

test('missing or malformed throttle delay waits a full rolling window', () => {
  for (const value of [undefined, '', '-1', '1.5', 'invalid']) {
    expect(decide({ failure: http(429, value) })).toMatchObject({ action: 'defer', delayMs: 60000 });
  }
});

test('permanent and unknown failures never retry', () => {
  for (const failure of [{ kind: 'schema' }, { kind: 'auth' }, { kind: 'unknown' },
    ...[400, 401, 403, 404, 408, 422, 600].map(status => http(status))]) {
    expect(decide({ failure }).action).toBe('stop');
    expect(decide({ method: 'POST', failure }).action).toBe('stop');
  }
});

test('transient GET may retry; ambiguous writes require reconciliation even at exhaustion', () => {
  for (const failure of [{ kind: 'network' }, { kind: 'timeout' }, http(500), http(599)]) {
    expect(decide({ failure }).action).toBe('retry');
    expect(decide({ method: 'POST', failure })).toMatchObject({ action: 'defer', reconcile: true });
    expect(decide({ method: 'POST', failure, attempts: 5 })).toMatchObject({ action: 'stop', reconcile: true });
  }
  expect(decide({ method: 'POST', failure: http(429, '2') })).toMatchObject({ action: 'defer', reconcile: false });
  expect(decide({ method: 'POST', failure: { kind: 'schema' } })).toEqual({ action: 'stop', reconcile: true });
});
