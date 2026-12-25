---
phase: 4
plan: 4
wave: 2
depends_on: [1, 2, 3]
gap_closure: false
autonomous: true
files_modified: [backend/src/tms/adapter.js, backend/src/tms/contracts.js, backend/src/security/registration.js, backend/src/demo/replenish.js, backend/src/db/jobs.js, backend/src/jobs/demo.js, backend/src/jobs/sync.js, backend/test/demoMaintenance.test.js]
must_haves:
  truths: [Existing supply first, No blind replenishment retries]
  artifacts: [backend/src/jobs/demo.js]
---
# Plan 4.4: Bounded supply jobs
## Objective
REQ-CHAT-03/05: maintain demo availability without spending evaluator quota.
## Context
1-PLAN.md rules, .gsd/SPEC.md §§9.5–9.8, .gsd/RESEARCH.md §2.1 and U-06, docs/tms-contract-notes.md, backend/src/tms/scheduler.js.
## Tasks
<task type="auto">
<name>Constrain sandbox creation</name>
<files>backend/src/tms/adapter.js, backend/src/tms/contracts.js, backend/src/security/registration.js, backend/src/demo/replenish.js, backend/test/demoMaintenance.test.js</files>
<action>Implement private demo-worker-only POST /v1/sandbox/ndr via fixed-host adapter and existing budget. Use verified synthetic schema only, disabled by default, durable single-flight creation reservation before request. Validate targeted read-back before import. Unknown outcome freezes reservation for reconciliation, never infer upstream idempotency or blindly repost. Reject evaluator credentials. Use injected HTTP tests.</action>
<verify>npm test -w backend -- demoMaintenance.test.js adapter.test.js registration.test.js</verify>
<done>Duplicate workers, timeout and crash produce at most one POST per reservation; no unverified row available.</done>
</task>
<task type="auto">
<name>Schedule inventory and expiry</name>
<files>backend/src/db/jobs.js, backend/src/jobs/demo.js, backend/src/jobs/sync.js, backend/test/demoMaintenance.test.js</files>
<action>Extend durable job types/handlers and checkpointed sync to project inventory, expire safely, refresh pending reconciliation and replenish only after traversing existing inventory (2,000 first), under per-reason low-water and hard batch/day caps. Preserve leases, restart dedupe, Retry-After, 14/min background and 28/min total per key. Test partial sync, restart, exhaustion, rate denial and evaluator headroom with simulated time.</action>
<verify>npm test -w backend -- demoMaintenance.test.js sync.test.js budget.test.js</verify>
<done>Zero creates on partial/adequate inventory; limits hold across workers; no evaluator budget consumed.</done>
</task>
## Must-Haves
- [ ] Maintenance is durable and demo-only, not a public create route.
## Success Criteria
- [ ] All focused suites pass offline.
