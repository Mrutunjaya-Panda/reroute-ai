import { z } from 'zod';

export async function createTimeline({ connection, tenantFor, now = Date.now }) {
  const events = connection.db.collection('action_timeline');
  const heads = connection.db.collection('action_heads');
  await events.createIndex({ tenantId: 1, awb: 1, sequence: 1 }, { unique: true });

  async function append(session, row, reason) {
    if (!session?.inTransaction()) throw new Error('Transaction required');
    const { tenantId, awb, operation, status, attempts } = row;
    const head = await heads.findOneAndUpdate({ tenantId, awb }, { $inc: { sequence: 1 } },
      { session, returnDocument: 'after' });
    await events.insertOne({ tenantId, awb, actionId: row._id, sequence: head.sequence,
      operation, status, attempts, reason, at: new Date(now()) }, { session });
  }

  async function list(scope, awb) {
    const tenantId = tenantFor(scope, 'timeline', 'read');
    z.string().regex(/^[\w-]+$/).parse(awb);
    const rows = await events.find({ tenantId, awb }).sort({ sequence: 1 }).toArray();
    return rows.map(({ sequence, operation, status, attempts, reason, at }) => ({
      sequence, operation, status, attempts, reason, at: at.toISOString(), verified: status === 'Verified',
    }));
  }
  return Object.freeze({ append, list });
}
