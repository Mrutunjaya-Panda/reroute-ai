---
phase: 3
plan: 9
wave: 4
depends_on: [2, 4, 5, 6, 7, 8]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/conversation/context.js, backend/src/conversation/orchestrator.js, backend/test/orchestrator-lifecycle.test.js, backend/test/orchestrator-workflows.test.js, backend/test/orchestrator-dispatch.test.js]
must_haves:
  truths:
    - Init resolves shipment/NDR context through injected shared TMS reads, reuses the active conversation for the same tenant/AWB/NDR with the same id and an empty messages array, and creates a new conversation for a new NDR id.
    - Persistent backend-owned workflows cover all five reasons × four languages, language choice/switch, structured capture, confirmation/repeat, correction, invalid re-ask and safe exits; model output never mutates state or calls TMS.
    - Explicit confirmation creates one stable action/confirmation id, revalidates policy immediately before a synchronous required TMS write, handles lost/uncertain outcomes truthfully, and replies only with current-turn ordered messages within the deadline.
  artifacts: [backend/src/conversation/context.js, backend/src/conversation/orchestrator.js, backend/test/orchestrator-lifecycle.test.js, backend/test/orchestrator-workflows.test.js, backend/test/orchestrator-dispatch.test.js]
  key_links:
    - context readTms callback will be wired by runtime through registration.dispatch/shared limiter; orchestrator uses encrypted store and dispatch facade only.
    - nlu/privacy/local/schema outputs feed state/policy decisions; templates and safety guard render/filter every reply; dispatch uses existing actions.confirm/idempotency.
