---
phase: 3
plan: 11
wave: 6
depends_on: [2, 6, 8, 9, 10]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/runtime.js, backend/src/server.js, backend/test/runtime.test.js, backend/test/runtime-conversation.test.js, backend/test/boundaries.test.js, backend/test/server-lifecycle.test.js]
must_haves:
  truths:
    - Runtime composes the encrypted conversation store, deterministic-first NLU, policies and orchestrator, exposes exactly consoleMiddleware/demoMiddleware/evaluator/conversation/stop, and preserves the existing tenant facade keys and single-export source invariants.
    - Top-level conversation start/message require no operator session, use shared registration/TMS reads and dispatch, honor the configured 25-second turn budget with injected clock, and never expose or log the evaluator key or raw context.
    - Bound runtime internals include the tenant conversation engine and runner handlers for reminder and handoff alongside sync/retry/reconcile/optOut, while server passes validated TMS, Gemini, conversation and eval-budget settings separately.
  artifacts: [backend/src/runtime.js, backend/src/server.js, backend/test/runtime.test.js, backend/test/runtime-conversation.test.js, backend/test/boundaries.test.js, backend/test/server-lifecycle.test.js]
  key_links:
    - runtime resolves evaluator identity through registration.evaluator, loads context through scoped registration.dispatch and routes confirmed actions through Phase 2 dispatch.
    - Plan 12 evaluator routes call runtime.conversation.start and runtime.conversation.message without cookies; server wiring is tested with an injected runtime factory.
