import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createTmsAdapter } from '../src/tms/adapter.js';
import { withMongo } from './support/mongo.js';
import { awb, event, lookup, pin, shipment, writes } from './support/tms.js';

it('paces actual mixed dispatches across clients, restart, retry and minute edges', () => withMongo(async (a, b) => {
  let time = 59000;
  const now = () => time;
  const keys = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
  const binding = { tenantId: '1'.repeat(24), credentialId: '2'.repeat(24), version: 1 };
  const traffic = [];
  const sleepers = [];
  const wait = ms => new Promise(resolve => sleepers.push({ ms, resolve }));
  const [operation, body, echo] = writes.find(([name]) => name === 'opt-out');
  const requests = {
    bulk: { operation: 'open', page: 1 }, lookup: { operation: 'lookup', awb },
    pin: { operation: 'pin', pincode: pin.pincode }, write: { operation, awb, body },
    readback: { operation: 'shipment', awb },
  };
  const responses = { bulk: { ...lookup, per_page: 50, data: [event] }, lookup, pin, write: echo, readback: shipment };
  let throttle = false;
  async function fetchImpl(url, options) {
    const type = options.method === 'POST' ? 'write' : url.includes('status=open') ? 'bulk'
      : url.includes('?awb=') ? 'lookup' : url.includes('pincodes') ? 'pin' : 'readback';
    traffic.push({ time, type });
    if (throttle) {
      throttle = false;
      return new Response('', { status: 429, headers: { 'Retry-After': '3' } });
    }
    return Response.json(responses[type]);
  }
  function client(connection) {
    const { vault } = createTmsAdapter(connection, keys, {
      fetchImpl, now, dbNow: now, wait, random: () => 0,
      authorizeWrite: async ({ permit }) => ({ persisted: true, idempotencyKey: permit, previousAttempts: 0 }),
    });
    const envelope = vault.seal(binding, 'synthetic');
    return type => vault.dispatch(binding, envelope, {
      input: requests[type], deadlineMs: time + 100000, permit: `intent-${time}`,
    });
  }
  const left = client(a);
  let right = client(b);
  const pending = async (send, type) => {
    const count = sleepers.length;
    const result = send(type);
    await vi.waitFor(() => expect(sleepers).toHaveLength(count + 1), { interval: 5 });
    return { result };
  };
  throttle = true;
  const retry = await pending(left, 'lookup');
  time += 1000;
  const peer = await pending(right, 'pin');
  expect(traffic).toHaveLength(1);
  expect(sleepers[0].ms).toBe(3000);
  time += 2000;
  sleepers.pop().resolve();
  expect((await peer.result).ok).toBe(true);
  sleepers.pop().resolve();
  expect((await retry.result).attempts).toBe(2);
  expect(traffic.slice(1).map(t => t.time)).toEqual([62000, 62000]);

  for (let round = 0; round < 3; round++) {
    time += 61000;
    const batch = Array.from({ length: 28 }, (_, i) => i < 14 ? 'bulk' : ['pin', 'lookup'][i % 2]);
    const results = await Promise.all(batch.map((type, i) => (i % 2 ? left : right)(type)));
    expect(results.every(r => r.ok)).toBe(true);
    time += 59999;
    right = client(b);
    const bulk = await pending(left, 'bulk');
    const foreground = await pending(right, 'write');
    time += 500;
    // Wake bulk first. It must yield to the later foreground ticket.
    sleepers.shift().resolve();
    await vi.waitFor(() => expect(sleepers).toHaveLength(2), { interval: 5 });
    sleepers.shift().resolve();
    expect((await foreground.result).ok).toBe(true);
    expect((await right('readback')).ok).toBe(true);
    time += 500;
    sleepers.shift().resolve();
    expect((await bulk.result).ok).toBe(true);
    expect(traffic.slice(-3).map(t => t.type)).toEqual(['write', 'readback', 'bulk']);
  }
  const windows = traffic.map(start => traffic.filter(t => t.time >= start.time && t.time < start.time + 60000));
  const total = Math.max(...windows.map(w => w.length));
  const bulk = Math.max(...windows.map(w => w.filter(t => t.type === 'bulk').length));
  const counts = Object.fromEntries(Object.keys(requests).map(type => [type, traffic.filter(t => t.type === type).length]));
  expect(Object.values(counts).every(n => n > 0)).toBe(true);
  expect({ total, bulk }).toEqual({ total: 28, bulk: 14 });
  console.info({ total, bulk, counts, retryMs: traffic[2].time - traffic[0].time });
}), 15000);
