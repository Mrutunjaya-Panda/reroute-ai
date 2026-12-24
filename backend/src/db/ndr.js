export async function createNdrStore(connection, tenantFor) {
  const events = connection.db.collection('ndrEvents');
  const checkpoints = connection.db.collection('ndrSync');
  await events.createIndex({ tenantId: 1, ndr_id: 1 }, { unique: true });
  await events.createIndex({ tenantId: 1, awb: 1 });

  return scope => {
    const tenantId = tenantFor(scope, 'ndr', 'write');
    const filter = { _id: tenantId };
    const checkpoint = session => checkpoints.findOne(filter, { session });

    async function start(run, session) {
      const current = await checkpoint(session);
      if (current?.page) return false;
      await checkpoints.updateOne(filter, { $set: { run, page: 1, total: null } }, { session, upsert: true });
      return true;
    }

    async function advance({ run, page, total }, response, session) {
      if (total !== null && total !== response.total) throw new Error('Inconsistent page total');
      const changed = await checkpoints.updateOne({ ...filter, run, page, total }, {
        $set: { page: response.next_page, total: response.total },
      }, { session });
      if (!changed.modifiedCount) throw new Error('Stale page');
    }

    async function save(rows, session, refresh) {
      if (!rows.length) return;
      // Bulk lists describe open events, not current shipment or local workflow state.
      // Never reopen an already refreshed/resolved event on repeat import.
      await events.bulkWrite(rows.map(({ ndr_id, awb, reason_code, attempted_at, attempt_no }) => ({
        updateOne: {
          filter: { tenantId, ndr_id, awb, ...refresh?.condition }, upsert: true,
          update: {
            $setOnInsert: { reason_code, attempted_at, attempt_no, ...(!refresh && { status: 'open' }) },
            ...(refresh && { $set: refresh.fields, $inc: { revision: 1 } }),
          },
        },
      })), { session });
    }

    return { tenantId, checkpoint, start, advance, save,
      versions: awb => events.find({ tenantId, awb }, { projection: { revision: 1, ndr_id: 1 } }).toArray() };
  };
}
