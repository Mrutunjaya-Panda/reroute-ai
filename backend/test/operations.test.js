import { it, expect } from 'vitest';
import { withMongo } from './support/mongo.js';
import { operations, health, workerRecorder, verified } from '../src/db/operations.js';

it('serves the full sandbox queue and metrics cohort without foreign events', () => withMongo(async ({db}) => {
  const tenantId = 'demo', now = Date.now();
  await db.collection('ndrEvents').insertMany(Array.from({length:2001},(_,i)=>({
    tenantId:i===2000?'foreign':tenantId, ndr_id:String(i), attempted_at:new Date(now).toISOString()
  })));
  const ops=operations({db,tenantId,demo:true,secret:'synthetic',now:()=>now});
  const page=await ops.queue({page:100});
  expect(page.total).toBe(2000);
  expect(page.items).toHaveLength(20);
  expect(await ops.cohort({start:now-1000,end:now+1000})).toHaveLength(2000);
}));

it('orders scoped deadlines, reports unknown, interruption and recovery', () => withMongo(async ({db}) => {
  const now = () => Date.parse('2026-12-25T12:00:00Z');
  const tenantId = 'one';
  await db.collection('ndrEvents').insertMany(['11','09','10'].map((hour,i) => ({ tenantId: i === 1 ? 'two' : tenantId,
    ndr_id: hour, attempted_at: `2026-12-25T${hour}:00:00Z` })));
  const ops = operations({db,tenantId,secret:'synthetic',now});
  expect((await ops.queue({page:1})).items.map(r => r.overdue)).toEqual([5400000,1800000]);
  expect((await ops.health()).scheduler).toBe('UNKNOWN');
  const record = workerRecorder(db,tenantId,now);
  await record(false);
  expect((await ops.health()).scheduler).toBe('INTERRUPTED');
  await record(true);
  expect((await health(db,tenantId,now)).scheduler).toBe('OK');
  expect(verified({status:'Verified',attempts:1})).toBe(false);
}));
