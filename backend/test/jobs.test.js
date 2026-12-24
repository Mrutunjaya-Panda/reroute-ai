import { expect, it } from 'vitest';
import { createJobs } from '../src/db/jobs.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { withMongo } from './support/mongo.js';

const data = { jobType: 'sync', deduplicationKey: 'page', payload: { ref: 'run' }, dueAt: new Date(100) };
function storage(run) {
  return withMongo(async (first, second) => {
    const { tenantFor, workerScope } = createScopeBoundary({
      demoTenantId: 'demo',
      resolveWorker: tenantId => ({ tenantId, resource: 'jobs', action: 'write' }),
    });
    let time = 100;
    const repo = connection => createJobs({ connection, tenantFor, now: () => time, leaseMs: 10 });
    const a = repo(first);
    await a.ensureIndexes();
    return run({ a, b: repo(second), scope: await workerScope('demo'), other: await workerScope('private'),
      set: value => { time = value; }, first });
  });
}

async function race(a, b, action) {
  const gate = Promise.withResolvers();
  const contenders = [a, b].map(async repo => { await gate.promise; return action(repo); });
  gate.resolve();
  return (await Promise.all(contenders)).filter(Boolean);
}

it('admits one insert and one claim per tenant across independent clients', () => storage(async ({ a, b, scope, other }) => {
  await a.enqueue(other, data);
  expect(await race(a, b, repo => repo.enqueue(scope, data))).toEqual([true]);
  const winners = await race(a, b, repo => repo.claim(scope));
  expect(winners).toHaveLength(1);
  expect(winners[0]).toMatchObject({ attempts: 1, generation: 1, tenantId: 'demo' });
  expect(await b.complete(other, winners[0])).toBeNull();
  expect(await b.claim(other)).toMatchObject({ attempts: 1, tenantId: 'private' });
}));

it('fences expired, replaced, forged and finished owners', () => storage(async ({ a, b, scope, set }) => {
  await a.enqueue(scope, data);
  const old = await a.claim(scope);
  set(105);
  expect((await a.renew(scope, old)).leaseUntil).toEqual(new Date(115));
  set(110);
  expect(await b.claim(scope)).toBeNull();
  set(115);
  expect(await a.renew(scope, old)).toBeNull();
  const current = await b.claim(scope);
  expect(current).toMatchObject({ attempts: 2, generation: 2 });
  expect(await a.complete(scope, old)).toBeNull();
  expect(await a.retry(scope, old, new Date(150))).toBeNull();
  expect(await a.complete(scope, { ...current, generation: 1 })).toBeNull();
  expect(await a.complete(scope, { ...current, owner: old.owner })).toBeNull();
  expect((await b.complete(scope, current)).status).toBe('completed');
  expect(await b.renew(scope, current)).toBeNull();
}));

it('honors due dates, bounded retries and last-lease exhaustion', () => storage(async ({ a, scope, set }) => {
  await a.enqueue(scope, { ...data, maxAttempts: 2 });
  await a.retry(scope, await a.claim(scope), new Date(200));
  expect(await a.claim(scope)).toBeNull();
  set(200);
  expect((await a.claim(scope)).attempts).toBe(2);
  set(210);
  expect(await a.claim(scope)).toMatchObject({ status: 'exhausted', attempts: 2, owner: null });
  expect(await a.claim(scope)).toBeNull();
}));

it('rejects untrusted input and participates in transactional rollback', () => storage(async ({ a, b, scope, first }) => {
  await expect(a.enqueue({}, data)).rejects.toThrow('Forbidden');
  await expect(a.enqueue(scope, { ...data, payload: { ref: 'run', body: 'extra' } })).rejects.toThrow();
  await expect(first.transaction(async session => {
    await a.enqueue(scope, data, { session });
    expect(await b.claim(scope)).toBeNull();
    throw new Error('rollback');
  })).rejects.toThrow('rollback');
  expect(await b.claim(scope)).toBeNull();
}));
