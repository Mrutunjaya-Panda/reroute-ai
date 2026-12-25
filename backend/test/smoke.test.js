import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { smoke } from '../scripts/tms-smoke.js';
import { withMongo } from './support/mongo.js';
import { awb, lookup, shipment, pin, writes } from './support/tms.js';

function fixture(connection) {
  const day = new Date(Date.now() + 19800000);
  if (!day.getUTCDay()) day.setUTCDate(day.getUTCDate() + 1);
  const env = { TMS_ENABLED: 'true', TMS_DEMO_ENABLED: 'true', SMOKE_MONGODB_URI: 'injected',
    TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'), TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64'),
    DEMO_TMS_API_KEY: 'synthetic-only', SMOKE_AWB: awb, SMOKE_MISSING_AWB: 'absent', SMOKE_PIN: pin.pincode,
    SMOKE_DATE: day.toISOString().slice(0, 10), SMOKE_SLOT: 'morning', SMOKE_APPROVAL: 'read-only' };
  const state = structuredClone(shipment);
  const remote = { lookup, state };
  const fetchImpl = vi.fn(async (url, { method }) => {
    if (method === 'POST') {
      if (remote.reject) throw Error('CANARY');
      const echo = { ...writes[0][2], next_attempt: { date: env.SMOKE_DATE, slot: env.SMOKE_SLOT } };
      Object.assign(state, echo);
      state.timeline.push({ event: echo.status, at: '2026-12-23T12:00:00Z', detail: 'CANARY' });
      return Response.json(echo);
    }
    if (url.includes('?status=')) return Response.json({ data: [], page: 1, per_page: 50, total: 0, next_page: null });
    if (url.includes('?awb=')) return Response.json(remote.lookup, { status: remote.status ?? 200 });
    if (url.includes('pincodes')) return Response.json(pin);
    if (url.endsWith('absent')) return Response.json({ error: { code: 'NOT_FOUND', message: 'CANARY' } }, { status: 404 });
    return Response.json(state);
  });
  return { remote, fetchImpl,
    recover: (client = connection, overrides) => smoke(['--recover-read'], { ...env,
      SMOKE_RECOVERY_ATTESTATION: 'exclusive-same-binding-one-list-200-items-failure-zero-posts', ...overrides },
    { connection: client, fetchImpl }),
    read: overrides => smoke(['--live-read'], { ...env, ...overrides }, { connection, fetchImpl }),
    write: (client = connection, overrides) => smoke(['--live-write'],
      { ...env, SMOKE_APPROVAL: 'confirm-one-reattempt', ...overrides }, { connection: client, fetchImpl }) };
}

async function legacyFailure(a) {
  const f = fixture(a);
  f.fetchImpl.mockResolvedValueOnce(Response.json({ data: [] }));
  expect(await f.read()).toEqual({ category: 'stopped', attempts: 1, posts: 0 });
  expect((await f.recover()).attempts).toBe(0); // current sessions never qualify
  // Model the pre-fix phase name in this disposable fixture only.
  await a.db.collection('smokeGuard').updateOne({ phase: 'preflight' }, { $set: { phase: 'reading' } });
  return f;
}

it('reserves one attested recovery across clients and counts the original GET', () => withMongo(async (a,b) => {
  const { recover, read, write, fetchImpl } = await legacyFailure(a);
  for (const override of [{ SMOKE_RECOVERY_ATTESTATION: '' }, { SMOKE_AWB: 'other' }, { DEMO_TMS_API_KEY: 'other' }]) {
    expect((await recover(b, override)).attempts).toBe(0);
  }
  const results = await Promise.all([recover(a), recover(b)]);
  expect(results).toContainEqual({ category: 'target-validated', attempts: 5, posts: 0 });
  expect(fetchImpl).toHaveBeenCalledTimes(6);
  expect((await recover()).attempts).toBe(0);
  expect((await write(b)).category).toBe('verified');
  for (const run of [read, recover, write]) expect((await run()).attempts).toBe(0);
  expect(fetchImpl).toHaveBeenCalledTimes(10);
  expect(fetchImpl.mock.calls.filter(([,o]) => o.method === 'POST')).toHaveLength(1);
  expect(await a.db.collection('smokeGuard').findOne()).toMatchObject({ phase: 'spent', reserved: 10, postReserved: true });
}));

it('burns recovery even on another failed bootstrap', () => withMongo(async a => {
  const { recover, write, fetchImpl } = await legacyFailure(a);
  fetchImpl.mockResolvedValueOnce(Response.json({ data: [] }));
  expect((await recover()).attempts).toBe(1);
  expect((await recover()).attempts).toBe(0);
  expect((await write()).attempts).toBe(0);
}));

it.each(['tenants', 'tms_credentials', 'actions', 'smokeGuard'])('rejects prior state in %s', name => withMongo(async a => {
  const { recover } = await legacyFailure(a);
  if (name === 'smokeGuard') await a.db.collection(name).updateOne({}, { $set: { postReserved: true } });
  else await a.db.collection(name).insertOne({});
  expect((await recover()).attempts).toBe(0);
}));

it('defaults offline and rejects incomplete or unapproved sessions before transport', () => withMongo(async a => {
  const { read, write, fetchImpl } = fixture(a);
  expect((await smoke([], {}, { fetchImpl })).category).toBe('offline');
  for (const field of ['SMOKE_APPROVAL', 'SMOKE_PIN', 'SMOKE_AWB', 'SMOKE_MISSING_AWB', 'SMOKE_DATE',
    'SMOKE_SLOT', 'SMOKE_MONGODB_URI', 'TMS_ENCRYPTION_KEY', 'DEMO_TMS_API_KEY']) {
    expect((await read({ [field]: undefined })).category).toBe('stopped');
  }
  expect((await write()).category).toBe('stopped');
  expect(fetchImpl).not.toHaveBeenCalled();
}));

it('binds preflight across clients and admits exactly one verified POST across restarts', () => withMongo(async (a,b) => {
  const { read, write, fetchImpl } = fixture(a);
  expect(await read()).toEqual({ category: 'target-validated', attempts: 5, posts: 0 });
  expect((await write(b, { SMOKE_AWB: 'other' })).attempts).toBe(0);
  const results = await Promise.all([write(a), write(b)]);
  expect(results).toContainEqual({ category: 'verified', attempts: 4, posts: 1 });
  expect((await read()).attempts).toBe(0);
  expect((await write(b)).attempts).toBe(0);
  expect(fetchImpl).toHaveBeenCalledTimes(9);
  expect(fetchImpl.mock.calls.filter(([,o]) => o.method === 'POST')).toHaveLength(1);
  expect(await a.db.collection('tmsBudgets').countDocuments()).toBe(1);
}));

it.each([429, 500, 200])('aborts on error or wrong target (%i) without retry', status => withMongo(async a => {
  const { remote, read, write, fetchImpl } = fixture(a);
  remote.status = status;
  remote.lookup = { ...lookup, data: [{ ...lookup.data[0], awb: 'other' }] };
  expect(await read()).toEqual({ category: 'stopped', attempts: 2, posts: 0 });
  expect((await write()).attempts).toBe(0);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
}));

it.each([true, false])('stops on drift or ambiguous send and burns approval (drift %s)', drift => withMongo(async (a,b) => {
  const { remote, read, write } = fixture(a);
  expect((await read()).category).toBe('target-validated');
  if (drift) remote.state.address.pincode = '654321';
  else remote.reject = true;
  expect(await write()).toEqual({ category: 'stopped', attempts: drift ? 2 : 3, posts: drift ? 0 : 1 });
  expect((await write(b)).attempts).toBe(0);
}));
