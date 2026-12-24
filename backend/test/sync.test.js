import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { createJobs } from '../src/db/jobs.js';
import { createRunner } from '../src/jobs/runner.js';
import { createSync } from '../src/jobs/sync.js';
import { createRegistration } from '../src/security/registration.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { createTmsAdapter } from '../src/tms/adapter.js';
import { withMongo } from './support/mongo.js';
import { syntheticPage } from './support/pages.js';
import { shipment } from './support/tms.js';

async function setup(a, b) {
  let time = Date.now();
  const now = () => time;
  const advance = () => { time += 61000; };
  const keys = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
  const boundary = createScopeBoundary({ demoTenantId: 'demo', resolveWorker: claim => claim });
  const { tenantFor } = boundary;
  const calls = [];
  const replies = [];
  async function client(connection) {
    const adapter = createTmsAdapter(connection, keys, { now, dbNow: now, wait: async ms => { time += ms; },
      fetchImpl: async (url, { method }) => {
        const { pathname, search, searchParams } = new URL(url);
        calls.push(`${method} ${pathname}${search}`);
        return Response.json(replies.shift() ?? (search ? syntheticPage(Number(searchParams.get('page'))) : shipment));
      },
    });
    const registration = await createRegistration(connection, { adapter, tenantFor });
    const jobs = createJobs({ connection, tenantFor, now });
    await jobs.ensureIndexes();
    const bind = await createSync({ connection, jobs, registration, tenantFor, now });
    async function tenant(tenantId) {
      const grant = (resource, action) => boundary.workerScope({ tenantId, resource, action });
      const scopes = { jobScope: await grant('jobs', 'write'), credentialScope: await grant('credentials', 'use'),
        ndrScope: await grant('ndr', 'write') };
      const api = bind(scopes);
      const tick = (limit = 1) => createRunner({ jobs, scope: scopes.jobScope, handlers: { sync: api.sync },
        eligible: () => true, limit, now }).tick();
      return { ...api, tick, scopes, bind, tenantId, jobs, claim: () => jobs.claim(scopes.jobScope) };
    }
    return { registration, tenant };
  }
  const first = await client(a);
  const make = async key => first.tenant((await first.registration.evaluator(key, shipment.awb)).tenantId);
  const one = await make('synthetic-one');
  const two = await make('synthetic-two');
  calls.length = 0;
  return { one, two, calls, replies, advance, events: a.db.collection('ndrEvents'),
    restart: async () => (await client(b)).tenant(one.tenantId) };
}

const request = page => `GET /v1/ndr?status=open&page=${page}&per_page=50`;
const all = Array.from({ length: 40 }, (_, i) => request(i + 1));

it('pagination resumes across crashes and duplicate runners and converges across tenants and repeats', { timeout: 120000 }, () => withMongo(async (a, b) => {
  const { one, two, calls, advance, events, restart } = await setup(a, b);
  expect(await one.start()).toBe(true);
  expect(await one.start()).toBe(false);
  const stale = await one.claim();
  const guard = job => session => one.jobs.renew(one.scopes.jobScope, job, session);
  await expect(one.sync(stale, { guard: async session => {
    await guard(stale)(session);
    throw new Error('crash');
  } })).rejects.toThrow('crash');
  expect((await one.checkpoint()).page).toBe(1);
  expect(await events.countDocuments()).toBe(0);
  advance();
  const next = await one.claim();
  await expect(one.sync(stale, { guard: guard(stale) })).rejects.toThrow('Lost lease');
  await one.sync(next, { guard: guard(next) }); // no acknowledgement
  advance();
  const fresh = await restart();
  expect((await fresh.checkpoint()).page).toBe(2);
  await Promise.all([fresh.tick(), one.tick()]);
  for (let i = 0; i < 4; i++) { advance(); await fresh.tick(10); }
  expect((await fresh.checkpoint()).page).toBeNull();
  expect(calls).toEqual([request(1), request(1), ...all]);
  for (const tenant of [two, fresh]) {
    calls.length = 0;
    await tenant.start();
    for (let i = 0; i < 4; i++) { advance(); expect((await tenant.tick(10)).completed).toBe(10); }
    expect(calls).toEqual(all);
    expect(await events.countDocuments({ tenantId: tenant.tenantId })).toBe(2000);
  }
  expect(await events.countDocuments()).toBe(4000);
}));

it('pagination rejects a looping, skipped or wrong page without advancing', () => withMongo(async (a, b) => {
  const { one, calls, replies, advance, events } = await setup(a, b);
  await one.start();
  for (const bad of [{ next_page: 1 }, { next_page: 3 }, { page: 2, next_page: 3 }]) {
    replies.push({ ...syntheticPage(1), ...bad });
    expect((await one.tick()).pending).toBe(1);
    advance();
  }
  expect(calls).toEqual(Array(3).fill(request(1)));
  expect((await one.checkpoint()).page).toBe(1);
  expect(await events.countDocuments()).toBe(0);
}));
