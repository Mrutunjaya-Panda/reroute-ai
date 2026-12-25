import { eligible } from './allocation.js';

// One outstanding reservation per tenant, including across midnight and process crashes.
export async function replenish({ connection, repo, reason, create, read, now = Date.now }) {
  const reservations = connection.db.collection('demoReservations');
  const _id = repo.tenantId;
  const day = Math.floor(now() / 86400000);
  await reservations.updateOne({ _id }, { $setOnInsert: { pending: false } }, { upsert: true });
  const reserved = await reservations.findOneAndUpdate({ _id, pending: false,
    $or: [{ day: { $ne: day } }, { count: { $lt: 5 } }] }, [{ $set: { pending: true, reason, day,
    count: { $cond: [{ $eq: ['$day', day] }, { $add: ['$count', 1] }, 1] } } }]);
  if (!reserved) return false;
  const result = await create(reason);
  if (!result.ok) return false;
  const { awb, ndr_id: ndrId } = result.data;
  await reservations.updateOne({ _id }, { $set: { awb, ndrId } });
  const { event, shipment } = await read(awb);
  if (!eligible({ awb, ndrId, reasonCode: reason }, event, shipment)) return false;
  await repo.materialize([event]);
  await reservations.updateOne({ _id }, { $set: { pending: false } });
  return true;
}
