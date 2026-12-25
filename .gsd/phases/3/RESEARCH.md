# Phase 3 Research — AI Conversation Engine and Evaluator APIs

- **Date:** 2026-12-25
- **Mode:** research (`gsd-researcher`)
- **Phase source:** `.gsd/ROADMAP.md:165-228`
- **Status:** complete (research only; no implementation, dependency install, live API call, or source file change)

**Sanitization note:** This artifact contains no raw pilot utterance text, names, phone numbers, addresses, AWB/NDR IDs, PIN values, brand names, gold values, credentials, or `.env` contents. Pilot JSONL files were inspected only with local read-only scripts that printed aggregate counts, field names, types, and lengths. No live Gemini or TMS calls were made and `.env` was not read.

**Inputs consulted:** `.agents/agents/gsd-researcher.md`, `.gsd/SPEC.md`, `.gsd/ROADMAP.md`, `.gsd/REQUIREMENTS.md`, `.gsd/DECISIONS.md`, `.gsd/RESEARCH.md`, `docs/requirements/PROJECT_BRIEF.md`, Phase 1/2 source and tests under `backend/`, `.env.example` requirements in `backend/test/hygiene.test.js`, `docs/AI_USAGE_LOG.md`, pilot JSONL structure through local aggregate inspection, `npm view @google/genai@3.12.0`, and official Gemini API documentation accessed 2026-12-25.

## Research Questions

1. What Phase 1/2 components, contracts, and gaps must Phase 3 integrate with?
2. What do the official brief, approved specification, D-010, and Phase 3 decisions require, and where do they differ or add constraints?
3. What is the structure and aggregate shape of `pilot-data/` without exposing its content?
4. Is `@google/genai` with `gemini-3.5-flash-lite` current and compatible, and what provider contract, free-tier, privacy, timeout, and metadata facts should the adapter plan use?
5. What repository conventions, tests, and static guardrails constrain Phase 3 implementation?

---

## Q1 — Existing Phase 1/2 Integration Points and Gaps

### 1.1 Runtime composition, evaluator entry, and HTTP wiring

- `createRuntime({ config, connection, logger, fetchImpl, authenticate, eligible, bootstrapDemo, intervalMs })` returns `null` when `config.enabled` is false and otherwise composes `createJobs`, `createActions`, `createDispatch`, `createTmsAdapter`, `createRegistration`, `createSync`, and two scope boundaries (`backend/src/runtime.js:13-29`). The trusted per-tenant `bind()` builds a frozen runtime facade and a runner whose handlers are `{ sync, retry, reconcile, optOut }` from `createRecovery` (`backend/src/runtime.js:32-46`; `backend/src/actions/recover.js:3-23`).
- The runtime returns only `Object.freeze({ evaluator, consoleMiddleware, demoMiddleware, stop })` (`backend/src/runtime.js:90-91`). There is **no conversation orchestrator, message API, conversation store, reminder handler, handoff handler, or brand config** in the runtime.
- The per-tenant facade is only `{ version, refresh, startSync, dispatch, history }` (`backend/src/runtime.js:43-44`). It exposes no way to read a full shipment snapshot, current NDR context, or conversation state. `refresh(awb)` returns only `true`/`false` after saving a tiny NDR projection (`backend/src/jobs/sync.js:47-73`; `backend/src/db/ndr.js:27-43`). `history(awb)` is action timeline history, not conversation messages (`backend/src/runtime.js:42-44`; `backend/src/db/timeline.js`).
- `runtime.evaluator(key, awb, deadlineMs)` registers/resolves the evaluator tenant via `registration.evaluator(key, awb, Math.min(deadlineMs ?? Infinity, Date.now() + config.callerBudgetMs))` and returns the bound facade (`backend/src/runtime.js:57-61`). Verification occurs before tenant creation: an evaluator key is proven with a transient, non-persistent `shipment` dispatch before registration (`backend/src/security/registration.js:10-29, 33`).
- `server.js` passes `runtime` into `appFactory({ config, db, logger, staticDir, runtime })` (`backend/src/server.js:26`), but `createApp` accepts only `{ config, db, logger, staticDir }` and never uses a runtime (`backend/src/app.js:13-20`). No `/api/eval/*` routes exist. `createApp` currently mounts Helmet, request logger, health router, production static/SPA fallback, `notFound`, and the error handler only (`backend/src/app.js:22-44`). Any evaluator router must be mounted before the production fallback and `notFound`; the SPA regex already excludes `/api` paths (`backend/src/app.js:31-34`).
- `app.js` does not mount a JSON body parser. Evaluator POST routes need a bounded JSON parser and explicit malformed-body handling; the existing error handler maps only exposed `NOT_FOUND` (404) and `NOT_READY` (503), otherwise returns `500 INTERNAL_ERROR` (`backend/src/middleware/errorHandler.js:3-24`). SPEC/D-010 require malformed HTTP → 400 with sanitized `{error:{code,message}}` and never stack/PII (`docs/requirements/PROJECT_BRIEF.md:19-22`; `.gsd/SPEC.md:203-211`; `.gsd/DECISIONS.md:438-439`).
- `server.js` passes only `config.tms` into `createRuntime` (`backend/src/server.js:13-20`). New Gemini/eval-route configuration must either be passed separately to runtime/orchestrator or loaded alongside `config.tms`; do not assume the full `loadConfig()` object reaches runtime.

### 1.2 TMS confirmation, write, and read-back seam

