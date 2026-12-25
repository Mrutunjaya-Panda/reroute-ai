import { z } from 'zod';
import { decideRetry } from '../tms/retry.js';

const outcome = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('complete') }),
  z.strictObject({ action: z.literal('continue'), dueAt: z.date() }),
  z.strictObject({ action: z.literal('retry'), dueAt: z.date().optional() }),
]);

// One trusted jobs/write scope per runner. Long handlers must await guard()
// before each unit of work; pass a session to fence transactional progress.
export function createRunner({ jobs, scope, handlers, eligible, record, limit = 10, now = Date.now, random = Math.random }) {
  z.number().int().min(1).max(100).parse(limit);
  if (typeof eligible !== 'function') throw new TypeError('Eligibility check required');
  const types = Object.keys(handlers);
  if (!types.length || types.some(key => typeof handlers[key] !== 'function')) throw new TypeError('Handlers required');
  const shutdown = new AbortController();
  const { signal } = shutdown;

  async function run(job) {
    let lost = false;
    let cancelled = false;
    async function guard(session) {
      if (lost || cancelled || signal.aborted) return false;
      const allowed = await eligible(job, { signal, session });
      if (signal.aborted) return false;
      if (allowed === false) {
        cancelled = true;
        return false;
      }
      if (allowed !== true) throw new Error('Eligibility unknown');
      lost = !await jobs.renew(scope, job, session);
      return !lost && !signal.aborted;
    }

    let result;
    try {
      if (await guard()) {
        result = outcome.parse(await handlers[job.jobType](job, { guard, signal }));
      }
    } catch {
      result = { action: 'retry' };
    }
    if (lost || signal.aborted) return null;
    if (cancelled) return jobs.cancel(scope, job);
    if (result.action === 'complete') return jobs.complete(scope, job);
    if (result.action === 'continue') return jobs.continueAt(scope, job, result.dueAt);

    const { notBeforeMs } = decideRetry({ method: 'GET', failure: { kind: 'network' },
      attempts: job.attempts, deadlineMs: Infinity, now, random });
    return jobs.retry(scope, job, new Date(Math.max(notBeforeMs, result.dueAt?.getTime() ?? 0)));
  }

  async function drain() {
    const counts = { claimed: 0, completed: 0, pending: 0, cancelled: 0, exhausted: 0, interrupted: 0 };
    try {
      while (!signal.aborted && counts.claimed < limit) {
        const job = await jobs.claim(scope, types);
        if (!job) break;
        counts.claimed++;
        const saved = job.status === 'exhausted' ? job : await run(job);
        if (!saved) {
          counts.interrupted++;
          break;
        }
        counts[saved.status]++;
      }
    } catch {
      // An uncertain database result is never counted as success. Recover by lease.
      counts.interrupted++;
    }
    await record?.(!counts.interrupted && !signal.aborted);
    return counts;
  }

  return Object.freeze({ start: drain, resume: drain, tick: drain, stop: () => shutdown.abort() });
}
