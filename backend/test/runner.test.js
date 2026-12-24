import { expect, it, vi } from 'vitest';
import { withMongo } from './support/mongo.js';
import { createJobs } from '../src/db/jobs.js';
import { createRunner } from '../src/jobs/runner.js';
import { createScopeBoundary } from '../src/security/scope.js';

const done = { action: 'complete' };
function fixture(run) {
  return withMongo(async (first, second) => {
    let time = 1000;
    const now = () => time;
    const boundary = createScopeBoundary({ demoTenantId: 'demo',
      resolveWorker: () => ({ tenantId: 'demo', resource: 'jobs', action: 'write' }) });
    const scope = await boundary.workerScope();
    const repo = connection => createJobs({ connection, tenantFor: boundary.tenantFor, leaseMs: 100, now });
    const jobs = repo(first);
    await jobs.ensureIndexes();
    const enqueue = (jobType = 'sync', maxAttempts = 2) => jobs.enqueue(scope, {
      jobType, payload: { ref: 'test' }, deduplicationKey: 'one', maxAttempts, dueAt: new Date(0),
    });
    const runner = (handlers, options) => createRunner({ jobs, scope, handlers, eligible: () => true,
      now, random: () => 0, ...options });
    const read = () => first.db.collection('jobs').findOne({ tenantId: 'demo' });
    return run({ enqueue, read, runner, other: repo(second), second, set: value => { time = value; } });
  });
}

it('overlapping drains skip live work; stale handlers cannot checkpoint after reclaim', () =>
  fixture(async ({ runner, enqueue, other, set, read }) => {
    await enqueue();
    const started = Promise.withResolvers();
    const release = Promise.withResolvers();
    const slow = vi.fn(async (_, { guard }) => {
      started.resolve(guard);
      await release.promise;
      return done;
    });
    const fast = vi.fn(() => done);
    const active = runner({ sync: slow }).start();
    const guard = await started.promise;
    const fresh = runner({ sync: fast }, { jobs: other });
    set(1090);
    expect(await guard()).toBe(true);
    set(1100);
    expect((await fresh.tick()).claimed).toBe(0);
    set(1190);
    expect((await fresh.resume()).completed).toBe(1);
    expect(await guard()).toBe(false);
    release.resolve();
    expect((await active).interrupted).toBe(1);
    expect(slow).toHaveBeenCalledTimes(1);
    expect(fast).toHaveBeenCalledTimes(1);
    expect(await read()).toMatchObject({ generation: 2, status: 'completed' });
  }));

it('recovers interrupted database work only after expiry', () => fixture(async ({ runner, enqueue, other, second, set, read }) => {
  await enqueue('reconcile');
  const interrupted = runner({ reconcile: async () => { await second.close(); return done; } }, { jobs: other });
  expect(await interrupted.start()).toMatchObject({ completed: 0, interrupted: 1 });
  expect((await read()).status).toBe('running');
  const recover = runner({ reconcile: () => done });
  expect((await recover.start()).claimed).toBe(0);
  set(1100);
  expect((await recover.resume()).completed).toBe(1);
}));

it('bounds overdue ticks, cancels ineligible work and separates successful continuation', () =>
  fixture(async ({ runner, enqueue, set }) => {
    await enqueue('sync', 1);
    await enqueue('optOut');
    const optOut = vi.fn();
    const sync = vi.fn().mockReturnValueOnce({ action: 'continue', dueAt: new Date(2000) }).mockReturnValue(done);
    const worker = runner({ sync, optOut }, { limit: 1, eligible: job => job.jobType === 'sync' });
    const ticks = [await worker.start(), await worker.tick()];
    expect(ticks.map(t => t.claimed)).toEqual([1, 1]);
    expect(ticks.some(t => t.cancelled === 1)).toBe(true);
    expect(optOut).not.toHaveBeenCalled();
    expect((await worker.tick()).claimed).toBe(0);
    set(2000);
    expect((await worker.resume()).completed).toBe(1);
    expect(sync.mock.calls.map(([job]) => job.attempts)).toEqual([1, 1]);
  }));

it('persists sanitized backoff and stops at the attempt bound', () => fixture(async ({ runner, enqueue, set, read }) => {
  await enqueue('retry');
  const retry = vi.fn(() => { throw new Error('synthetic-private-detail'); });
  const worker = runner({ retry });
  expect((await worker.start()).pending).toBe(1);
  const row = await read();
  expect(JSON.stringify(row)).not.toContain('synthetic-private-detail');
  expect(row.dueAt.getTime()).toBeGreaterThan(1000);
  expect((await worker.tick()).claimed).toBe(0);
  set(row.dueAt.getTime());
  expect((await worker.tick()).exhausted).toBe(1);
  expect((await worker.tick()).claimed).toBe(0);
  expect(retry).toHaveBeenCalledTimes(2);
}));

it('shutdown leaves the last lease recoverable without another dispatch', () => fixture(async ({ runner, enqueue, set }) => {
  await enqueue('sync', 1);
  const sync = vi.fn(() => { worker.stop(); return done; });
  const worker = runner({ sync });
  expect(await worker.start()).toMatchObject({ completed: 0, interrupted: 1 });
  set(1100);
  expect((await worker.tick()).claimed).toBe(0);
  expect((await runner({ sync }).start()).exhausted).toBe(1);
  expect(sync).toHaveBeenCalledTimes(1);
}));
