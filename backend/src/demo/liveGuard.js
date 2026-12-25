import { createHash } from 'node:crypto';
import { encodeRequest, reattemptNote } from '../tms/contracts.js';

const denied = () => { throw Error('Owner smoke blocked'); };

// This fence runs after normal authorization, immediately before network I/O.
// A crash after reservation burns the attempt, including before the first byte.
export async function liveGuard(db, window, key, transport = globalThis.fetch, now = Date.now) {
  const ledger = db.collection('ownerSmoke');
  const _id = 'only';
  const prior = await ledger.findOne({ _id });
  if (!window) return prior ? denied() : transport;
  const { awb, date, slot, start, end } = window;
  const wire = encodeRequest({ operation: 'reattempt', awb, body: { date, slot, note: reattemptNote } });
  if (!wire.ok || !key || !(end > start && end - start <= 900000)) denied();
  const binding = createHash('sha256').update(JSON.stringify([key, awb, date, slot, start, end])).digest('hex');
  if (prior) {
    if (prior.binding !== binding) denied();
  } else {
    for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
      if (await db.collection(name).findOne({}, { projection: { _id: 1 } })) denied();
    }
    await ledger.insertOne({ _id, binding, spent: false }, { writeConcern: { w: 'majority' } });
  }
  const open = () => now() >= start && now() < end;
  return async (url, options) => {
    if (options.headers.Authorization !== `Bearer ${key}`) denied();
    if (options.method === 'GET') return transport(url, options);
    if (!open() || options.method !== 'POST' || !options.headers['Idempotency-Key'] ||
        new URL(url).pathname !== wire.path || options.body !== JSON.stringify(wire.body)) denied();
    const claim = await ledger.updateOne({ _id, binding, spent: false }, { $set: { spent: true } },
      { writeConcern: { w: 'majority' } });
    if (!claim.modifiedCount || !open() || options.signal?.aborted) denied();
    return transport(url, options);
  };
}
