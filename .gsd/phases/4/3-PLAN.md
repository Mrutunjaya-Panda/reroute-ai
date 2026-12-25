---
phase: 4
plan: 3
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/src/db/conversations.js, backend/src/db/jobs.js, backend/src/conversation/orchestrator.js, backend/src/actions/dispatch.js, backend/test/handoff.test.js, backend/test/channel.test.js]
must_haves:
  truths: [Channel isolation, Takeover stops automation durably]
  artifacts: [backend/src/conversation/orchestrator.js]
---
# Plan 4.3: Shared conversation safety
## Objective
REQ-CHAT-06, REQ-OPS-03, REQ-SAFE-05: preserve official behavior and make handoff authoritative.
## Context
1-PLAN.md rules, .gsd/SPEC.md §§7.4–7.5, .gsd/DECISIONS.md D-010, backend/src/runtime.js, backend/src/conversation/state.js, backend/src/jobs/runner.js.
## Tasks
<task type="auto">
<name>Partition conversation identity and version reads</name>
<files>backend/src/db/conversations.js, backend/src/conversation/orchestrator.js, backend/test/channel.test.js</files>
<action>Persist server-derived source and allocation generation; bind create, active reuse, resolve and history to tenant/source and demo generation. Preserve official repeated init and opaque IDs; reject ambiguous legacy records rather than leak. Provide ordered encrypted history, monotonic revision and safe structured decision/contact timestamps for projections. Test same shipment across generations, official-vs-demo lookup and replay.</action>
<verify>npm test -w backend -- channel.test.js conversation-store.test.js orchestrator-core.test.js</verify>
<done>No cross-source resolution or history reuse; repeated authorized init stable.</done>
</task>
<task type="auto">
<name>Fence sends and scheduled handoff</name>
<files>backend/src/db/conversations.js, backend/src/db/jobs.js, backend/src/conversation/orchestrator.js, backend/src/actions/dispatch.js, backend/test/handoff.test.js</files>
<action>Atomically persist takeover owner/revision and cancel pending or leased reminder/handoff jobs; use transaction-aware cancelByRef and correct jobs scope (not conversation scope). Fence stale turns, reminder publication and new automation immediately before dispatch/commit; reconcile already-dispatched effects and mandatory opt-outs, never pretend rollback. Implement durable overdue handoff handler, no late reminder. Race blocked NLU, leased send, worker restart, duplicate claims and STOP.</action>
<verify>npm test -w backend -- handoff.test.js jobs.test.js races.test.js dispatch.test.js</verify>
<done>Zero automated sends after handoff; stale leases cannot revive jobs; recovery still records real effects.</done>
</task>
<task type="auto">
<name>Keep conversation open to humans</name>
<files>backend/src/conversation/orchestrator.js, backend/src/db/conversations.js, backend/test/handoff.test.js</files>
<action>Replace early takeover discard with durable customer append, no automated reply or model call; prioritize STOP and cancellation even during handoff. Require confirmed owner for separate operator append, enforce safety/opt-out, idempotent submission IDs, no implicit resume. Preserve evaluator turn-only suppression semantics.</action>
<verify>npm test -w backend -- handoff.test.js policy-stop.test.js eval-contract.test.js</verify>
<done>Customer and owner messages each appear once in order; non-owner and suppressed sends fail.</done>
</task>
## Must-Haves
- [ ] Handoff survives restart and concurrent delayed jobs.
## Success Criteria
- [ ] Official and human paths pass focused regressions.
