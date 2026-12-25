import { it, expect } from 'vitest';
import { withMongo } from './support/mongo.js';
import { liveGuard } from '../src/demo/liveGuard.js';
import { encodeRequest, reattemptNote } from '../src/tms/contracts.js';

const window = { awb: 'DEMO1', date: '2026-12-26', slot: 'morning', start: 10, end: 100 };
const wire = encodeRequest({ operation: 'reattempt', awb: window.awb,
  body: { date: window.date, slot: window.slot, note: reattemptNote } });
const url = 'https://example.invalid' + wire.path;
const options = { method: 'POST', headers: { Authorization: 'Bearer synthetic', 'Idempotency-Key': 'fixture' },
  body: JSON.stringify(wire.body) };

it('burns exactly one authorized attempt across clients, timeout and restart', () => withMongo(async (a,b) => {
  let at = 9, attempts = 0;
  const start = db => liveGuard(db, window, 'synthetic', async (_, req) => {
    if (req.method === 'GET') return true;
    attempts++; throw Error('timeout');
  }, () => at);
  const first = await start(a.db), second = await start(b.db);
  await expect(first(url,options)).rejects.toThrow('blocked');
  at = 100;
  await expect(first(url,options)).rejects.toThrow('blocked');
  at = 50;
  await expect(first(url.replace('DEMO1','DEMO2'),options)).rejects.toThrow('blocked');
  await expect(first(url,{...options,body:'{}'})).rejects.toThrow('blocked');
  await expect(first('https://example.invalid/v1/sandbox/ndr',options)).rejects.toThrow('blocked');
  expect(attempts).toBe(0);
  await Promise.allSettled([first(url,options),second(url,options)]);
  const restart = await start(a.db);
  await expect(restart(url,options)).rejects.toThrow('blocked');
  expect(attempts).toBe(1);
  expect(await restart(url,{...options,method:'GET'})).toBe(true);
  await expect(liveGuard(a.db)).rejects.toThrow('blocked');
  await expect(liveGuard(a.db,{...window,end:101},'synthetic')).rejects.toThrow('blocked');
}));

it('rejects a nonempty store before activation', () => withMongo(async ({db}) => {
  await db.collection('jobs').insertOne({ pending: true });
  await expect(liveGuard(db,window,'synthetic')).rejects.toThrow('blocked');
}));
