import { randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import { expect, it } from 'vitest';
import { createActions } from '../src/db/actions.js';
import { createJobs } from '../src/db/jobs.js';
import { refusalReason } from '../src/tms/contracts.js';
import { withMongo } from './support/mongo.js';

const id = 'a'.repeat(24);
const scope = { resource: 'actions', id };
const jobScope = { resource: 'jobs', id };
const reader = { resource: 'timeline', id };
const awb = 'SYNTHETIC';
const input = { operation: 'rto', awb, body: { reason: refusalReason } };
const baseline = { awb, status: 'NDR', timeline: [] };
const readBack = { awb, status: 'RTO_CONFIRMED', timeline: [{ event: 'RTO_CONFIRMED', at: '2026-12-24T00:00:00Z' }] };
const request = { confirmationId: 'one', version: 1, input, baseline };
function storage(run) {
  return withMongo(async connection => {
    const tenantFor = (value, resource) => {
      if (value.resource !== resource) throw new Error('Forbidden');
      return value.id;
    };
    const keys = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
    const jobs = createJobs({ connection, tenantFor });
    const options = { connection, tenantFor, keys, jobs, now: () => 1000, match: (_, data) => data === readBack };
    await connection.db.collection('tms_credentials').insertOne({ tenantId: new Types.ObjectId(id),
      keyFingerprint: 'test', version: 1, status: 'active' });
    return run(await createActions(options), options);
  });
}

it('orders dispatch, retry, read-back, failures and human review without leaking identifiers', () => storage(async repo => {
  const { actionId } = await repo.confirm(scope, jobScope, request);
  const send = async () => {
    const claim = await repo.claim(scope, actionId);
    await repo.authorizeWrite({ ...claim, fingerprint: 'test' });
    return claim.permit;
  };
  const first = await send();
  await repo.transition(first, 'Submitted', 'Uncertain');
  await repo.transition(first, 'Uncertain', 'Retry scheduled', { dueAt: new Date(1000) });
  const second = await send();
  await expect(repo.transition(first, 'Submitted', 'Failed')).rejects.toThrow();
  await repo.transition(second, 'Submitted', 'Acknowledged');
  await expect(repo.transition(second, 'Acknowledged', 'Verified', { readBack: baseline })).rejects.toThrow();
  await repo.transition(second, 'Acknowledged', 'Verified', { readBack });
  await expect(repo.transition(second, 'Verified', 'Failed')).rejects.toThrow();
  for (const status of ['Failed', 'Requires human intervention']) {
    const next = await repo.confirm(scope, jobScope, { ...request, confirmationId: status.split(' ')[0] });
    const claim = await repo.claim(scope, next.actionId);
    await repo.transition(claim.permit, 'Pending', status);
  }
  const events = await repo.history(reader, awb);
  expect(events.map(e => e.status)).toEqual(['Pending', 'Submitted', 'Uncertain', 'Retry scheduled', 'Submitted',
    'Acknowledged', 'Verified', 'Pending', 'Failed', 'Pending', 'Requires human intervention']);
  expect(events.map(e => e.sequence)).toEqual(events.map((_, i) => i + 1));
  expect(events.filter(e => e.verified)).toEqual([events[6]]);
  expect(JSON.stringify(events)).not.toMatch(/SYNTHETIC|payload|idempotency|credential|actionId|tenantId/);
  expect(await repo.history({ ...reader, id: 'foreign' }, awb)).toEqual([]);
  await expect(repo.history(scope, awb)).rejects.toThrow();
}));

it('rolls back the event and sequence when enqueue fails', () => storage(async (repo, options) => {
  const broken = await createActions({ ...options, jobs: { enqueue: async () => false } });
  await expect(broken.confirm(scope, jobScope, request)).rejects.toThrow();
  expect(await repo.history(reader, awb)).toEqual([]);
  await repo.confirm(scope, jobScope, request);
  expect(await repo.history(reader, awb)).toMatchObject([{ sequence: 1, status: 'Pending', verified: false }]);
}));