- `dispatch({ awb, intent, confirmationId, version, deadlineMs, signal })` normalizes/validates the intent, calls `actions.confirm`, processes the action synchronously, and returns `{ ok, actionId, status }`; `ok` is true only when final status is `Verified`, before the deadline, and not aborted (`backend/src/actions/dispatch.js:109-118`). This is the correct seam for the evaluator's "never report success for an uncertain write" rule (`.gsd/SPEC.md:203-210`; `.gsd/DECISIONS.md:438-439`).
- `actions.confirm(scope, jobScope, { confirmationId, version, input, baseline })` requires a unique `confirmationId` per tenant; replaying the same `confirmationId` with the same `version` and payload digest returns the existing action; changing payload/version refuses locally (`backend/src/db/actions.js:51-68`). The database enforces unique `(tenantId, confirmationId)` and unique `idempotencyKey` (`backend/src/db/actions.js:36-37`). The conversation orchestrator must issue a stable confirmation ID per confirmed action and never reuse a confirmation ID for a changed payload.
- Confirmation creates the action as `Pending`, seals its canonical payload, updates the per-`(tenantId, awb)` head, appends timeline, and enqueues an `optOut` or `reconcile` job **inside the same Mongo transaction** (`backend/src/db/actions.js:69-92`). A non-opt-out action is denied while another action is active; opt-out is allowed while suppressed and can supersede an unstarted active action (`backend/src/db/actions.js:76-86`). Only one active action per AWB head exists (`backend/src/db/actions.js:38, 74-86`).
- Action statuses are `Pending`, `Submitted`, `Acknowledged`, `Verified`, `Retry scheduled`, `Uncertain`, `Failed`, and `Requires human intervention` (`backend/src/db/actions.js:9-19`). Read-back reconciliation and evidence matching are implemented (`backend/src/actions/dispatch.js:100-106`; `backend/src/actions/evidence.js:4-40`).
- `validateIntent` enforces: `confirmed: true`; exact address fields (`house`, `line`, `landmark`, `city`, six-digit `pincode`) plus trusted PIN evidence `{pincode, valid, serviceable}` before address acceptance; reattempt date within IST today..+3 inclusive and non-Sunday, with enumerated slots; payment-mode only when trusted `paymentMode === 'COD'`; RTO fixed reason; opt-out fixed trigger (`backend/src/tms/intent.js:4-16, 22-57`). TMS bodies use fixed non-PII `note = 'Customer confirmed reattempt'` and `reason = 'Customer confirmed refusal'` literals (`backend/src/tms/contracts.js:50-55`). The conversation layer must collect these exact fields and supply trusted PIN/payment-mode evidence; it cannot pass free text into a TMS note/reason.
- `process` checks deadline/abort/guard, performs PIN precheck for address, invokes the adapter, and verifies read-back (`backend/src/actions/dispatch.js:40-67, 100-106`). The dispatch budget is capped at `Math.min(deadlineMs, now() + config.callerBudgetMs)` (`backend/src/actions/dispatch.js:111`); TMS caller budget is bounded to at most 25 s (`backend/src/config/tms.js:37`). Evaluator orchestration must compute one turn deadline and propagate remaining budget to inference and TMS dispatch; a background-only write is not acceptable (`.gsd/SPEC.md:326`; `.gsd/REQUIREMENTS.md:123`).

### 1.3 Persistence, context, and job gaps

- Existing Mongo collections from source/tests: `jobs`, `actions`, `action_heads`, `action_timeline`, `tms_credentials`, `tenants`, `tmsBudgets`, `ndrEvents`, `ndrSync` (`backend/test/boundaries.test.js:83-86`; modules `backend/src/db/{actions,budget,jobs,identity,ndr,timeline}.js`). **No conversation, message, evaluation, reminder, handoff, or brand collection exists.**
- `ndrEvents` persists only `ndr_id`, `awb`, `reason_code`, `attempted_at`, `attempt_no`, a status, and refresh fields `shipmentStatus`/`optedOut` (`backend/src/db/ndr.js:27-40`; `backend/src/jobs/sync.js:59-64`). It does **not** persist brand, city/address, payment mode, COD amount, customer preferred language, items, or courier remark, and no full shipment snapshot is stored for conversation context. The orchestrator will need a safe way to load/retain reason, language, city, payment mode, address, opt-out, and NDR identity without leaking raw PII into prompts/logs.
- `jobs.js` supports only job types `sync`, `retry`, `optOut`, `reconcile`; its strict input schema requires `payload: { ref }` where `ref` matches `^[\w:-]{1,160}$`, and jobs are unique on `(tenantId, jobType, deduplicationKey)` (`backend/src/db/jobs.js:4-9, 21-36`). Reminder and handoff jobs are not representable without extending the type/schema or adding a separate durable representation. The runner handler contract is `(job, { guard, signal }) => { action: 'complete' } | { action: 'continue', dueAt } | { action: 'retry', dueAt? }` (`backend/src/jobs/runner.js:4-12, 36-51`).
- Cancellation is lease-based: `jobs.cancel` calls `advance`, which requires the job to be currently `running` under a live lease (`backend/src/db/jobs.js:54-64`). There is no cancel-by-dedupe-key API. Reply/STOP/takeover must cancel obsolete reminder/handoff jobs reliably; the existing runner can cancel via `eligible(job) === false` only when the job is claimed unless `jobs.js` gains a scoped cancellation operation (`backend/src/jobs/runner.js:23-31`, `backend/src/runtime.js:45-46`). This is a concrete Phase 3 extension point.
- The runtime currently injects no controllable clock into `createRuntime`; `createDispatch` and the runner use defaults, and the evaluator deadline uses `Date.now()` directly (`backend/src/runtime.js:13-14, 24, 45-46, 57-61`; `backend/src/actions/dispatch.js:22`). Lower-level modules do accept injectable `now` (`backend/src/db/jobs.js:14`, `backend/src/jobs/runner.js:12`, `backend/src/db/actions.js:31`, `backend/src/jobs/sync.js:4`), so a frozen-clock replay/reminder test must either extend runtime injection or test orchestration below runtime; this must be designed explicitly.
- `scopedRepository` is the only generic tenant-scoped model helper; it permits only flat scalar fields and requires explicit `tenantFor` scope (`backend/src/db/scoped.js:3-57`). `boundaries.test.js` already exercises representative `Conversation`/`Evaluation` scoped reads (`backend/test/boundaries.test.js:102-113`).