---
# Plan 3.9: Conversation orchestrator core, lifecycle and workflows
## Objective
REQ-CONV-01, REQ-CONV-02, REQ-CONV-03, REQ-CONV-04, REQ-CONV-05, REQ-CONV-06, REQ-AI-01, REQ-POLICY-01, REQ-POLICY-02, REQ-POLICY-03, REQ-POLICY-04, REQ-WB-08, REQ-SAFE-03. Compose the state machine, runtime policies, strict NLU and durable store into a backend-owned conversation engine with synchronous confirmed TMS writes.
## Context
.gsd/SPEC.md §7.4–7.5, §9.4, §9.7; .gsd/DECISIONS.md D-002, D-007, D-010; .gsd/phases/3/RESEARCH.md Q1.1–1.3; plans 2, 4, 5, 6, 7, 8; backend/src/actions/dispatch.js; backend/src/tms/intent.js; backend/src/test/support/{mongo,upstream,tms}.js. Unit tests use synthetic context/TMS adapters and local disposable Mongo; never pilot data.
## Tasks
<task type="auto">
<name>Build TMS context loader, lifecycle init/reuse and serialized turn leasing</name>
<files>backend/src/conversation/context.js, backend/src/conversation/orchestrator.js, backend/test/orchestrator-lifecycle.test.js</files>
<action>Create context.js that takes an injected readTms({operation, awb, pincode, deadlineMs, signal}) and loads lookup then shipment through the shared limiter path; pick the relevant NDR event, validate one of the five reason codes, and return a minimal safe context {awb, ndrId, reasonCode, attemptedAt, attemptNo, preferredLanguage|null, brand, city|null, paymentMode, codAmount, optedOut, shipmentStatus} using synthetic shipment/lookup shapes. Reject unavailable/empty lookup with sanitized typed unavailable error; never log raw context. Implement createOrchestrator({ conversations, contextLoader, nlu, policies, templates, dispatch, version, now, deadlineMs, signal? }) with scoped conversation lifecycle: hash awb/ndr for active lookup, repeated init for same tenant+awb+active ndr returns same opaque conversation id with messages: [] and no duplicate greeting/reminder; a new ndr id creates a new UUID conversation; missing/unknown preferred language returns neutral language choice, known language returns reason-specific greeting. Persist encrypted context/state/messages; acquire the per-conversation turn lease and append customer message exactly once per processed turn; serialize concurrent requests, return only current-turn assistant messages in order, treat repeated identical text on different turns as new stateful input (use optional idempotency key only for transport duplicate, never text matching), and handle opted-out context as suppressed. Tests prove reuse/new-NDR, missing language, concurrent serialization, ordered turn-scoped arrays, restart reload and raw store leakage absence.
Steps: 1. Add context normalization/loading. 2. Implement init/create/reuse/lease/turn transaction boundaries. 3. Add lifecycle/concurrency/restart tests.
AVOID: held-in-memory-only conversations, text-based deduplication, arbitrary TMS body fields or logging context because lifecycle/state and privacy requirements are persistent and turn-scoped.
USE: the encrypted store and atomic lease from plan 2 plus injected TMS read because restarts/concurrency must not duplicate greeting or lose state.</action>
<verify>npm test -w backend -- orchestrator-lifecycle.test.js</verify>
<done>Lifecycle tests pass: shared context read, same-NDR reuse with messages: [], new-NDR creation, neutral language opening, concurrent turns serialized, restart persistence and no raw leak.</done>
</task>
<task type="auto">
<name>Implement five-reason multilingual workflows, capture, confirmation and safe exits</name>
<files>backend/src/conversation/orchestrator.js, backend/test/orchestrator-workflows.test.js</files>
<action>Wire all five reason workflows through state.js, local.js, privacy/nlu.js and policies: reason-appropriate greeting and permitted actions only; English/Hinglish/Hindi/Tamil and missing-language choice/mixed/switch; typed capture for reattempt date/slot, COD prepaid interest, refusal/RTO confirmation, address fields and STOP; repeat back captured values and require explicit confirmation; corrections update fields/reconfirm; invalid/incomplete/unserviceable/PIN-malformed input re-asks safely; ambiguous denial clarified once; COD pending wording; off-topic/abuse/safety guard exits with no mutation. NLU/model output only supplies a validated decision; state mutation happens through backend transition helpers, and no dispatch occurs pre-confirmation. Templates render all user-visible replies and safety.js post-validates every message. Tests run a 5-reason × 4-language matrix with deterministic and mocked-NLU cases, correction/invalid/city/PIN/serviceability cases, missing/mixed/switch language, provider spy proving sensitive/address/local turns make zero calls, and zero prohibited promises.
Steps: 1. Map per-reason transitions and offerings. 2. Integrate local/nlu decisions, capture and confirmation policy. 3. Add matrix, correction, language, privacy and safety tests.
AVOID: free-form model-authored customer replies, model-selected TMS operations, invented cities/dates or pre-confirmation writes because reply rendering and action authority stay deterministic/backend-owned.
USE: templates + safety post-check + policy validators because every reason/language must be consistent, truthful and safe.</action>
<verify>npm test -w backend -- orchestrator-workflows.test.js</verify>
<done>Workflow tests pass across 5×4 matrix and edge cases; corrections/invalid re-asks work; no write before confirmation; sensitive/address turns make zero provider calls; zero safety violations.</done>
</task>
<task type="auto">
<name>Integrate confirmation identity, synchronous TMS dispatch and deadline truthfulness</name>
<files>backend/src/conversation/orchestrator.js, backend/test/orchestrator-dispatch.test.js</files>
<action>On explicit confirmation of a fully validated draft, allocate a stable confirmationId scoped to conversation/action identity and use the bound credential version; immediately revalidate date/slot/address/PIN/COD/refusal policies at dispatch time. Call the existing dispatch seam synchronously with the remaining turn deadline and abort signal; propagate one deadline budget through queue wait, inference, validation and TMS; never defer required writes to background-only work. Record truthful pending/verified/failed/uncertain action state from returned {ok,status,actionId}; duplicate confirmation/retry returns the existing action result without a second effect; changed payload with a reused id is refused; deadline exhaustion returns typed EVAL_DEADLINE_EXCEEDED/EVAL_WRITE_UNRESOLVED (no false success/ack); conversational validation errors remain normal 200 re-ask outcomes. Tests use a TMS adapter spy/controllable clock for write-before-response, duplicate confirmation one POST, lost/uncertain response, retries bounded within budget, deadline exhaustion, correction/revalidation and no background-only action; assert only current-turn messages and sanitized errors.
Steps: 1. Allocate stable confirmation/search keys. 2. Invoke dispatch with remaining deadline/revalidation and map status. 3. Add duplicate/lost/deadline/call-count tests.
AVOID: random per-retry confirmation ids, returning success before dispatch, or spawning detached writes because one-effect idempotency and synchronous evaluator completion are mandatory.
USE: actions.confirm/dispatch from Phase 2 with stable id/version and injected clock because the store already enforces idempotency/read-back truth.</action>
<verify>npm test -w backend -- orchestrator-dispatch.test.js</verify>
<done>Dispatch tests pass: confirmed writes finish before reply within budget, duplicate confirmation causes one POST, uncertain/deadline outcomes are sanitized non-success and no background-only shortcut exists.</done>
</task>
## Must-Haves
- [ ] AC1/AC2/AC3/AC4/AC10/AC11: all five reasons/four languages, capture/confirmation/corrections, synchronous truthful writes and turn-scoped replies pass.
- [ ] AC3/AC8: privacy/local/address turns bypass provider; no raw PII/state leaks.
## Success Criteria
- [ ] All three orchestrator suites pass; plans 10–11 can add STOP/reminders/takeover and runtime wiring without changing authority boundaries.
