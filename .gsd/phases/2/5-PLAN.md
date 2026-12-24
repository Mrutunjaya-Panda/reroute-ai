---
phase: 2
plan: 5
wave: 2
depends_on: [1, 3]
gap_closure: false
autonomous: true
files_modified: [backend/src/db/jobs.js, backend/src/jobs/runner.js, backend/test/jobs.test.js, backend/test/runner.test.js]
must_haves:
  truths: [Only current lease owners advance durable jobs]
  artifacts: [backend/src/jobs/runner.js]
---
# Plan 2.5: Recoverable jobs
## Objective
REQ-WB-03, REQ-AUTH-04, REQ-EVAL-02. Recover scoped work after interruption.
## Context
.gsd/SPEC.md §9.6; .gsd/DECISIONS.md D006–7 and Phase 2; plans 1/3. Real disposable Mongo, injected handlers, no network beyond local DB.
## Tasks
<task type="auto">
<name>Lease repository — high / strong reasoning</name>
<files>backend/src/db/jobs.js, backend/test/jobs.test.js</files>
<action>Implement SPEC job fields, UTC due/status indexes, unique tenant/type/dedupe, reference-only payloads, session-aware enqueue and conditional claim of due/expired work. Fence renewal, completion and retry with owner generation, expiry and tenant; count attempts atomically and surface exhaustion, including expired last attempts.</action>
<verify>npm test -w backend -- jobs.test.js</verify>
<done>Barrier-synchronized independent connections race inserts and claims; one winner, stale completion rejected after reclaim, foreign jobs untouched.</done>
</task>
<task type="auto">
<name>Bounded drain — high / strong reasoning</name>
<files>backend/src/jobs/runner.js, backend/test/runner.test.js</files>
<action>Drain per trusted tenant on startup/resume and bounded ticks. Inject handlers for sync, retry, opt-out and reconciliation; recheck eligibility and renew or stop on lease loss. Persist next due/backoff, separate continuation from failures, sanitize errors, bound retries, handle shutdown and DB interruption without marking success. No in-memory-only queue or customer sends.</action>
<verify>npm test -w backend -- runner.test.js</verify>
<done>Overlapping drains, interrupted client, fresh runner after expiry, cancelled work, overdue and exhausted jobs show expected durable transitions and handler counts.</done>
</task>
## Must-Haves
- [ ] AC5/7: stale and duplicate workers cannot commit progress.
## Success Criteria
- [ ] Both checks green; retain sanitized lease and contention counts.
