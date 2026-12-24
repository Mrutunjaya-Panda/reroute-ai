import { expect, it, vi } from 'vitest';
import { withMongo } from './support/mongo.js';
import { createScheduler } from '../src/tms/scheduler.js';
import { createBudget } from '../src/db/budget.js';

it('shares rolling caps across clients, minute edges and restarts, not unrelated keys', () => withMongo(async (a, b) => {
  let time = 59999;
  const now = () => time;
  const make = c => createScheduler(c, { dbNow: now, now });
  const clients = [make(a), make(b)];
  const send = vi.fn();
  const run = (s, bulk, token = 'one') => s({ token, latestMs: time, bulk }, send);
  for (const bulk of [true, false]) {
    const result = await Promise.allSettled(Array.from({ length: 18 }, (_, i) => run(clients[i % 2], bulk)));
    expect(result.filter(r => r.status === 'fulfilled')).toHaveLength(14);
  }
  time += 59999;
  await expect(run(make(b), false)).rejects.toThrow();
  await run(make(a), true, 'other');
  time++;
  await run(make(b), true);
  expect(send).toHaveBeenCalledTimes(30);
}));

it('serves foreground FIFO ahead of bulk, cancels waiters and prunes abandoned permits', () => withMongo(async (a, b) => {
  let time = 100;
  const dbNow = () => time;
  const config = { totalPerMinute: 2, bulkPerMinute: 1 };
  const ledger = createBudget(a, { dbNow });
  const poll = (id, bulk = false) => ledger.poll('one', id, bulk, 100000, config, true);
  await poll('lost'); await poll('held'); await poll('bulk', true); await poll('first'); await poll('second');
  const controller = new AbortController();
  const schedule = createScheduler(b, { dbNow, now: dbNow, config, wait: () => controller.abort() });
  await expect(schedule({ token: 'one', latestMs: 200, signal: controller.signal }, vi.fn())).rejects.toThrow();
  time += 77999;
  expect((await ledger.confirm('one')).queue.map(t => t.id)).toEqual(['bulk', 'first', 'second']);
  time++;
  const retry = id => ledger.poll('one', id, id === 'bulk', 1, config, false);
  expect((await retry('bulk')).sends).toHaveLength(0);
  expect((await retry('second')).sends).toHaveLength(0);
  await retry('first');
  expect((await retry('second')).sends.map(t => t.id)).toEqual(['first', 'second']);
}));

it('fails closed on stale permits, cooldown and disconnected storage', () => withMongo(async (a, b) => {
  let time = 0;
  const now = () => time;
  const schedule = createScheduler(b, { now, dbNow: now });
  const request = { token: 'one', latestMs: 30000 };
  const send = vi.fn();
  await expect(schedule({ ...request, guard: () => { time += 10001; return true; } }, send)).rejects.toThrow();
  await schedule(request, cooldown => cooldown(60000));
  await expect(schedule(request, send)).rejects.toThrow();
  await b.close();
  await expect(schedule(request, send)).rejects.toThrow('Admission');
  expect(send).not.toHaveBeenCalled();
}));

it('uses server time by default and holds until completion plus window', () => withMongo(async a => {
  const before = Date.now();
  await createScheduler(a)({ token: 'one', latestMs: before + 5000 }, () => {});
  const state = await a.db.collection('tmsBudgets').findOne({ _id: 'one' });
  expect(state.time).toBeGreaterThanOrEqual(before - 1000);
  expect(state.sends[0].until).toBe(state.time + 60000);
}));
