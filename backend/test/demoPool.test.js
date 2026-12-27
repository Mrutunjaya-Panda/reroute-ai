import { expect, it } from 'vitest';
import { createDemoPool } from '../src/db/demoPool.js';
import { allocate } from '../src/demo/allocation.js';
import { withMongo } from './support/mongo.js';
import { reasons } from '../src/browser/input.js';
import { event } from './support/tms.js';

const events = Array.from({ length: 30 }, (_, i) => ({ ...event, awb: `A${i}`, ndr_id: `N${i}`, reason_code: reasons[i % 5] }));
const open = async (c, now) => (await createDemoPool(c, s => s, { demoTenantId: 'demo', now, poolSize: 5 })).scoped('demo');
it('serializes active cap across clients, reasons and duplicate pages', () => withMongo(async (a, b) => {
  const repos = [await open(a), await open(b)];
  expect(await repos[0].materialize(events)).toBe(30);
  expect(await repos[1].materialize(events)).toBe(0);
  const results = await Promise.all(events.map((ev, i) => allocate(repos[i % 2],
    { ownerHash: `u${i}`, reasonCode: ev.reason_code }, row => row.awb)));
  expect(results.filter(Boolean)).toHaveLength(5);
  const capacity = await repos[0].capacity();
  expect(capacity).toMatchObject({limit:5,occupied:5});
  expect(Object.values(capacity.available).reduce((a,b)=>a+b,0)).toBe(25);
  expect(new Set(results.filter(Boolean).map(r => r.awb)).size).toBe(5);
}));
it('preserves old chat on denial, guards busy turns and never recycles touched rows', () => withMongo(async c => {
  let t = 0;
  const repo = await open(c, () => t);
  await repo.materialize([events[0], { ...events[1], opted_out: true }, events[2]]);
  const args = { ownerHash: 'u' };
  const first = await allocate(repo, args, () => 'first');
  const restart = { ...args, startOver: true, conversationId: 'first' };
  expect(await repo.claim({ ...restart, reasonCode: reasons[1] })).toBeNull();
  expect(await repo.begin('other', 'first')).toBeNull();
  await repo.begin('u', 'first');
  expect(await repo.claim(restart)).toBeNull();
  await repo.end(first, 'PENDING_RECONCILIATION');
  expect((await allocate(repo, restart, () => 'next')).awb).not.toBe(first.awb);
  expect(await repo.begin('u', 'first')).toBeNull();
  t += 4000000;
  await repo.expire();
  await repo.materialize([events[0], events[2]]);
  expect(await repo.claim(args)).toBeNull();
}));
