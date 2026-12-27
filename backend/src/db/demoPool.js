import { reasons } from '../browser/input.js';

export async function createDemoPool(connection, tenantFor, { demoTenantId, now = Date.now,
  poolSize = 10, assignmentTtlMs = 3600000 } = {}) {
  const pool = connection.db.collection('demoPool');
  const locks = connection.db.collection('demoLocks');
  await pool.createIndex({ tenantId: 1, ndrId: 1 }, { unique: true });
  await pool.createIndex({ tenantId: 1, awb: 1 }, { unique: true });
  await pool.createIndex({ tenantId: 1, ownerHash: 1 }, { unique: true, partialFilterExpression: { current: true } });
  await pool.createIndex({ tenantId: 1, status: 1, reasonCode: 1 });
  await locks.updateOne({ _id: demoTenantId }, { $setOnInsert: { serial: 0 } }, { upsert: true });

  function scoped(scope) {
    const tenantId = tenantFor(scope, 'demoPool', 'write');
    if (!demoTenantId || tenantId !== demoTenantId) throw Error('Demo only');
    const key = ({ ndrId, generation, ownerHash }) => ({ tenantId, ndrId, generation, ownerHash });
    const live = ownerHash => ({ tenantId, ownerHash, current: true, expires: { $gt: now() } });
    const current = ownerHash => pool.findOne(live(ownerHash));
    // The shared write prevents snapshot write skew across different reasons/owners.
    const serial = work => connection.transaction(async session => {
      await locks.updateOne({ _id: tenantId }, { $inc: { serial: 1 } }, { session });
      return work(session);
    });

    async function materialize(events, session) {
      let inserted = 0;
      for (const ev of events) {
        const { awb, ndr_id: ndrId, reason_code: reasonCode } = ev;
        if (!awb || !ndrId || !reasons.includes(reasonCode)) continue;
        const previous = await pool.findOne({ tenantId, $or: [{ awb }, { ndrId }] }, { session });
        const unsafe = ev.optedOut || ev.opted_out || (ev.status && ev.status !== 'open') ||
          ev.payment_mode === 'PREPAID_PENDING' || ev.attempt_no !== 1 || ev.next_attempt ||
          ev.timeline?.some(e => e.event !== 'DELIVERY_FAILED') ||
          await connection.db.collection('actions').findOne({ tenantId, awb }, { session });
        if (previous || unsafe) {
          if (unsafe || previous.ndrId !== ndrId || previous.awb !== awb || previous.reasonCode !== reasonCode) {
            await pool.updateMany({ tenantId, $or: [{ awb }, { ndrId }], status: 'AVAILABLE' },
              { $set: { status: 'RETIRED' } }, { session });
          }
          continue;
        }
        await pool.insertOne({ tenantId, awb, ndrId, reasonCode, generation: 0, status: 'AVAILABLE' }, { session });
        inserted++;
      }
      return inserted;
    }

    function claim({ ownerHash, reasonCode, conversationId = null, startOver, requestId }) {
      if (!ownerHash || typeof ownerHash !== 'string') throw Error('Owner required');
      return serial(async session => {
        const active = { tenantId, $or: [{ current: true }, { initializing: true }] };
        const old = await pool.findOne({ tenantId, current: true, ownerHash }, { session });
        if (old?.busy || await pool.findOne({ tenantId, ownerHash, initializing: true }, { session })) return null;
        if (old && old.expires > now() && (!startOver || (requestId && old.requestId === requestId))) return old;
        if ((old?.conversationId ?? null) !== conversationId) return null;
        if (!old && (await pool.distinct('ownerHash', active, { session })).length >= poolSize) return null;
        const row = await pool.findOneAndUpdate({ tenantId, status: 'AVAILABLE', ...(reasonCode && { reasonCode }),
          ...(old && { awb: { $ne: old.awb } }) }, { $inc: { generation: 1 }, $set: {
          ownerHash, requestId, initializing: true, status: 'CLAIMED', expires: now() + assignmentTtlMs,
          previous: old?.ndrId ?? null, touched: false,
        } }, { session, returnDocument: 'after' });
        if (row && old) await pool.updateOne(key(old), { $set: { busy: true } }, { session });
        return row;
      });
    }
    const touch = row => pool.findOneAndUpdate({ ...key(row), initializing: true, touched: false, expires: { $gt: now() } },
      { $set: { touched: true } });
    async function finish(row, conversationId) {
      return serial(async session => {
        const pending = await pool.findOne({ ...key(row), initializing: true }, { session });
        if (!pending) return null;
        const ok = Boolean(conversationId && pending.touched && pending.expires > now());
        if (pending.previous) await pool.updateOne({ tenantId, ndrId: pending.previous, ownerHash: row.ownerHash },
          { $set: { busy: false, ...(ok && { current: false }) } }, { session });
        return pool.findOneAndUpdate(key(row), { $set: { initializing: false, current: ok,
          status: ok ? 'CLAIMED' : pending.touched ? 'RETIRED' : 'AVAILABLE', conversationId: ok ? conversationId : null } },
        { session, returnDocument: 'after' });
      });
    }
    async function expire() {
      for await (const row of pool.find({ tenantId, initializing: true, expires: { $lte: now() } })) await finish(row);
      await pool.updateMany({ tenantId, current: true, expires: { $lte: now() } }, [{ $set: { current: false,
        status: { $cond: [{ $eq: ['$status', 'CLAIMED'] }, 'RETIRED', '$status'] } } }]);
      for await (const row of pool.find({ tenantId, status: 'PENDING_RECONCILIATION' })) {
        const effect = await connection.db.collection('actions').findOne({ tenantId, awb: row.awb }, { sort: { createdAt: -1 } });
        if (['Verified', 'Failed', 'Requires human intervention'].includes(effect?.status)) {
          await pool.updateOne({ ...key(row), status: 'PENDING_RECONCILIATION' },
            { $set: { status: effect.status === 'Verified' ? 'COMPLETED' : 'RETIRED' } });
        }
      }
    }
    const begin = (ownerHash, conversationId) => pool.findOneAndUpdate({ ...live(ownerHash), conversationId,
      busy: { $ne: true } }, { $set: { busy: true, touched: true } });
    const end = (row, status) => pool.updateOne({ ...key(row), busy: true }, { $set: { busy: false, status } });
    const count = reasonCode => pool.countDocuments({ tenantId, reasonCode, status: 'AVAILABLE' });
    async function capacity() {
      const active = await pool.distinct('ownerHash', { tenantId, $or: [{ current: true }, { initializing: true }] });
      const available = {};
      for (const reason of reasons) available[reason] = await count(reason);
      return { limit: poolSize, occupied: active.length, available };
    }
    return { tenantId, current, materialize, claim, touch, finish, expire, begin, end, count, capacity };
  }
  return { scoped };
}
