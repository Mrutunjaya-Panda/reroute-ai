import { randomBytes } from 'node:crypto';
import { createDispatch } from '../../src/actions/dispatch.js';
import { createActions } from '../../src/db/actions.js';
import { createJobs } from '../../src/db/jobs.js';
import { createRegistration } from '../../src/security/registration.js';
import { createScopeBoundary } from '../../src/security/scope.js';
import { createTmsAdapter } from '../../src/tms/adapter.js';
import { withMongo } from './mongo.js';
import { awb, pin, shipment } from './tms.js';

export const intents = [
  { operation: 'reattempt', confirmed: true, date: '2026-12-24', slot: 'morning' },
  { operation: 'address', confirmed: true, house: '42', line: 'Test Lane', city: 'City', landmark: 'Park', pincode: pin.pincode },
  { operation: 'payment-mode', confirmed: true, mode: 'prepaid' },
  { operation: 'rto', confirmed: true, reasonCode: 'CUSTOMER_REFUSED' },
  { operation: 'opt-out', trigger: 'STOP' },
];
export const request = (intent = intents[0]) => ({ awb, intent, confirmationId: 'one', version: 1 });

export function scenario(run) {
  return withMongo(async (reader, writer) => {
    let time = Date.parse('2026-12-24T18:29:59Z');
    const now = () => time;
    const keys = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
    const remote = { now, advance(ms = 61000) { time += ms; }, posts: [], effects: 0, calls: 0,
      shipment: structuredClone(shipment), pin, eligible: () => true };
    const originals = new Map();
    async function fetchImpl(url, { method, body, headers }) {
      remote.calls++;
      if (method === 'GET') {
        if (url.includes('/pincodes/')) return Response.json(remote.pin);
        return await remote.get?.() ?? Response.json(remote.shipment);
      }
      const key = headers['Idempotency-Key'];
      const persisted = await reader.db.collection('actions').findOne({ idempotencyKey: key });
      remote.posts.push({ key, body, status: persisted?.status, attempts: persisted?.attempts });
      if (remote.replay && originals.has(key)) return Response.json(originals.get(key));
      const operation = url.split('/').at(-1);
      const rejected = await remote.reject?.();
      if (rejected) return rejected;
      const data = JSON.parse(body);
      const state = remote.shipment;
      const [event, changes] = {
        reattempt: ['REATTEMPT_SCHEDULED', { status: 'REATTEMPT_SCHEDULED', next_attempt: { date: data.date, slot: data.slot } }],
        address: ['ADDRESS_UPDATED', { address: data }],
        'payment-mode': ['PAYMENT_LINK_SENT', { payment_mode: 'PREPAID_PENDING' }],
        rto: ['RTO_CONFIRMED', { status: 'RTO_CONFIRMED' }],
        'opt-out': ['CUSTOMER_OPTED_OUT', { opted_out: true }],
      }[operation];
      Object.assign(state, changes);
      state.timeline.push({ event, at: new Date(time + ++remote.effects).toISOString(), detail: 'synthetic' });
      const echo = { ...state, payment_link: operation === 'payment-mode' ? 'https://example.invalid/link' : null };
      originals.set(key, structuredClone(echo));
      return await remote.respond?.() ?? Response.json(echo);
    }
    let tenantId;
    async function graph(connection) {
      const boundary = createScopeBoundary({ demoTenantId: 'demo', resolveWorker: claim => claim });
      const { tenantFor } = boundary;
      const jobs = createJobs({ connection, tenantFor, now });
      await jobs.ensureIndexes();
      const actions = await createActions({ connection, tenantFor, jobs, keys, now });
      const observed = { ...actions, async transition(...args) {
        if (args[2] === 'Verified') await remote.afterRead?.(connection);
        return actions.transition(...args);
      } };
      const service = createDispatch({ connection, tenantFor, actions: observed, now, eligible: args => remote.eligible(args) });
      const adapter = createTmsAdapter(connection, keys, { fetchImpl, now, dbNow: now, wait: async ms => remote.advance(ms),
        async authorizeWrite(args) {
          const saved = await service.authorizeWrite(args);
          if (saved) await remote.beforeSend?.(connection);
          return saved;
        } });
      const registration = await createRegistration(connection, { adapter, tenantFor });
      tenantId ??= (await registration.evaluator('synthetic-only', awb)).tenantId;
      const grant = (resource, action) => boundary.workerScope({ tenantId, resource, action });
      const scopes = { actionScope: await grant('actions', 'write'), credentialScope: await grant('credentials', 'use'),
        jobScope: await grant('jobs', 'write') };
      return { ...service.bind({ registration, ...scopes }), ...scopes, actions, jobs, connection, now };
    }
    const first = await graph(writer);
    remote.calls = 0;
    return run({ first, reader, remote, restart: () => graph(reader),
      history: () => reader.db.collection('action_timeline').find().sort({ sequence: 1 }).toArray(),
      queue: () => reader.db.collection('jobs').findOne() });
  });
}
