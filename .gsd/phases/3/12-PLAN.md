---
phase: 3
plan: 12
wave: 7
depends_on: [1, 11]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/routes/eval.js, backend/src/app.js, backend/src/middleware/errorHandler.js, backend/src/middleware/requestLogger.js, backend/src/utils/logger.js, backend/test/eval-contract.test.js, backend/test/eval-errors.test.js, backend/test/logger.test.js, docs/evaluator-contract.md]
must_haves:
  truths:
    - Exactly two env-gated evaluator routes exist at the approved paths and methods, require no UI/operator session, and return only current-turn ordered messages plus conversation_id only on init.
    - Malformed/oversized HTTP input, invalid auth, unknown/invalid conversation ids, unresolved required writes, deadlines and infrastructure errors map to the approved sanitized error envelope without stack traces, secrets or false success.
    - Evaluator request bodies, keys, cookies, query strings and raw conversation ids never enter logs; structured logger allowlists cover reviewed AI/conversation events and normalized evaluator paths only.
  artifacts: [backend/src/routes/eval.js, backend/src/app.js, backend/src/middleware/errorHandler.js, backend/src/middleware/requestLogger.js, backend/src/utils/logger.js, backend/test/eval-contract.test.js, backend/test/eval-errors.test.js, docs/evaluator-contract.md]
  key_links:
    - routes/eval.js validates HTTP input then delegates exclusively to runtime.conversation.start/message from plan 11.
    - errorHandler, requestLogger and logger share the sanitized public error map and normalized path allowlist so no raw path, body or credential is logged.
