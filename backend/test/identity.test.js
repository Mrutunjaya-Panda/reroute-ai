import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { createIdentityRegistry } from '../src/db/identity.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { createVault } from '../src/security/vault.js';
import { withMongo } from './support/mongo.js';

const generate = () => randomBytes(32).toString('hex');

function scenario(run) {
  return withMongo(async (connection, second) => {
    const boundary = createScopeBoundary({ demoTenantId: 'synthetic-demo', resolveWorker: claim => claim });
    const grant = ({ tenantId }, action = 'use') => boundary.workerScope({ tenantId, resource: 'credentials', action });
    const proofs = new Map();
    const delivered = [];
    const vault = createVault({ encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) }, key => {
      delivered.push(key);
    });
    const options = { tenantFor: boundary.tenantFor, vault, verify: key => proofs.get(key) };
    const a = await createIdentityRegistry(connection, options);
    const b = await createIdentityRegistry(second, options);
    function issue(tenantId, role = 'EVALUATOR') {
      const key = generate();
      proofs.set(key, { verified: true, role, tenantId });
      return key;
    }
    const db = connection.db;
    await run({ a, b, grant, delivered, issue, proofs, db,
      tenants: db.collection('tenants'), credentials: db.collection('tms_credentials') });
  });
}

it('converges across clients without orphans, plaintext or unsafe projections', () => scenario(async ({
  a, b, issue, tenants, credentials,
}) => {
  const key = issue();
  const [first, second] = await Promise.all([a, b].map(r => r.bootstrap.register(key, 'EVALUATOR')));
  expect(first).toEqual(second);
  expect(first).toEqual({ tenantId: expect.stringMatching(/^[a-f0-9]{24}$/), version: 1, isDemo: false });
  const rows = await credentials.find().toArray();
  const owners = await tenants.find().toArray();
  expect(rows.length).toBe(1);
  expect(owners.length).toBe(1);
  expect(rows[0].tenantId.equals(owners[0]._id)).toBe(true);
  expect(JSON.stringify([rows, owners]).includes(key)).toBe(false);
  expect(await b.bootstrap.resolve(key)).toEqual(first);
}));

it('requires verification and prevents cross-role registration and lookup', () => scenario(async ({
  a: { bootstrap }, issue, proofs, tenants,
}) => {
  await expect(bootstrap.register(generate(), 'DEMO')).rejects.toThrow('Credential unavailable');
  expect(await tenants.countDocuments()).toBe(0);
  const key = issue(undefined, 'DEMO');
  await bootstrap.register(key, 'DEMO');
  proofs.get(key).role = 'EVALUATOR';
  await expect(bootstrap.register(key, 'EVALUATOR')).rejects.toThrow();
  await expect(bootstrap.resolve(key)).rejects.toThrow();
  expect(await tenants.countDocuments()).toBe(1);
}));

it('preserves history, revokes old lookup and refuses stale dispatch after rotation', () => scenario(async ({
  a, b, issue, grant, delivered, db, credentials,
}) => {
  const old = issue();
  const first = await a.bootstrap.register(old, 'EVALUATOR');
  const jobs = db.collection('jobs');
  await jobs.insertOne({ tenantId: first.tenantId });
  const use = await grant(first);
  await b.scoped.dispatch(use, first);
  const key = issue(first.tenantId);
  const next = await a.scoped.rotate(await grant(first, 'rotate'), first, key);
  expect(next).toEqual({ ...first, version: 2 });
  expect(await b.scoped.reference(use)).toEqual(next);
  expect(await jobs.countDocuments({ tenantId: next.tenantId })).toBe(1);
  expect(await credentials.countDocuments({ status: 'revoked' })).toBe(1);
  await expect(b.bootstrap.resolve(old)).rejects.toThrow();
  await expect(b.bootstrap.register(old, 'EVALUATOR')).rejects.toThrow();
  await expect(b.scoped.dispatch(use, first)).rejects.toThrow();
  await b.scoped.dispatch(use, next);
  expect(delivered.length === 2 && delivered[0] === old && delivered[1] === key).toBe(true);
}));

it('denies foreign access, unprivileged rotation and mismatched association; rolls back collisions', () => scenario(async ({
  a: { bootstrap, scoped }, grant, issue, proofs, delivered,
}) => {
  const one = await bootstrap.register(issue(), 'EVALUATOR');
  const taken = issue();
  const two = await bootstrap.register(taken, 'EVALUATOR');
  const use = await grant(one);
  const rotate = await grant(one, 'rotate');
  await expect(scoped.dispatch(use, two)).rejects.toThrow();
  await expect(scoped.dispatch({ ...one }, one)).rejects.toThrow();
  await expect(scoped.rotate(use, one, issue(one.tenantId))).rejects.toThrow();
  await expect(scoped.rotate(rotate, two, issue(two.tenantId))).rejects.toThrow();
  await expect(scoped.rotate(rotate, one, issue(two.tenantId))).rejects.toThrow();
  proofs.get(taken).tenantId = one.tenantId;
  await expect(scoped.rotate(rotate, one, taken)).rejects.toThrow('Credential unavailable');
  expect(await scoped.reference(use)).toEqual(one);
  expect(delivered.length).toBe(0);
  await scoped.dispatch(use, one);
}));

it('permits one concurrent rotation per version', () => scenario(async ({ a, b, grant, issue, credentials }) => {
  const one = await a.bootstrap.register(issue(), 'EVALUATOR');
  const rotate = await grant(one, 'rotate');
  const results = await Promise.allSettled([a, b].map(r => r.scoped.rotate(rotate, one, issue(one.tenantId))));
  expect(results.filter(r => r.status === 'fulfilled').length).toBe(1);
  expect(await credentials.countDocuments({ status: 'active' })).toBe(1);
  expect(await credentials.countDocuments()).toBe(2);
}));

it('bounds worker pagination and excludes inactive tenants', () => scenario(async ({ a, issue, tenants }) => {
  const page = a.workers.activeTenantIds;
  const ids = [];
  for (let i = 0; i < 3; i++) ids.push((await a.bootstrap.register(issue(), 'EVALUATOR')).tenantId);
  await tenants.updateOne({}, { $set: { status: 'disabled' } }, { sort: { _id: -1 } });
  await expect(page({ limit: 101 })).rejects.toThrow();
  const first = await page({ limit: 1 });
  expect(first).toEqual([ids[0]]);
  expect(await page({ after: first[0] })).toEqual([ids[1]]);
}));