---
# Plan 3.11: Runtime conversation composition and server wiring
## Objective
REQ-CONV-01, REQ-CONV-06, REQ-AI-01, REQ-AI-04, REQ-POLICY-05, REQ-WB-08, REQ-AUTH-05, REQ-EVAL-03. Wire the shared conversation engine into the existing runtime and pass the separated validated configuration from the server without weakening Phase 1/2 security or lifecycle behavior.
## Context
.gsd/SPEC.md §7.4–7.5, §9.4, §9.6–9.7; .gsd/DECISIONS.md D-006, D-007, D-010 and Phase 3; .gsd/phases/3/RESEARCH.md Q1.1, Q1.4, open items 7–9; backend/src/runtime.js; backend/src/server.js; backend/src/security/registration.js; backend/src/actions/dispatch.js; backend/test/{runtime,boundaries,server-lifecycle}.test.js; plans 2, 4, 5, 6, 7, 8, 9, 10.
## Tasks
<task type="auto">
<name>Compose tenant-bound conversation and reminder/handoff services in runtime</name>
<files>backend/src/runtime.js, backend/test/runtime.test.js, backend/test/runtime-conversation.test.js, backend/test/boundaries.test.js</files>
<action>Extend createRuntime options with safe-defaulted trusted dependencies: now = Date.now, wait, autoDrain = true, gemini, conversation config, evalTurnBudgetMs, and optional brand registry; never read process.env inside runtime. When omitted, use the validated defaults from plans 1 and 5/6 (Gemini disabled, 10-minute/10-minute conversation delays, 25000 ms eval budget); reject an out-of-range explicit evalTurnBudgetMs with a sanitized startup error. Instantiate the encrypted conversation store/crypto from plan 2, use usage/privacy/local/schema/nlu from plans 5–6, policy modules from plan 7 and createOrchestrator from plans 9–10. Thread injected now/wait through jobs, actions, dispatch, runner and orchestrator; pass autoDrain=false to skip the periodic interval, initial wake and reconnected subscription while keeping stop idempotent. Keep runtime.js exactly one export and retain the required registration.evaluator and boundary.authentication/authorize source strings. Extend bind(tenantId) to construct a tenant-bound orchestrator with a readTms function that calls registration.dispatch with the tenant credential scope for lookup then shipment (bounded by the remaining deadline/signal, sharing the existing limiter) and with the existing tenant-bound dispatch/stable confirmation/version seam; keep the public facade exactly {version, refresh, startSync, dispatch, history}. Extend runner handlers to {sync, retry, reconcile, optOut, reminder, handoff} using the orchestrator's guarded job handlers, existing eligible/fencing rules and injected clock. Return Object.freeze with exactly keys evaluator, consoleMiddleware, demoMiddleware, conversation and stop. Implement top-level conversation.start({awb,tmsApiKey,idempotencyKey,deadlineMs,signal}) that verifies/registers the evaluator through the existing registration.evaluator path bounded by the turn deadline, binds its tenant, initializes/loads context and returns {conversation_id,messages}; implement conversation.message({conversationId,text,idempotencyKey,deadlineMs,signal}) that resolves only tenantId through the store's narrow resolve, binds that tenant and returns {messages} with no cookie/session dependency. Cap each call at min(explicit deadline, now()+evalTurnBudgetMs), pass remaining time to verification, context reads, inference and synchronous TMS writes, and surface only typed sanitized codes INVALID_REQUEST, EVAL_AUTH_FAILED, NOT_FOUND, EVAL_WRITE_UNRESOLVED, EVAL_DEADLINE_EXCEEDED or EVAL_UNAVAILABLE. Update runtime/boundaries expectations for five runtime keys; add runtime-conversation tests with synthetic Mongo/TMS using autoDrain=false that cover evaluator start and opaque message flow without sessions, repeated start/new NDR, new runtime instance reuse from encrypted store, shared-limiter read/write path, 25-second budget propagation/exhaustion, missing key never reaching storage/TMS, no key/raw PII in logs/errors and defined/definitional stop cleanup.
Steps: 1. Add options/default composition. 2. Bind conversation/context and reminder/handoff runner handlers. 3. Add top-level service and finish tests.
AVOID: duplicating TMS transport, creating conversations without verified evaluator auth, exposing tenant IDs in responses, or adding extra runtime/facade keys because boundary and contract tests assert exact surfaces.
USE: existing registration/scoped dispatch, encrypted store, orchestrator and job runner because Phase 3 must reuse Phase 2 isolation, limiter, idempotency and lease guarantees.</action>
<verify>npm test -w backend -- runtime.test.js runtime-conversation.test.js boundaries.test.js</verify>
<done>Runtime, conversation-wiring and boundary tests pass: five runtime keys, unchanged facade keys, session-free turn-scoped start/message, restart reuse, deadline/key/leak assertions and exact source invariants.</done>
</task>
<task type="auto">
<name>Wire separated validated configuration from server to runtime</name>
<files>backend/src/server.js, backend/test/server-lifecycle.test.js</files>
<action>Update startServer to call createRuntime with config.tms plus separate gemini: config.gemini, conversation: config.conversation, evalTurnBudgetMs: config.EVAL_TURN_BUDGET_MS and logger, preserving the enabled-runtime-only startup branch, db connect/cleanup and shutdown behavior. Add an injectable runtimeFactory = createRuntime parameter for trusted tests only; never expose it through HTTP or env. Extend server-lifecycle tests with a fake runtime factory returning a minimal runtime with stop, a valid synthetic TMS-enabled env and fake db so the factory argument capture proves all four validated values arrive separately, no process.env secret is echoed, appFactory receives that runtime, runtime is not created when TMS is disabled, and shutdown calls stop. Keep existing startup error/log/shutdown assertions green and logs sanitized.
Steps: 1. Pass separate config values and injection seam. 2. Add argument-capture/disabled/cleanup tests. 3. Run lifecycle and config-adjacent tests.
AVOID: passing the whole config object as the TMS config, reading hidden properties inside runtime, or logging credentials because runtime expects the validated TMS shape and Phase 1 server tests guard leakage.
USE: the existing loader result hidden properties with explicit property reads because they are intentionally non-enumerable and never serialized.</action>
<verify>npm test -w backend -- server-lifecycle.test.js runtime.test.js</verify>
<done>Server tests pass: enabled startup passes tms/gemini/conversation/evalTurnBudgetMs separately, disabled startup creates no runtime, logs stay sanitized and shutdown still completes.</done>
</task>
## Must-Haves
- [ ] AC1/AC5/AC10/AC13: conversation service and exact runtime surfaces pass, including session independence, restart reuse and deadline-bound writes.
- [ ] AC8: evaluator-key verification and missing-key handling remain sanitized with zero client secret echo.
- [ ] REQ-AI-01/04, REQ-AUTH-05, REQ-EVAL-03, REQ-WB-08: shared limiter/dispatch seam and deadline budget are wired.
## Success Criteria
- [ ] Runtime, conversation-wiring, boundary and server-lifecycle suites pass; existing Phase 1/2 runtime behaviors remain compatible.
