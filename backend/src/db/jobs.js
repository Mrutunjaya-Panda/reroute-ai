import { randomUUID } from 'node:crypto';
import { z } from 'zod';

const reference = z.string().regex(/^[\w:-]{1,160}$/);
const type = z.enum(['sync', 'retry', 'optOut', 'reconcile', 'reminder', 'handoff']);
const input = z.strictObject({
  jobType: type, deduplicationKey: reference, payload: z.strictObject({ ref: reference }),
  dueAt: z.date(), maxAttempts: z.number().int().min(1).max(5).default(5),
});
const lease = z.object({ _id: z.uuid(), owner: z.uuid(), generation: z.number().int().positive() });
const after = { returnDocument: 'after', includeResultMetadata: false };
const release = { leaseUntil: null, owner: null };

export function createJobs({ connection, tenantFor, now = Date.now, leaseMs = 30000 }) {
  const rows = connection.db.collection('jobs');
  z.number().int().positive().parse(leaseMs);
  const tenant = scope => tenantFor(scope, 'jobs', 'write');
  const date = () => z.date().parse(new Date(now()));
  const until = at => z.date().parse(new Date(at.getTime() + leaseMs));

  async function ensureIndexes() {
    await rows.createIndex({ tenantId: 1, jobType: 1, deduplicationKey: 1 }, { unique: true });
    await rows.createIndex({ tenantId: 1, status: 1, dueAt: 1 });
    await rows.createIndex({ tenantId: 1, status: 1, leaseUntil: 1 });
  }

  async function enqueue(scope, data, { session } = {}) {
    const tenantId = tenant(scope);
    const job = input.parse(data);
    const key = { tenantId, jobType: job.jobType, deduplicationKey: job.deduplicationKey };
    const at = date();
    const result = await rows.updateOne(key, { $setOnInsert: {
      ...job, tenantId, _id: randomUUID(), status: 'pending', attempts: 0, generation: 0,
      ...release, createdAt: at, updatedAt: at,
    } }, { upsert: true, session });
    return result.upsertedCount === 1;
  }

  // Expired final attempts become visible terminal records, never an extra dispatch.
  function claim(scope, types = type.options) {
    const at = date();
    const spent = { $gte: ['$attempts', '$maxAttempts'] };
    return rows.findOneAndUpdate({ tenantId: tenant(scope), jobType: { $in: z.array(type).parse(types) },
      $or: [{ status: 'pending', dueAt: { $lte: at } }, { status: 'running', leaseUntil: { $lte: at } }],
    }, [{ $set: {
      status: { $cond: [spent, 'exhausted', 'running'] }, updatedAt: at,
      attempts: { $cond: [spent, '$attempts', { $add: ['$attempts', 1] }] },
      generation: { $add: ['$generation', 1] }, owner: { $cond: [spent, null, randomUUID()] },
      leaseUntil: { $cond: [spent, null, until(at)] },
      errorCode: { $cond: [spent, 'LEASE_EXPIRED', null] },
    } }], { ...after, sort: { dueAt: 1 } });
  }

  function advance(scope, job, changes, session) {
    const at = date();
    return rows.findOneAndUpdate({ ...lease.parse(job), tenantId: tenant(scope),
      status: 'running', leaseUntil: { $gt: at },
    }, [{ $set: { updatedAt: at, ...changes(at) } }], { ...after, session });
  }

  async function cancelByRef(scope, ref, types = ['reminder', 'handoff']) {
    const tenantId = tenant(scope);
    const parsedRef = reference.parse(ref);
    const parsedTypes = z.array(type).parse(types);
    const pending = await rows.find({
      tenantId,
      jobType: { $in: parsedTypes },
      'payload.ref': parsedRef,
      status: 'pending',
    }).toArray();
    let cancelled = 0;
    const at = date();
    for (const row of pending) {
      const res = await rows.updateOne(
        { tenantId, _id: row._id, status: 'pending' },
        { $set: { status: 'cancelled', updatedAt: at } }
      );
      if (res.modifiedCount === 1) cancelled += 1;
    }
    return cancelled;
  }

  return Object.freeze({ ensureIndexes, enqueue, claim, cancelByRef, leaseMs,
    renew: (scope, job, session) => advance(scope, job, at => ({ leaseUntil: until(at) }), session),
    complete: (scope, job, session) => advance(scope, job, () => ({ ...release, status: 'completed' }), session),
    cancel: (scope, job) => advance(scope, job, () => ({ ...release, status: 'cancelled' })),
    // Successful checkpoints reset the failure budget, not the fencing generation.
    continueAt: (scope, job, dueAt, session) => advance(scope, job, () => ({
      ...release, status: 'pending', attempts: 0, dueAt: z.date().parse(dueAt),
    }), session),
    retry: (scope, job, dueAt) => advance(scope, job, () => ({
      ...release, dueAt: z.date().parse(dueAt), errorCode: 'HANDLER_FAILED',
      status: { $cond: [{ $gte: ['$attempts', '$maxAttempts'] }, 'exhausted', 'pending'] },
    })),
  });
}