### 1.4 Security, identity, config, logging gaps

- Identity/credential support exists: encrypted vault operations, tenant registration, credential rotation seam, workers cursor, and DEMO/EVALUATOR roles (`backend/src/security/registration.js:10-39`; `backend/src/runtime.js:19-30, 32-61`). `EVALUATOR` principals are constrained to a non-demo tenant (`backend/src/security/scope.js:42-48`). Evaluator routes must invoke the runtime evaluator entry without requiring operator session cookies or console middleware.
- Config validation covers exactly ten Phase 1 keys and ignores unknown keys such as `GEMINI_API_KEY`; tests assert `Object.keys(config)` has length 10 and `GEMINI_API_KEY` is absent from returned config (`backend/src/config/index.js:4-15, 100-110`; `backend/test/config.test.js:76-88`). TMS settings are attached as a non-enumerable `config.tms` and strictly validated (`backend/src/config/index.js:109`; `backend/src/config/tms.js:27-66`). There is **no Gemini, evaluator-route, brand, reminder, or handoff configuration**. Adding those must follow the existing validated-config discipline and update/extend config tests without leaking secrets.
- `.env.example` is asserted key-by-key by `hygiene.test.js` (Phase 1 defaults + blank TMS settings, exact values; no `AIza`/secret markers) (`backend/test/hygiene.test.js:45-72`). Adding Gemini/evaluator env vars requires updating this test's expected map and using blank placeholders for secrets (`GEMINI_API_KEY` blank), plus a documented env flag for evaluator routes (flag name is not fixed by the brief/SPEC).
- Logger allowlists are strict: only listed events, components (`http/doc/db/server/worker`), fields, error names/codes, and path whitelist (`/`, `/health`, `/ready`, `/api/health`, `/api/ready`, `/failure`, `/secret`) are emitted (`backend/src/utils/logger.js:2-16, 25-39`). `/api/eval/...` paths, AI route/fallback events, model/token/latency fields, and new error codes are currently dropped. `requestLogger` logs only method/path/status/duration/requestId and never bodies (`backend/src/middleware/requestLogger.js:4-18`); `errorHandler` logs only fixed event + method/path/status + `errorMetadata` and never error messages (`backend/src/middleware/errorHandler.js:18-23`). Phase 3 must extend these allowlists with sanitized enums/fields (e.g. component `ai`/`conversation`, route/model/fallback/token counts, evaluator path pattern) unless tests are updated deliberately, while preserving the current privacy guarantees.
- Static boundary tripwires scan `src/**/*.js`: no `fetch`/transport outside `tms/adapter.js`; no Mongoose `.model`/`.models`/`findById`/`deleteMany`/`updateMany`/`estimatedDocumentCount` in `src`; `.collection(` only in `db/(actions|budget|jobs|identity|ndr|timeline).js` plus `actions/dispatch.js`; `createTmsAdapter` only in runtime/adapter; `runtime.js` must contain exactly one `export` and preserve specific source strings (`await registration.evaluator(`, `boundary.authentication, boundary.authorize(`) (`backend/test/boundaries.test.js:16-50, 53-56`). New conversation/evaluation/brand stores using `.collection(` must extend this allowlist intentionally, and new Gemini transport code must avoid direct `fetch` in source (the SDK would normally be invoked through the adapter; source-text tripwires still apply).

### Q1 conclusion — integration contract checklist for planning

1. Add an env-gated evaluator router in `app.js` (using `runtime` already passed by `server.js`), with bounded JSON parsing, no body logging, sanitized 400/401/404/5xx errors, and exact routes before static/`notFound`.
2. Extend runtime/service composition with a shared conversation orchestrator and tenant-scoped conversation persistence; decide what context/facade methods it needs beyond `{version, refresh, startSync, dispatch, history}`.
3. Reuse `dispatch`/`actions` for all TMS writes, issuing stable confirmation IDs and propagating one deadline budget; map unverified/uncertain results to sanitized non-success only where D-010 requires.
4. Add reminder/handoff durable jobs plus cancellation/eligibility checks (likely extending `jobs.js` job types/schema or adding a scoped cancel operation) and add frozen-clock injection/test seams.
5. Extend config/env/logger/error handling and static boundary allowlists with matching tests; preserve Phase 1/2 config and hygiene behavior.

---

## Q2 — Brief vs SPEC, D-010, and Phase 3 Decisions

### 2.1 Evaluator contract

