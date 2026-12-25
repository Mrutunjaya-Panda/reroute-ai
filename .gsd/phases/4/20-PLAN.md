---
phase: 4
plan: 20
wave: 2
depends_on: [19]
gap_closure: true
---
# Plan 4.20: Restore the owned shared-engine path
## Objective
Close R3–7 and handoff prerequisites for R8.
## Context
VERIFICATION.md B/C; inherit plans 2–4, 7, 10–11 file scopes, checks and safety rules. No production or external calls.
## Tasks
<task type="auto">
<name>Make allocation and maintenance safe</name>
<files>backend/src/db/demoPool.js, backend/src/demo/allocation.js, backend/src/demo/replenish.js, backend/src/jobs/demo.js, backend/src/browser/limits.js, backend/test/demoPool.test.js, backend/test/demoMaintenance.test.js</files>
<action>Apply plans 2 and 4: eligible sync first, transactional limits and generation/owner fences, lifecycle quarantine, safe expiry and distinct restart. Reserve bounded replenishment durably, isolate evaluator budgets.</action>
<verify>npm test -w backend -- demoPool.test.js demoMaintenance.test.js</verify>
<done>20+ concurrent claims on disposable replica set, no duplicates or cap violations; unsafe rows never reused; crash cannot repeat creation.</done>
</task>
<task type="auto">
<name>Fence automation and retain human conversation</name>
<files>backend/src/db/conversations.js, backend/src/conversation/orchestrator.js, backend/src/db/jobs.js, backend/src/actions/dispatch.js, backend/test/channel.test.js, backend/test/handoff.test.js</files>
<action>Implement plan 3 partitioning, revisions, takeover cancellation and final atomic send guards including leased jobs. Preserve reconciliation and ordered owner/customer messaging.</action>
<verify>npm test -w backend -- channel.test.js handoff.test.js races.test.js</verify>
<done>No history reuse, late automated sends or duplicate human messages.</done>
</task>
<task type="auto">
<name>Compose real browser services</name>
<files>backend/src/runtime.js, backend/src/server.js, backend/src/browser/services.js, backend/src/routes/chat.js, backend/test/browserRuntime.test.js, backend/test/chatApi.test.js</files>
<action>Bind demo-only registration, scoped reads and mutations, limits, real scheduled handlers and shared dispatch using injected test transport. Validate owner on every operation.</action>
<verify>npm test -w backend -- browserRuntime.test.js chatApi.test.js eval-contract.test.js</verify>
<done>All five reasons work, denial preserves active chat, one confirmed synthetic action and no false success. External proof remains gated.</done>
</task>
## Must-Haves
- [ ] No evaluator budget or cross-session access.
## Success Criteria
- [ ] Mongo, dispatch and scheduler evidence recorded.