---
# Plan 3.12: Evaluator HTTP contract, centralized errors and sanitized logging
## Objective
REQ-CONV-05, REQ-AUTH-05, REQ-EVAL-03, REQ-ENG-06. Expose the exact D-010 evaluator contract over the shared runtime, add centralized typed error mapping and extend the sanitized logger/request logger without weakening Phase 1/2 privacy guarantees.
## Context
.gsd/SPEC.md §7.4, §9.10–9.11; .gsd/DECISIONS.md D-010 and Phase 3 decisions; .gsd/phases/3/RESEARCH.md Q1.1, Q1.4, Q2.1; backend/src/{app,middleware/errorHandler,middleware/requestLogger,utils/logger}.js; backend/test/{privacy,logger,boundaries}.test.js; plans 1, 11. HTTP error shapes are documented assumptions; no live evaluator exists.
## Tasks
<task type="auto">
<name>Implement env-gated evaluator router with exact contract and typed error mapping</name>
<files>backend/src/routes/eval.js, backend/src/app.js, backend/src/middleware/errorHandler.js, backend/test/eval-contract.test.js</files>
<action>Create backend/src/routes/eval.js exporting createEvalRouter({ runtime }) mounted by createApp at /api/eval only when config.EVAL_ROUTES_ENABLED is true, before static fallback and notFound. Define POST /conversations and POST /conversations/:id/messages with a router-local bounded JSON parser of 16kb, strict true, application/json only; do not add a global JSON parser so generic-route malformed JSON remains 500. Validate requests with strict Zod/manual schemas: init requires nonempty bounded string awb and tms_api_key plus optional idempotency_key; message requires nonempty bounded text plus optional idempotency_key; reject missing/wrong/null/array/blank/oversized/unknown fields with 400 INVALID_REQUEST. Normalize parser syntax/charset errors to the same 400 and body-too-large to 413 PAYLOAD_TOO_LARGE through sanitized errors, never exposing parser messages or body text. Delegate success paths only to runtime.conversation.start({awb,tmsApiKey,idempotencyKey}) and runtime.conversation.message({conversationId,text,idempotencyKey}); if runtime is absent while enabled, throw 503 EVAL_UNAVAILABLE. Map results to exact success bodies: init returns only {conversation_id: opaque string, messages:[{text}]}; messages returns only {messages:[{text}]}; arrays stay ordered and may be empty, preserving HTTP 200 for processed conversational turns including corrections and suppression. Do not read cookies, sessions or Authorization for evaluator access and do not set cookies. Catch thrown runtime codes and map through next to centralized errorHandler: INVALID_REQUEST 400, EVAL_AUTH_FAILED 401 EVAL_AUTH_FAILED, NOT_FOUND 404, EVAL_WRITE_UNRESOLVED 503, EVAL_UNAVAILABLE 503, EVAL_DEADLINE_EXCEEDED 504, otherwise generic 500. Refactor errorHandler from status-only lookup to an exact code+message+status public map including existing NOT_FOUND and NOT_READY plus the approved evaluator codes, only exposing when err.expose is true and both code and message match exactly; all other errors stay 500 INTERNAL_ERROR and no stack/message is logged or returned. Contract tests with an injected fake runtime prove paths, methods, exact success keys, multi-message ordering, empty arrays, optional idempotency key pass-through, flag-off 404, malformed/missing/unknown-field 400, >16kb 413, no session/cookie requirement, and 401/404/503/504/500 mappings with no false success.
Steps: 1. Add strict router and parser error mapping. 2. Mount via app flag and update centralized error map. 3. Add fake-runtime contract and status/body-shape tests.
AVOID: cumulative transcript responses, success metadata, top-level JSON parsing, cookie/session checks, or mutating runtime errors into 200 because the external contract and leakage tests assert exact minimal shapes.
USE: zod/validated strict parsing and the existing error middleware because malformed HTTP must stay distinct from conversational business validation.</action>
<verify>npm test -w backend -- eval-contract.test.js privacy.test.js</verify>
<done>Route contract tests pass: exact paths/methods/schemas, flag gating, parser bounds, no cookie/session need, sanitized status mapping and legacy privacy malformed-JSON 500 preserved.</done>
</task>
<task type="auto">
<name>Extend sanitized logger, path normalization and evaluator leakage tests</name>
<files>backend/src/utils/logger.js, backend/src/middleware/requestLogger.js, backend/src/middleware/errorHandler.js, backend/test/eval-errors.test.js, backend/test/logger.test.js</files>
<action>Extend logger allowlists with only reviewed scalar fields and events used by Phase 3 AI/conversation/reminder modules: add components ai and conversation; add explicitly named AI/conversation/evaluator events actually emitted by plans 5, 6, 9, 10 and the evaluator route; add enum/range validators for route local|gemini|fallback, sanitized model identifier regex, latencyMs, token counts, fixed errorCategory/fallbackReason values, language en|hinglish|hi|ta, the five reason codes, fixed turn state/outcome and action status values, messageCount and bounded retry/attempt count. Add fixed EVAL_* and INVALID_REQUEST/PAYLOAD_TOO_LARGE/INTERNAL_ERROR codes to error-code filtering. Implement and export a safePath helper that returns only existing literal paths plus /api/eval/conversations and /api/eval/conversations/:id/messages normalized from a valid UUID; reject/omit unknown paths and raw UUID paths. Update requestLogger and errorHandler to log method, safePath only, status, requestId/duration or errorName/errorCode; never log req.body, query, headers, cookies, keys or error messages. Add eval-errors tests using captured stream and fake runtime throwing every approved typed code: assert exact sanitized bodies/status, no stack/key/id/body echo, completion/error logs contain normalized eval paths only, no conversation UUID, tms_api_key, text, address/PIN sentinels, cookie, Authorization or query string; assert generic-route malformed JSON still maps to generic 500 through plain express.json plus errorHandler. Extend logger tests to prove reviewed new fields pass while arbitrary events/fields/secret strings are dropped.
Steps: 1. Add validated allowlist entries and safePath. 2. Wire both logging middleware paths through safePath. 3. Add captured-log, error-shape and legacy-regression tests.
AVOID: wildcard logger acceptance, logging raw request paths/bodies, or changing generic parser behavior because leakage tests and Phase 1/2 logger guarantees must remain strict.
USE: fixed enum/range predicates and normalized route labels because logs must be useful without ever carrying customer text or credentials.</action>
<verify>npm test -w backend -- eval-errors.test.js logger.test.js privacy.test.js</verify>
<done>Error/log tests pass: every approved failure shape is sanitized, evaluator bodies/keys/raw ids never appear in logs or responses, allowlisted new metadata passes and pre-existing privacy behavior remains green.</done>
</task>
<task type="auto">
<name>Add runtime-backed HTTP contract integration tests and evaluator contract documentation</name>
<files>backend/test/eval-contract.test.js, docs/evaluator-contract.md</files>
<action>Extend eval-contract.test.js with a real createRuntime plus createApp integration using the local disposable Mongo, deterministic in-process synthetic TMS fetch fake, injected clock, autoDrain false and Gemini disabled; never use pilot data or network. Drive the exact two HTTP routes without sessions/cookies and verify end-to-end: verified evaluator key initializes a conversation with turn-scoped greeting; repeated init returns the same conversation id and empty messages; a genuinely new NDR event in synthetic lookup yields a new conversation id; different turns with identical text are processed statefully; a multi-message deterministic turn returns ordered current-turn messages only; duplicate confirmation over HTTP triggers one external TMS POST and a truthful subsequent result; concurrent message requests serialize safely under the turn lease; STOP returns one acknowledgement and later evaluator turns return HTTP 200 with empty messages; lost/unconfirmed required TMS write returns sanitized 503 EVAL_WRITE_UNRESOLVED (or 504 when deadline expired) with no false success; unknown conversation id is 404; no response or captured log contains the evaluator key, raw text, address/PIN sentinel, stack or raw conversation id in logs. Choose deterministic utterances consistent with plan 5 fixtures and assert adapter call counts. Write docs/evaluator-contract.md: exact route/method/request/success/error tables, status/gating behavior, optional idempotency field, turn-scoped/multi-message/repeated-init/new-NDR semantics, deadline/synchronous-write behavior, privacy/logging guarantees, D-010 assumption status and documented error-code mapping. No raw ids/keys/utterances in docs.
Steps: 1. Add runtime-backed HTTP scenarios with synthetic TMS and call spies. 2. Capture logs/responses for leak assertions. 3. Document exact contract and assumptions.
AVOID: live provider/TMS calls, fabricated accuracy or availability claims, or mocking away the runtime orchestration being verified.
USE: the Phase 2 test Mongo/TMS helpers and actual route-to-runtime path because acceptance requires end-to-end evaluator behavior rather than isolated unit checks.</action>
<verify>npm test -w backend -- eval-contract.test.js eval-errors.test.js</verify>
<done>Runtime-backed contract tests pass all lifecycle/stateful/duplicate/concurrent/STOP/error/leak scenarios over HTTP; docs/evaluator-contract.md matches implemented behavior and assumptions without sensitive data.</done>
</task>
## Must-Haves
- [ ] AC12/AC13/AC14: exact evaluator paths/schemas, turn-scoped ordering, HTTP 200 business turns, sanitized non-success failures, no session needed and flag-off 404 verified over HTTP.
- [ ] AC13: required writes finish synchronously or return 503/504 without false success; duplicate confirmation causes one action.
- [ ] AC14: centralized errors and logs contain no body, key, raw conversation id/path, PII or stack; generic privacy test remains green.
## Success Criteria
- [ ] All evaluator contract/error/logger/privacy suites pass with real runner output; no source outside the listed files changed.