- **Brief:** enable both routes on the deployed URL via an environment flag; preserve names and shapes; never log request bodies or echo the supplied secret; `POST /api/eval/conversations` takes `{awb,tms_api_key}` → `{conversation_id,messages:[{text}]}`; `POST /api/eval/conversations/{id}/messages` takes `{text}` → `{messages:[{text}]}`; read that tenant's sandbox shipment and initiate the correct conversation; never report success for an uncertain write; fixed sandbox host; isolate credentials/quotas/jobs/conversations/actions (`docs/requirements/PROJECT_BRIEF.md:17-24`).
- **SPEC §7.4** repeats the exact routes and adds: no extra mandatory fields/auth headers/success metadata; turn-scoped ordered messages; multiple messages allowed; `messages: []` on continued suppression after opt-out; full history internal only; repeated init for same tenant/shipment/active NDR reuses active conversation; new NDR creates new conversation; duplicate handling by state/action identity/atomic transitions, not text matching; optional idempotency identifiers accepted; HTTP 200 for business-validation conversational turns; malformed HTTP 400, unknown/disabled 404, sanitized non-success for transport/auth/infrastructure/unresolved writes; lost external response reconciliation and non-success if unconfirmed (`docs/requirements/PROJECT_BRIEF.md:17-24`; `.gsd/SPEC.md:175-211`).
- **D-010** codifies these as approved assumptions, including `messages: []` on suppression and no evaluator session dependency (`.gsd/DECISIONS.md:425-447`). **Phase 3 decisions** reaffirm exact §7.4 paths/methods/schemas, turn-scoped `messages`, HTTP 200 conversational vs sanitized non-success, synchronous required writes within configurable 25 s budget, no evaluator body logging, and no `tms_api_key` echo (`.gsd/DECISIONS.md:586-590`).
- **No contradiction** was found between brief and approved spec; SPEC/DECISIONS add strictly more detail. Evaluator error shapes/statuses remain documented assumptions because the official brief does not define them (`.gsd/SPEC.md:209-211`; `.gsd/DECISIONS.md:438-439`).

### 2.2 Conversation policy

- Brief policy: English/Hinglish/Hindi/Tamil; 613 missing language preferences get a short language choice or neutral opening; mixed language/intent change; reattempt today..+3 inclusive excluding Sundays, morning/afternoon/evening, Asia/Kolkata, relative dates resolved at message time and exact date/slot repeated before confirmation; address collection local with PIN serviceability check and correction; COD prepaid conversion without marking paid; refusal clarification/RTO/abuse handling; STOP overrides pending actions with one acknowledgement then silence, cancels reminders, calls opt-out, retries internally; exactly one reminder then handoff with configurable delays; takeover suspends automation including queued sends; off-topic redirect; no refund/discount/free-delivery promises; schema validation; backend owns state; strip PII before inference/logs; address capture local when redaction uncertain; safe templates/escalation on quota (`docs/requirements/PROJECT_BRIEF.md:40-49`).
- SPEC §7.5 adds operational specifics: defaults 10 minutes to reminder then 10 more to handoff, max one reminder per NDR recovery conversation; overdue handoff after downtime must not send stale reminder; city reuse / ask only if missing or contradicted, never invent; durable suppression; model output validation; final reply selection backend-owned (`docs/requirements/PROJECT_BRIEF.md:40-49`; `.gsd/SPEC.md:213-223`; `.gsd/REQUIREMENTS.md:104-108`). Architecture section §9.4 adds layered inference, templates in native scripts, brand configuration, usage metadata without raw prompts/CoT (`.gsd/SPEC.md:310-317`).
- **Phase 3 decisions (2026-12-25) add the strict privacy gate that overrides any broader inference allowance:** zero official pilot turns may go to free-tier Gemini; official 300-conversation replay is deterministic/privacy-gated only; hybrid Gemini is exercised only on independently authored sanitized fixtures/paraphrases; reports show privacy-gated results and AI-eligible subset coverage separately; owner live smoke is a separate checkpoint (`.gsd/DECISIONS.md:581-587`). This is more restrictive than brief/SPEC baseline and is the controlling rule for official replay.

### 2.3 Bonus and good-to-have

- **B2 (PIN serviceability)** and **B3 (native Hindi/Tamil scripts)** are the prioritized P1 bonus evidence, detailed in REQUIREMENTS `REQ-BON-01`/`REQ-BON-02` (`.gsd/REQUIREMENTS.md:225-230`); brief line 38 similarly says prioritize native Hindi/Tamil script and PIN serviceability (`docs/requirements/PROJECT_BRIEF.md:38`).
- **G2 brand config:** brief only says "add per-brand language, tone and allowed-action settings if time permits" (`docs/requirements/PROJECT_BRIEF.md:63`); the project plans it as lightweight validated P1 scope after P0 and B2/B3, covering brand ID, tone, allowed languages/actions, default fallback, with mandatory safety always overriding and no admin UI (`docs/requirements/PROJECT_BRIEF.md:63`; `.gsd/SPEC.md:317`; `.gsd/REQUIREMENTS.md:221`; `.gsd/DECISIONS.md:572-583`). No conflict, but priority is explicitly recorded.

### 2.4 Pilot/evaluation obligations from governing docs

- Official replay must use all 300 conversations with isolated synthetic fixtures, frozen clock, gold completely isolated from runtime, 21 zero-turn init-only cases, 499 customer turns, 11 PIN-rejection cases, aggregate-only sanitized report; no accuracy claim before the harness runs (`.gsd/RESEARCH.md:423-472, 483-535`; `.gsd/REQUIREMENTS.md:194`). Gold has no assistant replies; scoring is outcome/action/fields/policy/safety/external effects, not text similarity (`.gsd/RESEARCH.md:450-455`).

---

## Q3 — Pilot Data Structure and Aggregate Shape

Method: read-only local Node script over `pilot-data/*.jsonl`; printed only aggregate counts, field paths, types, and string lengths. No raw values printed or stored in this artifact. Markdown files were **not read**; only their sizes were listed (`.gsd/DECISIONS.md:586` treats pilot content as confidential).

### 3.1 File inventory

| File | Size (bytes) | Handling |
|---|---:|---|
| `pilot-data/client_brief.md` | 1,542 | Not read (size only) |
| `pilot-data/kickoff_transcript.md` | 2,335 | Not read (size only) |
| `pilot-data/README.md` | 747 | Not read (size only) |
| `pilot-data/ndr_events.jsonl` | 932,981 | Aggregate/schema inspection only |
| `pilot-data/sample_conversations.jsonl` | 95,425 | Aggregate/schema inspection only |

Both JSONL files parsed with zero errors.

