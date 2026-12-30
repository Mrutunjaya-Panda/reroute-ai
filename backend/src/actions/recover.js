// The confirmation transaction already created the job. Keep that same job for
// backoff and reconciliation so crashes cannot lose a handoff between queues.
export function createRecovery({ process, inspect, now, config, reconcile }) {
  async function recover(job, { guard, signal }) {
    const actionId = job.payload.ref;
    const deadlineMs = now() + config.callerBudgetMs;
    const final = job.attempts >= job.maxAttempts;
    if (!await guard()) return { action: 'retry' };
    const before = await inspect(actionId);
    if (before?.leaseUntil > new Date(now()) && !['Verified', 'Failed', 'Requires human intervention'].includes(before.status)) {
      return { action: 'continue', dueAt: before.leaseUntil };
    }
    await process(actionId, { deadlineMs, signal, guard, final });
    const row = await inspect(actionId);
    if (!row || ['Verified', 'Failed', 'Requires human intervention'].includes(row.status)) {
      if (row?.link && reconcile && !await reconcile(row)) {
        return {action:'continue',dueAt:new Date(now()+1000)};
      }
      return { action: 'complete' };
    }
    const dueAt = new Date(Math.max(+row.leaseUntil || 0, +row.dueAt || 0, now()));
    // Waiting for admission or another owner is not itself a failed reconciliation.
    if (row.dueAt > new Date(now())) return { action: 'continue', dueAt };
    return { action: 'retry', dueAt };
  }
  return Object.freeze({ retry: recover, reconcile: recover, optOut: recover });
}
