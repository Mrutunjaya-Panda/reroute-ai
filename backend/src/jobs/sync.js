import { randomUUID } from 'node:crypto';
import { createNdrStore } from '../db/ndr.js';

export async function createSync({ connection, jobs, registration, tenantFor, now = Date.now }) {
  const store = await createNdrStore(connection, tenantFor);
  return ({ ndrScope, jobScope, credentialScope, inventory }) => {
    const db = store(ndrScope);
    if (tenantFor(jobScope, 'jobs', 'write') !== db.tenantId ||
        tenantFor(credentialScope, 'credentials', 'use') !== db.tenantId) throw new Error('Forbidden scope');

    const ref = (run, page) => `${run}:${page}`;
    async function enqueue(run, page, session) {
      const key = ref(run, page);
      if (!await jobs.enqueue(jobScope, {
        jobType: 'sync', deduplicationKey: key, payload: { ref: key }, dueAt: new Date(now()),
      }, { session })) throw new Error('Duplicate continuation');
    }

    function start() {
      const run = randomUUID();
      return connection.transaction(async session => {
        if (!await db.start(run, session)) return false;
        await enqueue(run, 1, session);
        return true;
      });
    }

    async function sync(job, { guard, signal }) {
      if (job.jobType !== 'sync' || job.tenantId !== db.tenantId) throw new Error('Invalid sync job');
      const current = await db.checkpoint();
      // A crash after commit but before runner acknowledgement may redeliver the old job.
      if (!current?.page || job.payload.ref !== ref(current.run, current.page)) return { action: 'complete' };
      const identity = await registration.reference(credentialScope);
      const result = await registration.dispatch(credentialScope, identity, {
        input: { operation: 'open', page: current.page }, signal,
      });
      if (!result.ok) return { action: 'retry' };
      await connection.transaction(async session => {
        if (!await guard(session)) throw new Error('Lost lease');
        await db.advance(current, result.data, session);
        await db.save(result.data.data, session);
        if (inventory && identity.isDemo && inventory.tenantId === db.tenantId) {
          await inventory.materialize(result.data.data, session);
        }
        if (result.data.next_page) await enqueue(current.run, result.data.next_page, session);
      });
      return { action: 'complete' };
    }

    async function refresh(awb, { deadlineMs, signal } = {}) {
      if (typeof awb !== 'string' || !/^[A-Za-z0-9_-]+$/.test(awb)) return false;
      const versions = await db.versions(awb);
      const identity = await registration.reference(credentialScope);
      const read = operation => registration.dispatch(credentialScope, identity, {
        input: { operation, awb }, deadlineMs, signal,
      });
      const lookup = await read('lookup');
      if (!lookup.ok) return false;
      const [event] = lookup.data.data;
      const shipment = await read('shipment');
      if (!shipment.ok) return false;
      const revision = versions.find(row => row.ndr_id === event.ndr_id)?.revision;
      try {
        await db.save([event], undefined, {
          condition: { revision: revision ?? { $exists: false } },
          fields: { status: event.status, shipmentStatus: shipment.data.status, optedOut: shipment.data.opted_out },
        });
        return true;
      } catch (error) {
        // A different AWB or concurrent refresh owns the unique event; never overwrite it.
        if (error.code === 11000) return false;
        throw new Error('Refresh unavailable');
      }
    }

    return { start, sync, refresh, checkpoint: () => db.checkpoint() };
  };
}