### 3.2 `ndr_events.jsonl` — 2,000 records

- Field shape (types only):
  - `ndr_id: string`, `awb: string`, `brand: string`, `reason_code: string`, `courier_remark: string`, `attempt_no: number`, `attempted_at: string`, `payment_mode: string`, `cod_amount: number`.
  - `customer: { name: string, phone: string, preferred_language: string|null }`.
  - `address: { line1: string, city: string, pincode: string }`.
  - `items: array<{ sku: string, name: string, qty: number }>`.
- Aggregate counts:
  - `reason_code`: CUSTOMER_NOT_REACHABLE 757; ADDRESS_ISSUE 462; FUTURE_DELIVERY_REQUESTED 270; CUSTOMER_REFUSED 266; COD_NOT_READY 245.
  - `payment_mode`: COD 2,000 / 2,000.
  - `customer.preferred_language`: missing/null 613; `hi` 675; `en` 452; `ta` 260.
  - Distinct brands: 10 (names intentionally not printed).
- These counts confirm the 613 missing-language policy input cited in SPEC/brief (`.gsd/SPEC.md:214`; `docs/requirements/PROJECT_BRIEF.md:42`).

### 3.3 `sample_conversations.jsonl` — 300 records

- Top-level keys: `conversation_id: string`, `reason_code: string`, `language: string`, `city: string`, `brand: string`, `customer_turns: string[]`, `gold: object`.
- `gold` keys: `action: string`, `line1: string`, `landmark: string`, `pincode: string`, `must_reject_pincode: string|null`, `day_offset: number`, `slot: string`, `expected_behaviour: string`. `gold` has **no city field**; top-level conversation has `city` (matches `.gsd/RESEARCH.md:439` note that gold has no city field).
- Aggregate counts:
  - Customer turns: 499 total; histogram 0 turns 21, 1 turn 70, 2 turns 198, 3 turns 11; all turn elements are strings.
  - Language: `en` 94; `hinglish` 88; `hi` 69; `ta` 49.
  - Reason: CUSTOMER_NOT_REACHABLE 101; ADDRESS_ISSUE 70; FUTURE_DELIVERY_REQUESTED 47; CUSTOMER_REFUSED 45; COD_NOT_READY 37.
  - Gold actions (sums to 300): `reattempt` 97; `address_update` 55; `prepaid` 31; `rto` 26; `no_reply` 21; `close_politely` 20; `redirect` 18; `no_promise` 17; `opt_out` 15.
  - Gold `day_offset`: defined only for 97 reattempt cases — offset 1: 47, offset 2: 50; undefined: 203.
  - `gold.must_reject_pincode`: 11 non-null values (all 11 belong to ADDRESS_ISSUE and all have gold action `address_update`); each non-null value is a **5-character numeric string**. All 55 gold `pincode` values are 6-digit numeric strings; gold `address_update` cases = 55 (44 without must-reject flag + 11 with must-reject flag). This confirms the 11 PIN-rejection cases; note that the official `must_reject_pincode` values exercise malformed (5-digit) PIN rejection, so the **unserviceable-PIN rejection path needs separate authored tests/fixtures** to fully satisfy the policy and B2 evidence (`.gsd/SPEC.md:216`; `.gsd/REQUIREMENTS.md:105, 229`).
- Conversations have no AWB or conversation clock field; replay must supply isolated synthetic shipment context and a frozen clock (`.gsd/RESEARCH.md:445-461`; `.gsd/DECISIONS.md:82-86`). Gold labels must stay in a separate scorer; runtime receives only allowed input context and sanitized messages (`.gsd/RESEARCH.md:446-447`).

---

## Q4 — Gemini SDK and Model Research

### 4.1 `@google/genai` package facts (checked 2026-12-25)

- `npm view @google/genai version engines peerDependencies peerDependenciesMeta dependencies --json` returned:
  - Latest version: `3.12.0`; engines `node >=22.0.0`.
  - Peer dependency: `@modelcontextprotocol/sdk: ^1.25.2`, marked **optional** in `peerDependenciesMeta`.
  - Runtime dependencies: `ws ^8.21.0`, `p-retry ^4.6.2`, `protobufjs ^7.6.5`, `google-auth-library ^10.3.0`.
