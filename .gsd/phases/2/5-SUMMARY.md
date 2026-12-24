---
phase: 2
plan: 5
completed_at: 2026-12-24T22:16:00+05:30
---

# Recoverable jobs

## Results
2/2 tasks, 9/9 focused tests passed on the local disposable replica set. No external service calls.

| Task | Files | Confirmed commit | Verification |
| --- | --- | --- | --- |
| Tenant lease repository | `backend/src/db/jobs.js`, `backend/test/jobs.test.js` | 31c98c0 | `npm test -w backend -- jobs.test.js`: 4 passed |
| Bounded drain | `backend/src/jobs/runner.js`, `backend/test/runner.test.js` | 5c6ad7c | `npm test -w backend -- runner.test.js`: 5 passed |

Two independent clients produced one insert and one claim in synchronized races. A renewed lease blocked takeover until expiry. Generation 2 completed once; the stale worker recorded no completion. A closed client left running work recoverable. Ineligible work had zero dispatches, two failures exhausted a two-attempt job, and an expired final lease caused no extra dispatch. Transaction rollback left no claimable job.

## Integration notes
Initialize `createJobs().ensureIndexes()` before use and supply a trusted `jobs/write` scope. Payloads hold only `{ ref }`. Invoke `start`, `resume` or `tick` for a bounded drain. Handlers for `sync`, `retry`, `optOut` and `reconcile` return explicit complete, continue or retry actions. Long handlers must await `guard(session)` before each unit and stop on false; use the same transaction for fenced local progress. Successful continuation resets attempts but retains the generation. External idempotency and lifecycle wiring remain separate integration work.

## Deviations
None. Initial repository fixture lacked the required synthetic demo tenant; corrected before the passing rerun and commit.
