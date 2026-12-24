import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { loadConfig } from '../src/config/index.js';
import { createRuntime } from '../src/runtime.js';
import { withMongo } from './support/mongo.js';
import { awb, shipment, writes } from './support/tms.js';
import { request, intents } from './support/upstream.js';

const env = { MONGODB_URI: 'mongodb://localhost/test', TMS_ENABLED: 'true', TMS_DEMO_ENABLED: 'true',
  TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'), TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64'),
  DEMO_TMS_API_KEY: 'demo-synthetic' };
const page = { data: [], page: 1, per_page: 50, total: 0, next_page: null };

it('validates before boot and stays inert by default', async () => {
  const fetchImpl = vi.fn();
  expect(() => loadConfig({ ...env, TMS_ENABLED: 'yes' })).toThrow();
  expect(await createRuntime({ config: loadConfig({ MONGODB_URI: env.MONGODB_URI }).tms, fetchImpl })).toBeNull();
  expect(fetchImpl).not.toHaveBeenCalled();
});

it('shares transport across authenticated roles and resumes one overdue sync across clients', () => withMongo(async (a, b) => {
  const config = loadConfig(env).tms;
  const calls = [];
  let principal;
  let opted = false;
  const options = { config, authenticate: () => principal, intervalMs: 60000,
    fetchImpl: async (url, { method, headers }) => {
      calls.push({ method, url, auth: headers.Authorization });
      if (method === 'POST') { opted = true; return Response.json(writes[4][2]); }
      const timeline = opted ? [...shipment.timeline, { at: '2026-12-21T12:00:00Z', event: 'CUSTOMER_OPTED_OUT', detail: '' }] : shipment.timeline;
      return Response.json(url.includes(awb) ? { ...shipment, opted_out: opted, timeline } : page);
    } };
  const first = await createRuntime({ ...options, connection: a, bootstrapDemo: true });
  async function apply(stack, role, isDemo) {
    const tenantId = (await a.db.collection('tenants').findOne({ isDemo }))._id.toString();
    principal = { role, tenantId, tenantIds: [tenantId] };
    const req = { params: {} }, res = { locals: {} };
    for (const fn of stack) await fn(req, res, () => {});
    return res.locals.services;
  }
  try {
    const demo = await apply(first.demoMiddleware(), 'DEMO_OPERATOR', true);
    const evaluator = await first.evaluator('eval-synthetic', awb);
    const operator = await apply(first.consoleMiddleware(), 'PRIVATE_OPERATOR', false);
    expect(await operator.dispatch(request(intents[4]))).toMatchObject({ ok: true });
    expect((await evaluator.history(awb)).at(-1).verified).toBe(true);
    expect(await demo.history(awb)).toEqual([]);
    expect(await demo.startSync()).toBe(true);
    expect(await demo.startSync()).toBe(false);
  } finally { await first.stop(); }
  const runtimes = await Promise.all([a,b].map(connection => createRuntime({ ...options, connection, intervalMs: 100 })));
  try {
    const completed = () => a.db.collection('jobs').countDocuments({ status: 'completed' });
    await vi.waitFor(async () => expect(await completed()).toBe(2), { timeout: 3000 });
    const evaluator = await runtimes[0].evaluator('eval-synthetic', awb);
    await evaluator.startSync();
    b.emit('reconnected');
    await vi.waitFor(async () => expect(await completed()).toBe(3));
    expect(calls.filter(c => c.method === 'POST').map(c => c.url.split('/').at(-1))).toEqual(['opt-out']);
    expect(calls.filter(c => !c.url.includes(awb)).map(c => c.auth)).toEqual([
      'Bearer demo-synthetic', 'Bearer demo-synthetic', 'Bearer eval-synthetic']);
    expect(await a.db.collection('tmsBudgets').countDocuments()).toBe(2);
  } finally { await Promise.all(runtimes.map(r => r.stop())); }
}), 15000);
