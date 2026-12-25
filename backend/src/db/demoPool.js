export async function createDemoPool(connection, tenantFor) {
  const pool = connection.db.collection('demoPool');
  await pool.createIndex({ tenantId: 1, ndrId: 1 }, { unique: true });
  await pool.createIndex({ tenantId: 1, awb: 1 }, { unique: true });

  function scoped(scope) {
    const tenantId = tenantFor(scope, 'demoPool', 'write');

    async function materialize(events = []) {
      let inserted = 0;
      for (const ev of events) {
        if (!ev?.awb || !ev?.ndrId || !ev?.reasonCode || ev.optedOut) continue;
        const res = await pool.updateOne(
          { tenantId, ndrId: ev.ndrId },
          {
            $setOnInsert: {
              tenantId,
              ndrId: ev.ndrId,
              awb: ev.awb,
              reasonCode: ev.reasonCode,
              status: 'AVAILABLE',
              generation: 0,
              ownerHash: null,
              touched: false,
            },
          },
          { upsert: true }
        );
        if (res.upsertedCount === 1) inserted += 1;
      }
      return inserted;
    }

    async function claim({ ownerHash, reasonCode = null, excludeAwbs = [], maxActive = 10 } = {}) {
      const activeCount = await pool.countDocuments({ tenantId, status: 'CLAIMED' });
      if (activeCount >= maxActive) return null;

      const filter = {
        tenantId,
        status: 'AVAILABLE',
        ...(reasonCode ? { reasonCode } : {}),
        ...(excludeAwbs.length > 0 ? { awb: { $nin: excludeAwbs } } : {}),
      };
      const doc = await pool.findOneAndUpdate(
        filter,
        { $set: { status: 'CLAIMED', ownerHash }, $inc: { generation: 1 } },
        { returnDocument: 'after' }
      );
      return doc ?? null;
    }

    async function complete(ndrId, generation) {
      const res = await pool.updateOne(
        { tenantId, ndrId, generation, status: 'CLAIMED' },
        { $set: { status: 'COMPLETED' } }
      );
      return res.modifiedCount === 1;
    }

    return Object.freeze({ materialize, claim, complete });
  }

  return Object.freeze({ scoped });
}
