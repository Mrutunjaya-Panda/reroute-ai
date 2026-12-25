---
phase: 3
plan: 8
wave: 2
depends_on: [1, 2]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/db/jobs.js, backend/test/jobs.test.js, backend/test/runner.test.js]
must_haves:
  truths:
    - Durable jobs support reminder and handoff types with non-PII payloads limited to the existing { ref } conversation reference.
    - Scoped cancellation cancels only pending reminder/handoff jobs for one tenant and payload.ref; running jobs remain governed by runner eligibility/guard fences.
    - Repeated enqueue/cancel is idempotent and no extra job or customer send occurs for cancelled or mismatched refs.
  artifacts: [backend/src/db/jobs.js, backend/test/jobs.test.js, backend/test/runner.test.js]
  key_links:
    - orchestrator plan 10 enqueues reminder/handoff jobs and calls cancelByRef for replies, STOP, reminders and takeover.
    - runner eligibility callbacks re-check conversation state before handler delivery, using existing lease fencing.
---
# Plan 3.8: Reminder/handoff durable jobs and scoped cancellation
## Objective
REQ-POLICY-05, REQ-SAFE-04. Extend the Phase 2 durable job store so conversation automation can schedule, deduplicate and cancel one reminder/handoff flow per conversation without weakening tenant or lease isolation.
## Context
.gsd/SPEC.md §7.5, §9.6, §10.1; .gsd/DECISIONS.md D-007; backend/src/db/jobs.js; backend/src/jobs/runner.js; backend/test/{jobs,runner}.test.js. Reference clock injection only; no real-time waits.
## Tasks
<task type="auto">
<name>Extend job types and add scoped pending-job cancellation by reference</name>
<files>backend/src/db/jobs.js, backend/test/jobs.test.js</files>
<action>Extend the job type enum with reminder and handoff while keeping strict {ref} payload validation and no sensitive fields. Add cancelByRef(scope, ref, types = ['reminder','handoff']) that resolves the tenant via tenantFor, finds only pending jobs for { tenantId, jobType in allowed types, payload.ref: ref, status:'pending' }, and atomically cancels them through tenant-scoped updateOne filters/lease-safe fields without touching running/other-tenant/other-ref jobs. Return cancelled count; repeated cancellation returns 0. Preserve unique (tenantId, jobType, deduplicationKey) idempotency, claim/complete/retry/cancel semantics and bounded input validation. Tests enqueue reminder/handoff payloads with synthetic refs, assert deduplication, tenant/ref/type/status isolation, concurrent cancel behavior and raw job docs containing only ref (no message text/PII).
Steps: 1. Extend schema. 2. Implement scoped cancelByRef with boundary-safe filters. 3. Add idempotency/isolation tests.
AVOID: unscoped updateMany/model calls, arbitrary payload fields or cancelling running jobs because boundary tests and lease fencing require scoped, narrow DB operations.
USE: existing find/updateOne patterns with { tenantId, ... } filters because job cancellation must preserve cross-tenant isolation and runner leases.</action>
<verify>npm test -w backend -- jobs.test.js</verify>
<done>Job tests pass for reminder/handoff enqueue, dedupe, scoped pending cancellation, idempotent repeat and non-PII payload shape.</done>
</task>
<task type="auto">
<name>Verify runner eligibility and cancellation fencing for reminder/handoff handlers</name>
<files>backend/test/runner.test.js</files>
<action>Add controllable-clock runner tests for reminder/handoff handlers: a claimed reminder runs only while conversation eligibility/policy remains true and not cancelled; false eligibility cancels/aborts the job and invokes no delivery callback; a job cancelled by payload.ref while another conversation's job is pending cancels only that conversation; lease expiry/reclaim after downtime re-checks eligibility before send; handlers return complete/continue/retry shapes within existing contract. Use fake handler spies and synthetic refs only. Modify runner only if a gap is proven; otherwise keep production code stable and record validation evidence in the test.
Steps: 1. Add two-conversation reminder/handoff fixtures. 2. Assert cancellation and guard behavior. 3. Run jobs/runner suites.
AVOID: real timers/waits or handler sends before eligibility because deterministic clock and guard-before-delivery are explicit requirements.
USE: existing createJobs/createRunner with injected now and fake handlers because reuse of the Phase 2 runner is mandatory.</action>
<verify>npm test -w backend -- jobs.test.js runner.test.js</verify>
<done>Runner tests pass: eligibility false and scoped cancellation prevent delivery; reclaimed overdue jobs re-check state; other conversation jobs unaffected.</done>
</task>
## Must-Haves
- [ ] AC5/AC6: reminder/handoff jobs and by-ref cancellation exist with deterministic clock behavior; no stale job sends.
- [ ] REQ-POLICY-05/SAFE-04: job payloads remain ref-only and tenant/lease fences are preserved.
## Success Criteria
- [ ] Job and runner suites pass; boundaries still pass without new allowlist entries beyond the scoped db/jobs.js operations.
