import { randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import { expect, it } from 'vitest';
import { createActions } from '../src/db/actions.js';
import { createJobs } from '../src/db/jobs.js';
import { withMongo } from './support/mongo.js';

const tenantId = 'a'.repeat(24);
const other = 'b'.repeat(24);
const tenantFor = (scope, resource) => {
  if (scope.resource !== resource) throw new Error('Forbidden');
  return scope.id;
};
const scope = { id: tenantId, resource: 'actions' };
const jobs = { id: tenantId, resource: 'jobs' };
const input = { operation: 'address', awb: 'TEST01', body: {
  line1: 'Synthetic Street', landmark: 'Park', city: 'Test', pincode: '123456',
} };
const request = { input, confirmationId: 'c1', version: 1 };
const stop = { ...request, confirmationId: 'c2', input: { operation: 'opt-out', awb: input.awb, body: {} } };
function test(run) {
  return withMongo(async (first, second) => {
    let time = 100;
    const keys = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
    const make = connection => createActions({ connection, tenantFor, keys, now: () => time, leaseMs: 10,
      jobs: createJobs({ connection, tenantFor }) });
    const db = first.db;
    await db.collection('tms_credentials').insertOne({ tenantId: new Types.ObjectId(tenantId), version: 1,
      keyFingerprint: 'test', status: 'active' });
    return run(await make(first), await make(second), db, () => { time += 10; });
  });
}

it('deduplicates two clients, fences claims and guards immutable dispatch', () => test(async (a, b, db, tick) => {
  const [one, two] = await Promise.all([a, b].map(repo => repo.confirm(scope, jobs, request)));
  expect(one).toEqual(two);
  const rows = await db.collection('actions').find().toArray();
  expect(rows).toHaveLength(1);
  expect(JSON.stringify(rows)).not.toContain(input.body.line1);
  expect(await db.collection('jobs').countDocuments()).toBe(1);
  await expect(a.confirm(scope, jobs, { ...request, input: stop.input })).rejects.toThrow();
  await expect(a.confirm(scope, jobs, { ...request, confirmationId: 'other' })).rejects.toThrow();
  await expect(a.confirm(scope, { ...jobs, id: other }, request)).rejects.toThrow();
  expect(await a.claim({ ...scope, id: other }, one.actionId)).toBeNull();
  const winners = (await Promise.all([a, b].map(async repo => ({ repo, claim: await repo.claim(scope, one.actionId) }))))
    .filter(item => item.claim);
  expect(winners).toHaveLength(1);
  tick();
  const dispatch = claim => ({ permit: claim.permit, input, fingerprint: 'test' });
  const send = dispatch(await a.claim(scope, one.actionId));
  await expect(winners[0].repo.authorizeWrite(dispatch(winners[0].claim))).rejects.toThrow();
  await expect(a.authorizeWrite({ ...send, input: stop.input })).rejects.toThrow();
  await expect(a.authorizeWrite({ ...send, fingerprint: 'wrong' })).rejects.toThrow();
  expect(await a.authorizeWrite(send)).toEqual({ persisted: true, idempotencyKey: rows[0].idempotencyKey, previousAttempts: 0 });
  await expect(a.authorizeWrite(send)).rejects.toThrow();
  await b.confirm(scope, jobs, stop);
  expect(await a.suppressed(scope, input.awb)).toBe(true);
  expect(await db.collection('actions').findOne({ _id: one.actionId })).toMatchObject({ status: 'Submitted' });
}));

it('persists STOP across clients, invalidates unsent permits and detects tampering', () => test(async (a, b, db) => {
  const { actionId } = await a.confirm(scope, jobs, request);
  const claim = await a.claim(scope, actionId);
  const opt = await b.confirm(scope, jobs, stop);
  expect(await a.suppressed(scope, input.awb)).toBe(true);
  await expect(a.authorizeWrite({ ...claim, fingerprint: 'test' })).rejects.toThrow();
  expect(await a.claim(scope, actionId)).toBeNull();
  expect(await db.collection('jobs').countDocuments({ jobType: 'optOut' })).toBe(1);
  await db.collection('actions').updateOne({ _id: opt.actionId }, { $set: { idempotencyKey: 'changed' } });
  await expect(b.claim(scope, opt.actionId)).rejects.toThrow();
}));
