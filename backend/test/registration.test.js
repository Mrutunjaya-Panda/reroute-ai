import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { createRegistration } from '../src/security/registration.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { createTmsAdapter } from '../src/tms/adapter.js';
import { withMongo } from './support/mongo.js';
import { awb, shipment } from './support/tms.js';

const demo = 'synthetic-demo';
const key = 'synthetic-private';
const path = `GET /v1/shipments/${awb}`;
const list = 'GET /v1/ndr?status=open&page=1&per_page=50';
const owner = Symbol();
const scenario = run => withMongo(async connection => {
  const calls = [];
  const replies = [];
  const boundary = createScopeBoundary({ demoTenantId: 'demo', resolveWorker: claim => claim });
  const grant = ({ tenantId }, action) => boundary.workerScope({ tenantId, resource: 'credentials', action });
  const adapter = createTmsAdapter(connection, { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) }, {
    fetchImpl: async (url, options) => {
      calls.push(`${options.method} ${url.split('.net')[1]}`);
      return replies.shift() ?? Response.json(shipment);
    },
  });
  const api = await createRegistration(connection, { adapter, tenantFor: boundary.tenantFor,
    DEMO_TMS_API_KEY: demo, authorizeRotation: principal => principal === owner });
  await run({ api, grant, replies, calls, db: connection.db });
});

it('rejects failed, missing, mismatched and malformed proofs before binding', () => scenario(async ({ api, calls, replies, db }) => {
  for (const response of [new Response(null, { status: 401 }), new Response(null, { status: 404 }),
    Response.json({ ...shipment, awb: 'other' }), Response.json({ awb })]) {
    replies.push(response);
    await expect(api.evaluator(key, awb)).rejects.toThrow();
  }
  await expect(api.demo()).rejects.toThrow();
  await expect(api.evaluator(demo, awb)).rejects.toThrow();
  expect(calls).toEqual([path, path, path, path, list]);
  for (const name of ['tenants', 'tms_credentials']) expect(await db.collection(name).countDocuments()).toBe(0);
}));

it('reuses the configured demo after a verified list only', () => scenario(async ({ api, replies, calls }) => {
  for (let n = 0; n < 2; n++) replies.push(Response.json({ data: [], page: 1, per_page: 50, total: 0, next_page: null }));
  const first = await api.demo();
  expect(first.isDemo).toBe(true);
  expect(await api.demo()).toEqual(first);
  await expect(api.evaluator(demo, awb)).rejects.toThrow();
  expect(calls).toEqual([list, list]);
}));

it('converges with shared quota and requires both owner and shipment proof to rotate', () => scenario(async ({ api, calls, grant, db, replies }) => {
  const [first, second] = await Promise.all([api.evaluator(key, awb), api.evaluator(key, awb)]);
  expect(first).toEqual(second);
  expect((await api.dispatch(await grant(first, 'use'), first, { input: { operation: 'shipment', awb } })).ok).toBe(true);
  expect((await db.collection('tmsBudgets').find().toArray()).map(row => row.sends.length)).toEqual([3]);
  const scope = await grant(first, 'rotate');
  const next = { key: 'synthetic-next', awb };
  await expect(api.rotate(scope, first, next)).rejects.toThrow();
  replies.push(Response.json({}));
  await expect(api.rotate(scope, first, { ...next, owner })).rejects.toThrow();
  expect(await api.rotate(scope, first, { ...next, owner })).toEqual({ ...first, version: 2 });
  expect(await db.collection('tenants').countDocuments()).toBe(1);
  expect(await db.collection('tms_credentials').countDocuments()).toBe(2);
  expect(calls).toEqual(Array(5).fill(path));
}));