- Project runtime is Node `>=22.12 <23` (`package.json:9-11`), so engines are compatible. Backend currently depends only on express/helmet/mongoose/zod with vitest/supertest dev deps; `@google/genai` is **not installed** and no Gemini source module exists (`backend/package.json:11-20`; repository grep found references only in requirements/decision docs and a config test). `@google/genai` is the official recommended replacement library; legacy `@google/generative-ai` is not recommended (https://ai.google.dev/gemini-api/docs/libraries, accessed 2026-12-25).

### 4.2 `gemini-3.5-flash-lite` availability and free tier (official docs accessed 2026-12-25)

- Model page (`https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite`) confirms:
  - Stable model code `gemini-3.5-flash-lite`; input text/image/video/audio/PDF; output text.
  - Input token limit 1,048,576; output token limit 65,536.
  - Structured outputs supported; thinking supported; function calling supported; context caching on paid; latest update July 2026.
  - Free tier: input price **free of charge**, output price **free of charge**, "Used to improve our products: **Yes**"; context caching and Search/Maps grounding not available on free tier.
- Pricing page (`https://ai.google.dev/gemini-api/docs/pricing`) and models page agree the model remains listed/stable as of this date; research notes list `gemini-3.6-flash` and `gemini-3.8-flash` as free-tier alternatives if quality is insufficient and exclude paid-only Gemini 4 Carbon/Neon and deprecated 2.5/2.0 models (`.gsd/RESEARCH.md:248-265`).
- Rate-limits page (`https://ai.google.dev/gemini-api/docs/rate-limits`) states limits are per project (not per API key), expressed as RPM/TPM/RPD, RPD resets at midnight Pacific time, limits vary by model/tier/account and are not guaranteed; exceeding any returns `429 RESOURCE_EXHAUSTED`. Exact free-tier RPM/TPM/RPD values for `gemini-3.5-flash-lite` are not listed statically; use the AI Studio project rate-limit view (https://aistudio.google.com/rate-limit) and record limits in the owner smoke (`.gsd/RESEARCH.md:284-289`; `.gsd/DECISIONS.md:587`).
- Free-tier terms still mean content is used to improve products; official docs/terms caution against sensitive/confidential/personal data on unpaid services (`.gsd/RESEARCH.md:291-297`), and Phase 3 decisions mandate zero official pilot turns to free-tier Gemini (`.gsd/DECISIONS.md:586`).

### 4.3 SDK API contract (Interactions API) and structured output

- Official structured-output docs (`https://ai.google.dev/gemini-api/docs/structured-output`, accessed 2026-12-25) show the JS SDK call:
  - `const interaction = await client.interactions.create({ model, input, response_format: { type: 'text', mime_type: 'application/json', schema } });`
  - Parse and validate output: `JSON.parse(interaction.output_text)`; docs use `z.fromJSONSchema(schema).parse(...)` (Zod). Our plan should still use a local strict Zod schema as final authority and treat model output as untrusted.
- Thinking docs (`https://ai.google.dev/gemini-api/docs/thinking`, accessed 2026-12-25):
  - `gemini-3.5-flash-lite` default thinking is `minimal`; supported levels `minimal`, `low`, `medium`, `high`.
  - JS request shape: `generation_config: { thinking_level: 'minimal' }`.
  - `max_output_tokens` caps combined thinking + visible output; low limits can produce truncated/empty output with status `incomplete`, so if used, allow enough tokens and lower `thinking_level` instead.
  - Thinking summaries default off; do not request/store thought summaries or chain-of-thought (consistent with requirements). Usage fields exposed on `interaction.usage`: `total_tokens`, `total_input_tokens`, `total_output_tokens`, `total_thought_tokens` (JS docs show `interaction.usage.total_thought_tokens`, `total_output_tokens`; streaming event example lists all four).
- Interactions API state (`https://aistudio.google.com/docs/interactions-overview` and Google Cloud developer guide `https://docs.cloud.google.com/gemini/platform/models/capabilities/interactions/developer-guide`, accessed 2026-12-25; API reference `https://aistudio.google.com/api-reference/interactions-api/create-interaction`):
  - Default is `store: true` (server stores interaction; free-tier retention documented as 1 day on AI Studio overview, while Cloud docs say 7 days; docs inconsistent).
  - Set `store: false` for stateless/zero-retention behavior; do not send `previous_interaction_id`; send a fresh single sanitized input per NLU call (we do not need multi-turn server history). `store: false` is compatible with synchronous non-background calls; `background` is not supported with stateless mode.
  - REST endpoint shown as `POST https://generativelanguage.googleapis.com/v1beta/interactions` with `x-goog-api-key` and `Api-Revision: 2026-05-20` (SDK handles version headers).
- Timeout/retry options (official JS SDK docs/release docs `https://googleapis.github.io/js-genai/release_docs/` and GitHub `googleapis/js-genai` source snippets, accessed 2026-12-25):
  - Client-level `HttpOptions.timeout` (ms) exists; per-request options include `timeout_ms`/`timeout`, `maxRetries`, `retry_codes`, `fetch_options`/`fetchOptions` (including `signal`), and `server_url`/`baseURL` overrides (`GoogleGenAIRequestOptions`).
  - For `interactions.create()` with automatic continuation enabled (default `automatic_continuation: true`), docs say per-request `timeout_ms`/`timeout` bounds the **whole call across continuation hops**; `automatic_continuation: false` disables client-side continuation hops. Client-level `httpOptions.timeout` and retry options apply per hop. This detail is from release docs/source snippets; verify exact installed version behavior.
  - `maxRetries` exists per request; exact default retry policy was not verified from fetched docs. Plan should set explicit timeout and explicitly bound/disable SDK retries, then apply our own bounded retry/circuit rules.

### 4.4 Provider integration implications for Phase 3

- Use a replaceable adapter behind a narrow NLU interface; model selected from env (`GEMINI_MODEL`, provisional `gemini-3.5-flash-lite` in `.env.example`), no model literal in business logic (`REQ-AI-02`, `.gsd/REQUIREMENTS.md:93`; `.gsd/DECISIONS.md:580`).
- Outbound payload must be minimal sanitized NLU envelope only (reason/language hint, placeholders/redacted utterance, allowed intents/fields/schema, frozen reference time/options if needed), with `store: false`, no history, no gold/TMS data/AWB/PII/address/PIN/landmark/name/phone; address turns bypass Gemini (`STANDARD` privacy rule; `.gsd/SPEC.md:313-316`; `.gsd/RESEARCH.md:277-282, 291-297`; `.gsd/DECISIONS.md:581, 586`).
- Request strict JSON schema output; parse JSON and validate with strict Zod schema plus deterministic business validation; invalid JSON/schema/business output → localized clarification or deterministic fallback; model output cannot mutate state or call TMS (`backend` authority; `.gsd/SPEC.md:311-316`; `.gsd/DECISIONS.md:578`).
- Failure handling: explicit short timeout; missing key → deterministic fallback; 401/403/429/503/network timeout/malformed output → safe localized fallback/escalation; do not aggressively retry daily quota 429; record route (`local`/`gemini`/`fallback`), model, latency, token counts when present, error category, fallback reason; never log prompts/completions or PII (`.gsd/REQUIREMENTS.md:95-96`; `.gsd/RESEARCH.md:280-282`; `.gsd/DECISIONS.md:580, 587`).
- Owner live smoke is a checkpoint: owner supplies `GEMINI_API_KEY` privately; smoke uses a bounded sanitized synthetic input and records model ID, date, latency, tokens, account free-tier limits; no paid tier (`.gsd/DECISIONS.md:587`). No live call was made in this research.

---

## Q5 — Repository Conventions, Tests, and Guardrails

### 5.1 Engineering and test conventions

- Backend is ESM (`"type": "module"`) with Express 5, Helmet, Mongoose, Zod 4; dev dependencies Vitest 5 and Supertest 7 (`backend/package.json:5-20`). Root scripts run frontend build in `pretest` then backend tests; backend tests run `node ../node_modules/vitest/vitest.mjs run` (`package.json:12-17`; `backend/package.json:6-9`).
- Vitest is Node environment, includes `test/**/*.test.js`, and sets `fileParallelism: false` because integration files share one disposable Mongo replica set (`backend/vitest.config.js:4-10`). `withMongo(run, register)` requires a single-member replica set at `127.0.0.1:37127`, set name `rerouteTest`, writable primary `localhost:37127`, creates a fresh `reroute_test_<uuid>` database and two connections, and throws `Disposable rerouteTest unavailable; see docs/test-storage.md` if unavailable (`backend/test/support/mongo.js:4-13, 15-42`). Research did not start/verify this database process; execution must ensure it is running.
- Test helpers for TMS/replay already exist: `withMongo` + deterministic in-process fake TMS (`backend/test/support/upstream.js:11-26, 57-79`) with controllable `remote.now`/`advance`, request/response interception, `fetchImpl` spies, and configurable failure hooks; shared synthetic constants in `backend/test/support/tms.js`; `syntheticPage(page)` helper in `backend/test/support/pages.js` (per Phase 2 test support files). Phase 3 tests should reuse these patterns and create external-provider spies rather than calling live Gemini.
- Privacy tests assert both sanitized nested error handling and absence of upstream data/keys/secrets from logs, job payloads, action DTOs, history, and request bodies; they include a malformed-JSON case currently expecting generic 500 on a test-only route (`backend/test/privacy.test.js:14-36, 39-83`). Phase 3's evaluator-specific 400 malformed-body behavior should be added without weakening these assertions; if global parsing changes test behavior, update tests deliberately.
- Test fixture policy: public fixtures must be independently authored synthetic (`SYNTH-`/`Synthetic`/PIN `000000`/`synthetic:true`), kept under `backend/test/fixtures/`, never copied from `pilot-data/` or sandbox payloads, schema-validated, and never imported by production code (`backend/test/fixtures/README.md:1-7`). Hygiene test audits tracked fixture keys/values and `.env.example` (`backend/test/hygiene.test.js:45-103`), and tracked paths must not include `pilot-data/`, `.env*` except `.env.example`, logs, keys, or generated outputs (`backend/test/hygiene.test.js:32-43`).

### 5.2 Static guardrails to account for in planning

- Boundaries test scans all `src/**/*.js` for transport/fetch, fixed TMS origin/fetch usage, tenant provisioning strings, Mongoose model misuse, `.collection(` allowlist, `createTmsAdapter` composition, runtime single-export/source-text invariants, and unscoped collection calls (`backend/test/boundaries.test.js:16-50, 53-56`). New modules must either fit existing allowed module names or intentionally expand allowlists/tests; do not bypass by moving collection access into a new unallowed directory without updating the guardrail.
- `runtime.js` must remain exactly one `export` and include `export async function createRuntime(`, `await registration.evaluator(`, and `boundary.authentication, boundary.authorize(` (`backend/test/boundaries.test.js:32-33`). Runtime facade/runner changes inside `createRuntime` are permitted by this source check, but adding a second named export would fail.
- Logger field/event/path/code allowlists mean new sanitized AI/conversation events and evaluator paths require explicit allowlist additions and privacy tests; raw unknown fields are silently dropped, not logged (`backend/src/utils/logger.js:2-16, 25-39`). Error responses currently expose only known `NOT_FOUND`/`NOT_READY`, else generic 500; evaluator non-success codes/statuses need centralized handling (`backend/src/middleware/errorHandler.js:3-24`; `.gsd/REQUIREMENTS.md:209`).
- `.env.example` expected values are exact in `hygiene.test.js:45-72`; config tests expect 10 enumerable keys and ignore secrets (`backend/test/config.test.js:76-88`). Plan should extend both tests with new env names and keep secrets non-enumerable/unlogged, following the `tms` hidden-property pattern (`backend/src/config/index.js:109`; `backend/src/config/tms.js:54-63`).
- AI usage log format is fixed (`docs/AI_USAGE_LOG.md:113-134`): add a dated Phase 3 entry during execution with sanitized inputs, artifacts, human review, privacy checks, real test/evidence output, and limitations; never paste raw pilot text or secrets.

### 5.3 Evidence and verification style

- Phase evidence uses real runner output and sanitized request/response/smoke records, traceability to requirements, and explicit limitations (see Phase 2 evidence conventions in `docs/phase2-evidence.md`; REQUIREMENTS verification column). No claim of accuracy, live availability, or success is valid before actual run evidence (`.gsd/REQUIREMENTS.md:14`; `.gsd/REQUIREMENTS.md:194`).

---

## Explicit Unknowns and Open Decisions

1. **Account-specific Gemini availability and quotas (unverified):** no live call was made; `gemini-3.5-flash-lite` stability/free-tier eligibility is confirmed in public docs, but the owner's project availability, exact free-tier RPM/TPM/RPD, verification requirements, and reset behavior are unknown until AI Studio/smoke (`.gsd/RESEARCH.md:284-289, 252`; `.gsd/DECISIONS.md:587`).
2. **Free-tier storage/retention discrepancy:** AI Studio Interactions overview says free-tier stored interactions retained 1 day (paid 55 days), while Google Cloud Interactions docs say 7 days; `store:false` disables server-side storage/retention. Exact behavior for our account/terms cannot be fully verified from docs; strict privacy gate treats official pilot text as never eligible for free-tier Gemini regardless (`.gsd/DECISIONS.md:586-587`). Free-tier terms still say content used to improve products; `store:false` does not by itself authorize sending confidential pilot content.
3. **SDK runtime verification:** `@google/genai@3.12.0` was not installed or executed. Exact JS type names/shape for `client.interactions.create`, `store:false`, `response_format.schema` supported JSON Schema subset, `generation_config.thinking_level`, per-request `timeout_ms`/`maxRetries`, and `automatic_continuation` behavior must be verified with mocked/real tests after install. Docs/source snippets are from official pages/GitHub; some release-doc snippets referenced v3.10.0 source.
4. **SDK default retry/timeout policy:** per-request `maxRetries`/timeout options exist, but fetched docs did not establish exact default retry count/backoff/which statuses are retried. Plan must configure explicit timeout and bounded/disabled SDK retries and test failure behavior; do not rely on implicit SDK defaults.
5. **Official evaluator error/retry semantics:** undocumented in brief/sandbox docs; D-010 status codes and sanitized error bodies are approved assumptions needing contract tests and possible verification against official competition documentation/controlled behavior (`.gsd/SPEC.md:209-211`; `.gsd/DECISIONS.md:438-446`). Exact env flag name/values for enabling evaluator routes are also not prescribed by brief/SPEC; must be chosen and documented.
6. **Conversation persistence vs PII minimization:** SPEC requires full history internal for authorized console access (`.gsd/SPEC.md:206`) while `REQ-SAFE-02` acceptance calls for log/DB scan with no raw prompt/PII (`.gsd/REQUIREMENTS.md:180`). Exact storage format/redaction/encryption/retention for customer turns and sensitive fields is not specified; planner must define a tested design that preserves necessary state/history without raw PII leakage.
7. **Shipment/NDR context loading:** current stores do not keep full shipment context (language, brand, city/address, payment mode, COD eligibility) and facade exposes no direct shipment read (`backend/src/db/ndr.js:27-40`; `backend/src/jobs/sync.js:47-73`; `backend/src/runtime.js:43-44`). Whether to extend `ndrEvents`, add a conversation-context collection, or read TMS on demand is an open design choice; reuse of existing city and COD eligibility must honor no-extra-write/no-unnecessary-call constraints.
8. **Reminder/handoff job representation and cancellation:** current `jobs.js` enum/schema and lease-based cancel cannot directly express/cancel reminder/handoff jobs; extending jobs schema or adding a new durable collection/cancel path is an open design decision, as is the exact dedupe key/eligibility re-check (`.gsd/SPEC.md:328-334`; `.gsd/REQUIREMENTS.md:108`).
9. **Frozen-clock injection into runtime/evaluator:** lower-level modules accept `now`, but `createRuntime` does not, and its runner/evaluator use defaults/`Date.now()` (`backend/src/runtime.js:13-14, 24, 59`). How to inject deterministic clock into HTTP evaluator/replay/reminder tests is not yet implemented; planner must define a testable seam.
10. **Pilot markdown content not reviewed:** `client_brief.md`, `kickoff_transcript.md`, and `README.md` were intentionally not read; only byte sizes and JSONL aggregates were inspected. Narrative details, if any, remain unknown and official pilot turns must not be sent to Gemini per strict privacy gate.
11. **Official `must_reject_pincode` scope:** all 11 official values are 5-character numeric strings (malformed PIN length), while the valid gold PINs are 6-digit numeric. Separate tests/fixtures are needed for malformed vs unserviceable PIN paths; exact official serviceability fixtures are absent from `sample_conversations.jsonl`.
12. **Brand fixture/name scope:** `ndr_events.jsonl` has 10 distinct brands but names were not printed; G2 only requires validated lightweight brand config and tests demonstrating two different brand policies, so planner must choose synthetic brand IDs unless a sanitized mapping is later approved (`.gsd/REQUIREMENTS.md:221`; `.gsd/DECISIONS.md:583`).
13. **Local disposable Mongo test service:** not checked/running during research; `withMongo` tests require the local single-member replica set at `127.0.0.1:37127` (`backend/test/support/mongo.js:4-13, 32`). Execution must ensure test storage is available before claiming test evidence.

---

## External Sources Accessed (2026-12-25)

- `@google/genai` package metadata: `npm view @google/genai@3.12.0 ...` (version 3.12.0; Node >=22; optional MCP peer; dependencies listed above).
- Gemini models/pricing: https://ai.google.dev/gemini-api/docs/models ; https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite ; https://ai.google.dev/gemini-api/docs/pricing
- Gemini structured output: https://ai.google.dev/gemini-api/docs/structured-output
- Gemini thinking and usage metadata: https://ai.google.dev/gemini-api/docs/thinking
- Gemini rate limits: https://ai.google.dev/gemini-api/docs/rate-limits
- Gemini libraries: https://ai.google.dev/gemini-api/docs/libraries
- Interactions API state/storage: https://aistudio.google.com/docs/interactions-overview ; https://aistudio.google.com/api-reference/interactions-api/create-interaction ; https://docs.cloud.google.com/gemini/platform/models/capabilities/interactions/developer-guide
- JS SDK timeout/options reference: https://googleapis.github.io/js-genai/release_docs/ (and `googleapis/js-genai` source/changelog snippets)
