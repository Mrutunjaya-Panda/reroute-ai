import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createTmsAdapter } from '../src/tms/adapter.js';
import { loadTmsConfig } from '../src/config/tms.js';
import { withMongo } from './support/mongo.js';
import { awb, event, lookup, pin, shipment, writes } from './support/tms.js';

const binding = { tenantId: '1'.repeat(24), credentialId: '2'.repeat(24), version: 1 };
const key = 'synthetic-test';
const keys = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
const read = { operation: 'shipment', awb };
const write = { operation: 'opt-out', awb, body: {} };
const permit = { id: 'intent' };
const page = { ...lookup, data: [event], per_page: 50 };
const reads = [
  [{ operation: 'open', page: 1 }, '/ndr?status=open&page=1&per_page=50', page],
  [{ operation: 'lookup', awb }, `/ndr?awb=${awb}`, lookup],
  [{ operation: 'pin', pincode: pin.pincode }, '/pincodes/123456', pin],
  [read, `/shipments/${awb}`, shipment],
];
const saved = { persisted: true, idempotencyKey: 'stable', previousAttempts: 0 };

function setup(connection, overrides = {}) {
  let time = 0;
  const now = () => time;
  const wait = async ms => { time += ms; };
  const fetchImpl = vi.fn();
  const { vault, bootstrap } = createTmsAdapter(connection, keys, {
    fetchImpl, now, dbNow: now, wait, random: () => 0, ...overrides,
  });
  const envelope = vault.seal(binding, key);
  const run = (input, options) => vault.dispatch(binding, envelope, { input, ...options });
  return { run, fetchImpl, bootstrap, now };
}

it('sends only exact fixed-host requests with bound credentials and persisted keys', () => withMongo(async a => {
  const authorizeWrite = vi.fn(async () => saved);
  const { run, fetchImpl } = setup(a, { authorizeWrite });
  for (const [input, path, response] of [...reads, ...writes.map(([operation, body, echo]) => [
    { operation, body, awb }, `/shipments/${awb}/${operation}`, echo,
  ])]) {
    fetchImpl.mockResolvedValueOnce(Response.json(response));
    expect((await run(input, { permit })).ok).toBe(true);
    const [url, wire] = fetchImpl.mock.lastCall;
    expect(url).toBe(`https://d2fx6o52qv8n2b.cloudfront.net/v1${path}`);
    expect(wire.redirect).toBe('manual');
    expect(wire.method).toBe(input.body ? 'POST' : 'GET');
    expect(wire.body && JSON.parse(wire.body)).toEqual(input.body);
    expect(wire.headers).toEqual({ Authorization: `Bearer ${key}`, Accept: 'application/json',
      ...(input.body && { 'Idempotency-Key': 'stable', 'Content-Type': 'application/json' }) });
  }
  expect(authorizeWrite).toHaveBeenCalledTimes(5);
}));

it('denies arbitrary URLs, malformed Bearer, missing, stale or exhausted permits', () => withMongo(async a => {
  const authorizeWrite = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ ...saved, previousAttempts: 5 });
  const { run, bootstrap, fetchImpl } = setup(a, { authorizeWrite });
  expect(await bootstrap('wrong\nvalue')).toBe(false);
  for (const args of [[read, { host: 'other' }], [{ operation: 'path' }], [write], [write, { permit }], [write, { permit }]]) {
    expect((await run(...args)).ok).toBe(false);
  }
  expect(fetchImpl).not.toHaveBeenCalled();
}));

it.each([302, 401, 404, 422, 200])('never follows or retries terminal response %i', status => withMongo(async a => {
  const { run, fetchImpl } = setup(a);
  fetchImpl.mockResolvedValueOnce(new Response('CANARY', { status, headers: { location: 'https://example.invalid' } }));
  const result = await run(read);
  expect(result).toMatchObject({ ok: false, status, attempts: 1 });
  expect(JSON.stringify(result)).not.toContain('CANARY');
  expect(fetchImpl).toHaveBeenCalledTimes(1);
}));

it('charges retries for every GET and pre-registration to one ledger', () => withMongo(async a => {
  const { run, fetchImpl, bootstrap, now } = setup(a);
  for (const [input, , json] of [...reads, [null, null, page]]) {
    fetchImpl.mockResolvedValueOnce(new Response('', { status: 500 })).mockResolvedValueOnce(Response.json(json));
    expect(input ? (await run(input)).ok : await bootstrap(key)).toBe(true);
  }
  expect(now()).toBe(5000);
  expect((await a.db.collection('tmsBudgets').find({}).toArray()).map(s => s.sends.length)).toEqual([10]);
}));

it('aborts body reads and recovers after network and timeout', () => withMongo(async a => {
  const { run, fetchImpl, now } = setup(a, { config: { ...loadTmsConfig(), timeoutMs: 20 } });
  fetchImpl.mockRejectedValueOnce(Error('CANARY')).mockImplementationOnce(async (_, { signal }) => ({
    status: 200, headers: new Headers(), json: () => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(Error('CANARY')));
    }),
  })).mockResolvedValueOnce(Response.json(shipment));
  expect(await run(read)).toMatchObject({ ok: true, attempts: 3 });
  expect(now()).toBe(3000);
}));

it('honors Retry-After and deadline including queue waits', () => withMongo(async a => {
  const { run, fetchImpl, now } = setup(a);
  fetchImpl.mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '4' } }))
    .mockResolvedValueOnce(Response.json(shipment));
  expect((await run(read)).ok).toBe(true);
  expect(now()).toBe(4000);
  expect((await run(read, { deadlineMs: 12499 })).ok).toBe(false);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
}));

it('caps retries and retains shared cooldown after final 429', () => withMongo(async (a, b) => {
  const { run, fetchImpl, now } = setup(a);
  fetchImpl.mockImplementation(async () => new Response('', { status: 429, headers: { 'Retry-After': '1' } }));
  expect(await run(read)).toMatchObject({ attempts: 5, retry: { action: 'stop' } });
  expect(now()).toBe(15000);
  const peer = setup(b, { now, dbNow: now });
  expect((await peer.run(read, { deadlineMs: 24000 })).ok).toBe(false);
  expect(peer.fetchImpl).not.toHaveBeenCalled();
}));

it('returns uncertain POST for durable reconciliation without local replay or raw errors', () => withMongo(async a => {
  const { run, fetchImpl } = setup(a, { authorizeWrite: async () => saved });
  fetchImpl.mockRejectedValue(Error('CANARY'));
  const result = await run(write, { permit });
  expect(result).toMatchObject({ kind: 'network', retry: { action: 'defer', reconcile: true } });
  expect(JSON.stringify(result)).not.toContain('CANARY');
  expect(fetchImpl).toHaveBeenCalledTimes(1);
}));
