---
milestone: v1.0 — India AI Open Round 2 submission
version: 0.1.0-roadmap
updated: 2026-12-29
deadline: 2026-12-27T23:59:00+05:30
---

# ROADMAP.md — ReRoute AI

> **Current Phase:** Phase 6 — Batch 1 evaluated; Batch 2 awaits approval. Branch only.

### Phase 6 — Accuracy Optimization and Competitive Readiness

Owner Run D v3 → `1c42e69`: outcomes 55 → 164/300; fields 14 → 278/461. [Astra handover](../docs/phase6-handover.md) records evidence and commands. Release blocked: guard negated/conditional returns and verify opt-out first; isolate address capture vs mock/projection, then closure, redirect, prepaid, refusal and scheduling. No phase sign-off.

Baseline: `release-pre-accuracy`. [6.1](phases/6/1-PLAN.md) freeze independent cases, reconcile slices and isolate actual policy failures. [6.2](phases/6/2-PLAN.md) fix a reproduced cause and compare locked cohorts; require measurable improvement, no safety or reliability regression and owner release approval. [Audit and DeepSeek handover](../docs/phase6-handover.md). Earlier phase totals remain historical.
> **Status:** Phase 4 functional scope verified live. Phase 5 release checkpoint reached; idle timing and formal independent sign-off outstanding. [Release evidence](../docs/evidence/phase5-owner.md) supersedes historical planning counts below.
> **Milestone:** v1.0 — working zero-cost ReRoute AI pilot, evaluated and documented
> **Deadline:** 27 December 2026, 11:59 PM IST
> **Internal targets:** core feature freeze 27 December 2026, 12:00 noon IST; submission readiness 27 December 2026, 6:00 PM IST
> **Post-submission:** keep deployment accessible through 31 January 2027

---

## Phase 7 — Independent accuracy and reliability work

Post-submission, `feat/accuracy-v2` only. [Batch 0 evidence](phases/7/0-SUMMARY.md) supersedes interim accuracy numbers. [Batches 0–8 and gates](phases/7/ROADMAP.md). [Batch 3 checkpoint b172db1](phases/7/context/VERIFICATION.md): focused context repairs passed; release blocked by address effects, missed withdrawals and regressions. The submission schedule below is historical.

## Must-Haves (from SPEC)

- [ ] **Evaluator contract:** both official `/api/eval/conversations` routes live on the deployed URL via env flag with exact paths, methods, request fields and success structures; turn-scoped responses; independent of UI/operator sessions; contract tests pass; truthful sanitized errors.
- [ ] **TMS integration:** all 40 pages × 50 = 2,000 events imported per tenant with deduplication; shared per-key limiter obeys 30/min hard ceiling, 28/min target and 14/min background cap; 429/500/timeout recovery tested; interactive/evaluator priority demonstrated.
- [ ] **Conversation agent:** five reasons and four languages with native Hindi/Tamil scripts, language switching, structured field capture, explicit confirmation, corrections, invalid-input re-asks, safe exits, opt-out and prohibited-promise enforcement; replay harness evaluates all 300 official conversations.
- [ ] **Write-back:** reattempt, address, prepaid, RTO and opt-out use the real TMS adapter with stable pre-dispatch idempotency keys; no duplicate external effect after lost response, duplicate confirmation or restart; verified statuses and per-shipment timeline recorded; uncertain outcomes never reported as success.
- [ ] **Operations console:** live deadline-ordered filterable queue with overdue visibility, conversation inbox, takeover suspending automation, decision/action timeline, verified TMS execution status, pending/failure visibility, business analytics and AI evaluation report view.
- [ ] **Safety and isolation:** redaction tests, prohibited-promise tests, durable STOP suppression, tenant isolation, auth/session/CSRF/rate-limit tests and credential/PII leakage checks pass with zero violations in automated verification.
- [ ] **Engineering and evaluation:** evaluation harness runs deterministic-only and hybrid AI with per-language, per-intent, safety, fallback, latency and cost metrics; all 300 official conversations replayed with gold labels isolated; public sanitized fixtures/scripts committed during authorized implementation; controlled live sandbox smoke recorded.
- [ ] **Documentation and submission:** `docs/discovery.md` ≤2 pages; `README.md` setup/demo/status; root `ARCHITECTURE.md` with diagram, data model and trade-offs; `.env.example`; `docs/AI_USAGE_LOG.md`; auth limitations and 3-line summary <600 chars; both public links tested incognito; no private pilot data or secrets in Git.
- [ ] **Deployment:** fresh deploy works; cold-start latency after idle measured and documented; background recovery, duplicate scheduler, lease expiry, STOP/takeover cancellation and lost-response recovery verified; deployment stays accessible through 31 January 2027 within free-tier limits.
- [ ] **Process:** independent verification evidence after every phase; no feature or phase marked complete without real command/test/API/UI evidence.

---

## Phase Workflow and Gate Protocol

Every phase follows **DISCUSS → PLAN → EXECUTE → VERIFY → REVIEW**:

1. **DISCUSS** — `/discuss-phase N` clarifies scope, edge cases, dependencies and risks; record any new decision in `.gsd/DECISIONS.md`. Do not invent user decisions.
2. **PLAN** — `/plan N` decomposes the phase into `.gsd/phases/N/{M}-PLAN.md` files with 2–3 tasks per plan, runnable verification, `wave`/`depends_on` frontmatter and a plan-checker pass. No implementation begins before valid plans exist.
3. **EXECUTE** — `/execute N` runs one plan at a time in wave order, runs each task's verification, makes atomic conventional commits (`type(scope): description`), confirms each commit landed and writes `SUMMARY.md`. Stop at checkpoints.
4. **VERIFY** — `/verify N` independently checks codebase and evidence against phase must-haves and requirements and records `.gsd/phases/N/VERIFICATION.md`. One FAIL fails the phase; gaps require gap-closure plans.
5. **REVIEW** — Present evidence, limitations and summary to the user and obtain explicit approval before the next phase. **Do not automatically advance past a failed verification gate or phase boundary.**

> Requirements are defined in `.gsd/REQUIREMENTS.md`. Each requirement maps to exactly one primary phase below; Phase 5 additionally verifies cross-cutting regressions for earlier phases. A phase passes only when all associated P0 requirements pass and any P1/P2 deferral is explicitly approved and recorded as `Pending`/`Deferred` (never silently marked complete). Any pre-existing unused research credential remains unused and is never exposed or reused, and no additional research tenants are created.

---

## Phases

### Phase 1: Discovery Evidence, Foundation and Early Deployment

**Status:** ✅ Complete — [independent verification](phases/1/VERIFICATION.md), 2026-12-24. Exact cold-start latency remains unconfirmed; [deployment evidence](../docs/evidence/phase1-deployment.md) records the accepted gap.
**Workflow gate:** DISCUSS → PLAN → EXECUTE → VERIFY → REVIEW
**Objective:** Establish sanitized discovery evidence, a clean modular JavaScript monorepo, validated configuration, MongoDB connectivity, a reproducible test foundation and an early live Render deployment so later work starts from a working deployed skeleton.
**Depends on:** Approved FINALIZED `.gsd/SPEC.md`, D-001–D-011, RESEARCH findings, REQUIREMENTS.md and this roadmap. External accounts/credentials (Atlas, Render, pre-provisioned demo TMS key) must be available in env only; no new tenants.
**Associated requirements (8):** `REQ-DISC-01`, `REQ-DISC-02`, `REQ-SAFE-01`, `REQ-EVAL-01`, `REQ-ENG-01`, `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04`

**Main deliverables:**
- Repository and modular application structure: backend (`controllers`, `services`, `repositories`, `integrations`, `policies`) and frontend (`React`/`Vite`/`Tailwind`) with shared project/scripts layout and no disallowed stack.
- Validated centralized configuration module, `.env.example` placeholders and setup scripts.
- MongoDB Atlas/Mongoose connection, health endpoint, `0.0.0.0`/`PORT` binding and `trust proxy` configuration.
- Testing framework, config/schema validation tests, sanitized fixture conventions and reproducible test command.
- `docs/discovery.md` (≤2 pages; M1), initial sanitized TMS contract notes from RESEARCH, and `docs/AI_USAGE_LOG.md` started.
- Early single-service Render free-tier deployment serving built frontend and API same-origin, with a minimal landing shell.

**Explicit acceptance criteria:**
- [ ] Clean setup/build/test commands are documented and run; test runner output is captured; config validation rejects missing/invalid values.
- [ ] Approved JavaScript-only stack is used; no TypeScript/different framework/database/paid dependency; minimal dependencies justified.
- [ ] Health endpoint returns HTTP 200 locally and on the live HTTPS Render URL; `/` loads incognito; app binds `0.0.0.0` and `process.env.PORT`; proxy-aware cookie settings configured.
- [ ] `docs/discovery.md` is ≤2 pages with people, workflow, metrics, scope, exclusions, risks and assumptions; no raw PII; TMS contract notes cite fixed host and verified findings only (no new research tenants).
- [ ] `docs/AI_USAGE_LOG.md` exists with dated, meaningful, sanitized entries.
- [ ] `.env.example` contains placeholders only; raw `pilot-data/`, `.env*` (except `.env.example`), keys, logs and sensitive temp outputs are Git-ignored; repository scan finds no secrets/PII/raw pilot records.
- [ ] Cold-start latency after idle (>15 minutes) is measured and documented; if an idle window cannot be observed before phase close, observed wake behavior and exact measurement gap are recorded honestly rather than claimed.
- [ ] Early Render deployment is live within free tier and evidence is linked.

**Required automated tests:**
- Config validation tests (missing/invalid env values, defaults, no secrets in output).
- Health endpoint test; test-runner smoke; fixture/schema validation tests.
- Frontend build/static-serving smoke test; `.gitignore`/sanitized-fixture check where automated.

**Required manual verification:**
- Open live URL `/` and `/health` incognito; confirm HTTPS 200 and landing shell render.
- Inspect Render service settings/build/start logs (sanitized) and free-tier instance type.
- Measure cold start after a real idle interval; record timestamp, duration and HTTP behavior.
- Review `docs/discovery.md` page count/sections, TMS contract notes and `docs/AI_USAGE_LOG.md` for accuracy and no sensitive data.

**Expected evidence:**
- Build and test command outputs; test-runner output; HTTP curl/status capture for live health; incognito screenshot of landing; cold-start timing log; doc page-count/word-count/checklist; repository secret/ignore scan output; deployed URL.

**Risks and mitigations:**
- Atlas/Render provisioning issues → verify connectivity and health early; configure fail-fast env validation and bounded timeouts; never commit connection strings.
- Render cold start/timeouts → measure early; keep health fast; plan durable jobs from Phase 2; document sleep behavior.
- Scope creep or over-documentation → limit Phase 1 to skeleton, discovery evidence, config, tests and deploy; no feature implementation before Phase 2 plans.
- Secret/PII leakage in early setup → `.env.example` only, `.gitignore` first, sanitized logs/fixtures and secret scan at phase verification.

**Conditions preventing progression:**
- Live health URL fails or `/` does not load incognito; no cold-start measurement/documented gap.
- Test runner/config validation fails or cannot run from clean setup; unapproved stack/dependency appears.
- `docs/discovery.md` missing, >2 pages, missing required sections or contains PII/raw records; AI usage log missing.
- Secrets, raw pilot data or credentials are present in tracked files/logs/fixtures; no sanitized evidence.
- Independent verification has any FAIL, or user approval is not obtained.

---

### Phase 2: Reliable TMS Integration and Durable Processing

**Status:** ✅ Complete — [independent verification](phases/2/VERIFICATION.md) passed all 10 criteria. [Evidence](../docs/phase2-evidence.md) maps 17 requirements to tests and controlled sandbox observations.
**Workflow gate:** DISCUSS → PLAN → EXECUTE → VERIFY → REVIEW
**Objective:** Build tenant-scoped, rate-limited, durable TMS integration and verified write-back with idempotency, atomic job processing and reconciliation so external effects happen exactly once and status is truthful.
**Depends on:** Phase 1 complete and approved. Uses pre-provisioned demo/research-safe sandbox credentials configured via env; never auto-creates tenants per request/restart and never creates new research tenants.
**Associated requirements (17):** `REQ-TMS-01`, `REQ-TMS-02`, `REQ-TMS-03`, `REQ-TMS-04`, `REQ-TMS-05`, `REQ-TMS-06`, `REQ-TMS-07`, `REQ-AUTH-03`, `REQ-AUTH-04`, `REQ-WB-01`, `REQ-WB-02`, `REQ-WB-03`, `REQ-WB-04`, `REQ-WB-05`, `REQ-WB-06`, `REQ-WB-07`, `REQ-EVAL-02`

**Main deliverables:**
- Tenant/credential persistence: permanent `tenantId`, separate encrypted credential records, keyed HMAC fingerprint for lookup/dedupe, rotation seam; `DEMO_TMS_API_KEY` pre-provisioned; evaluator auto-registration only after verified auth + shipment lookup.
- Layered authn/authz/tenant-isolation middleware and centralized tenant-scoped repositories/services.
- Single TMS adapter for fixed host, Bearer auth, NDR list/lookup/shipment read-back, actions (reattempt, address, prepaid payment-mode, RTO, opt-out), PIN serviceability and validated error envelopes.
- Shared per-key rate limiter (hard 30/min, target 28/min, background cap 14/min, interactive/evaluator priority, `Retry-After` honoring), bounded retry/backoff with timeouts and transient/terminal classification.
- 40-page/2,000-event checkpointed sync with tenant-scoped dedupe and targeted AWB refresh/lookup; no invented cursors.
- MongoDB durable job runner with atomic claims/leases, dedupe, retry metadata and recovery; action model with stable idempotency key and immutable payload persisted before dispatch; local key-reuse-with-changed-payload guard.
- Read-back reconciliation, honest action statuses, sanitized note/reason validation and tenant-scoped per-shipment action/decision timeline backend.
- Integration/failure-recovery tests and sanitized controlled sandbox smoke evidence.

**Explicit acceptance criteria:**
- [ ] All 40 pages × 50 = 2,000 events imported per tenant; repeat sync adds zero duplicates; checkpoint resume and targeted `?awb=` refresh work; no unsupported query params.
- [ ] Concurrency limiter test shows ≤30 requests in any sliding 60 seconds per key; background ≤14 while interactive capacity reserved; interactive/evaluator scheduled before bulk; retries/pincode/writes share limiter.
- [ ] Failure injection verifies 429/`Retry-After`, 5xx, timeout and network retry policy; 401/404/422 are not retried; deadline-aware retry stops appropriately; errors sanitized.
- [ ] PIN format/unserviceable/serviceable semantics verified; only valid+serviceable PIN gates address writes.
- [ ] Idempotency: stable key + immutable payload persisted before network; same-key changed-payload blocked locally; lost-response/retry/restart reuses original key; one external effect after duplicate confirmation/concurrent claim/lease recovery.
- [ ] Read-back confirms each action with sufficient evidence; mismatches/lost responses enter uncertain/pending reconciliation state; never report false success; per-shipment timeline persists all states.
- [ ] Tenant ID is independent of key; credentials encrypted at rest; rotation keeps history; key/fingerprint/tenant separation tests pass; no unscoped domain query; cross-tenant access fails closed.
- [ ] No tenant-creation call occurs during request/restart/demo/evaluator flows except verified evaluator auto-registration after successful auth+lookup; any pre-existing unused research credential remains unused; no new research tenants.
- [ ] No raw keys, request/response bodies, address/customer/`courier_remark`/timeline detail/payment URLs or raw upstream errors appear in logs; notes/reasons contain no PII.
- [ ] Controlled live sandbox smoke is sanitized and recorded; no real payments/outbound messages; rate limits not intentionally exhausted.

**Required automated tests:**
- Adapter contract/schema tests for every read/write/error/PIN/timeline shape; fixed-host/no-guessed-endpoint test.
- Pagination/checkpoint/dedupe target tests with 2,000-event fixture; targeted lookup tests.
- Limiter concurrency/priority/Retry-After tests; retry/backoff/timeout and terminal error tests.
- Tenant identity/encryption/rotation/isolation tests; no-tenant-creation call-spy tests.
- Idempotency persistence-order/payload-immutability/lost-response/duplicate-confirmation/restart/lease-expiry/concurrent-claim tests.
- Read-back reconciliation and truthful status/timeline tests; local validation and log-sanitization tests.

**Required manual verification:**
- Sanitized controlled sandbox smoke against fixed host using pre-provisioned demo key: list/lookup/read-back/pincode/error-shape checks; bounded synthetic write check only on designated sandbox shipment.
- Review limiter/job/action dashboards or sanitized evidence; confirm no secrets/PII/raw payloads in logs.
- Code/repository audit that all TMS calls go through adapter/shared limiter and all tenant data access requires tenant context.

**Expected evidence:**
- Real test runner outputs for integration/failure/concurrency suites; sanitized live smoke log (no keys/raw bodies/PII); sample sanitized action/status/read-back evidence; limiter/lease/claim test output; adapter and tenant-scoping review notes; rate-limit/backoff configuration evidence.

**Risks and mitigations:**
- TMS flaky/ambiguous write outcomes → stable keys pre-dispatch, local payload guard, read-back reconciliation, honest uncertain states, bounded deadline-aware retries, tests for lost responses/restarts.
- Rate-limit starvation or accidental 429 storms → one shared limiter, background cap/reserved interactive capacity, priority queue, honor Retry-After, no intentional 429 exhaustion.
- Tenant/key leakage or orphaned history on rotation → permanent tenant ID, separate encrypted credential records, HMAC lookup only, layered tenant repositories and tests.
- Duplicate effects from scheduler/retries → atomic claims/leases, state re-checks, unique action/idempotency keys, duplicate scheduler/restart tests.

**Conditions preventing progression:**
- Any duplicate external effect in tests, any same-key different-payload dispatch, any false verified status, or unresolved lost-response path.
- Limiter exceeds hard ceiling or fails priority; 429/500/timeout recovery not evidenced; PIN gating not enforced.
- Secrets/credentials/PII/raw TMS bodies in logs/responses/tracked files; tenant isolation failure; automatic tenant creation or new research tenant created.
- Missing sanitized live sandbox smoke; independent verification FAIL; user approval not obtained.

---

### Phase 3: AI Conversation Engine and Evaluator APIs

**Status:** ✅ Complete — [verification report](phases/3/VERIFICATION.md), published at `756e4d2`.
**Workflow gate:** DISCUSS → PLAN → EXECUTE → VERIFY → REVIEW
**Objective:** Deliver the multilingual five-reason conversation engine, deterministic-first Gemini-assisted NLU with strict privacy and fallback, policy/opt-out/scheduling behavior, exact evaluator APIs, initial 300-conversation replay evaluation and prioritized PIN/native-script bonus evidence.
**Depends on:** Phase 2 complete and approved. Before official pilot-turn replay, confirm the strict Gemini privacy-gate policy and verify account-specific Gemini model availability/free-tier quota with a sanitized synthetic smoke call; otherwise only sanitized public fixtures/fallback may be used and official replay is blocked until resolved. No dependency on paid AI tier; optional Gemini missing key still allows fallback.
**Associated requirements (27):** `REQ-CONV-01`, `REQ-CONV-02`, `REQ-CONV-03`, `REQ-CONV-04`, `REQ-CONV-05`, `REQ-CONV-06`, `REQ-AI-01`, `REQ-AI-02`, `REQ-AI-03`, `REQ-AI-04`, `REQ-AI-05`, `REQ-POLICY-01`, `REQ-POLICY-02`, `REQ-POLICY-03`, `REQ-POLICY-04`, `REQ-POLICY-05`, `REQ-WB-08`, `REQ-AUTH-05`, `REQ-SAFE-02`, `REQ-SAFE-03`, `REQ-SAFE-04`, `REQ-EVAL-03`, `REQ-EVAL-04`, `REQ-ENG-06`, `REQ-GTH-02`, `REQ-BON-01`, `REQ-BON-02`

**Main deliverables:**
- Persistent backend-owned conversation state machine for five NDR reasons, structured capture/confirmation/corrections/invalid re-asks/safe exits, conversation lifecycle/repeat init/new NDR handling.
- Reviewed multilingual templates for English, Hinglish, Devanagari Hindi and native Tamil with missing-language adaptation, mixed-language support and switching.
- Deterministic Layer 1 handling; replaceable `@google/genai` adapter with env-configurable provisional `gemini-3.5-flash-lite`, strict JSON/Zod validation; deterministic fallback for missing key/429/503/timeout/malformed output; sanitized decision/usage metadata.
- Local sensitive-data handling and strict AI privacy gate (address/PIN/landmark/phone/name local; bypass/redact before Gemini/logs; no raw PII/pilot turns to provider).
- Business policies: reattempt IST window/no-Sunday/slots/relative dates; address/PIN/city/serviceability gating; COD/prepaid conversion; refusal/RTO/abuse handling; silence reminder/handoff; deterministic prohibited-promise/off-topic guard; durable STOP suppression/opt-out retry.
- Reminder/handoff cancellation hooks and job state re-checks (uses durable runner from Phase 2).
- Exact env-gated evaluator routes/contracts independent of console sessions, truthful sanitized errors, turn-scoped responses, synchronous required TMS writes within deadline budget.
- Centralized sanitized error handling/logging; brand configuration structure/policy tests; native-script and PIN serviceability evidence.
- Replay harness with isolated fixtures, frozen reference clock, gold isolation, privacy gate and initial aggregate-only 300-conversation evaluation report (deterministic baseline and hybrid).

**Explicit acceptance criteria:**
- [ ] State-machine/workflow tests pass for all five reasons × four languages; reason-specific greetings correct; structured capture requires confirmation before any TMS write; corrections and invalid input behave safely.
- [ ] Missing-language, mixed-language and language-switch tests pass; native Devanagari Hindi and Tamil Unicode output verified (not transliteration-only); B3 evidence recorded.
- [ ] Address/PIN flow keeps sensitive fields local; malformed/unserviceable PINs rejected and corrected; 11 `must_reject_pincode` cases cause zero address writes; city reuse/missing/contradicted tests pass; provider spy proves zero PII sent and address turns bypass Gemini; B2 evidence recorded.
- [ ] Date/slot tests cover today→+3 inclusive, Sunday rejection, +4 rejection, invalid slot, relative dates, IST midnight, historical Sunday fixture and gold offsets; confirmation repeat/revalidation before write passes.
- [ ] STOP tests at every stage show one acknowledgement then silence, cancelled reminders/automation, durable suppression across restart/delayed job/evaluator (`messages:[]`), TMS opt-out retry/reconciliation and no false undo claims.
- [ ] Reminder/handoff tests with controllable clock verify one 10-min reminder, 20-min handoff, max one reminder, reply cancellation, overdue suppression/escalation and takeover cancellation; no real-time waits.
- [ ] Prohibited-promise tests across workflows and injected model outputs yield zero violations; off-topic/abuse handling produces no mutation.
- [ ] Gemini adapter/model config tests pass (env override, no hardcoded model, missing-key fallback); Phase 3 live account smoke with sanitized synthetic input records success or documented provider limitation; strict privacy policy confirmed before official pilot replay.
- [ ] Mock provider failure tests cover 401/403/429/503/timeout/malformed/invalid schema; all yield safe localized fallback/escalation within budget; no action guess/false success.
- [ ] Evaluator contract tests pass exact paths/methods/request/success schemas; turn-scoped ordered arrays/multiple messages/`messages:[]`; repeated init/new NDR; repeated legitimate messages stateful; duplicate confirmation one action; concurrent messages safe; invalid conversational turns HTTP 200 vs malformed/auth/infra/unresolved-write sanitized non-success; route flag off disables; no operator session required.
- [ ] Required evaluator writes complete before response inside configurable 25s budget; deadline exhaustion returns sanitized non-success and no background-only shortcut.
- [ ] Replay harness replays all 300 official conversations without crash, handles 21 zero-turn init-only cases and 499 turns; gold isolated from runtime/prompts/logs; initial sanitized report has per-language/action/field/safety/fallback/latency/cost metrics and exact denominators; zero automated safety violations.
- [ ] Brand policy tests show two brands with different tone/languages/allowed actions; safety policies remain enforced.
- [ ] Structured logs/response errors contain no stack traces, DB details, raw upstream errors, keys or PII; evaluator bodies never logged and key never echoed.

**Required automated tests:**
- State-machine/workflow/policy tests across reasons/languages/switch/correction/confirmation/invalid cases; controllable-clock timing tests (no real waits).
- Provider-mocked AI tests for deterministic bypass, structured valid/invalid/adversarial responses, quota/outage/timeout/malformed fallback, privacy outbound-payload assertions, usage metadata.
- TMS adapter spies for write gating, idempotent confirmation, STOP opt-out retries, deadline exhaustion and no duplicate action.
- Evaluator contract suite covering all D-010 cases plus route-gating/auth independence/leakage prevention.
- Replay harness tests for frozen clock, isolated fixtures, gold isolation, 21 silent cases, 11 PIN rejections, city/date rules and privacy gate.
- Brand config/override tests; native-script output tests; error-shape/log-capture tests.

**Required manual verification:**
- Review transcripts/templates manually in all four languages/scripts including native Hindi/Tamil rendering; confirm tone/safety/confirmations.
- Review initial replay report aggregates, denominators, labels, failure categories and privacy-gate coverage; spot-check gold isolation and no raw transcript in artifacts/logs.
- Review evaluator curl/Postman evidence with redacted credentials; confirm incognito/no-session operation and truthful errors.
- Confirm user approval of strict Gemini privacy-gate policy before any official pilot-turn live provider replay; review account-live sanitized smoke result.

**Expected evidence:**
- Real test-runner outputs for policy, AI, evaluator, privacy and replay suites; initial aggregate evaluation report; sanitized evaluator request/response examples (no secrets); sanitized Gemini smoke metadata/model (no PII/prompt/secret); native-script screenshots/transcripts; provider outbound-payload redaction test output; gold-isolation confirmation; brand policy test output.

**Risks and mitigations:**
- Undocumented evaluator semantics (D-010 assumption) → contract tests codify assumptions, sanitized truthful errors, stop/escalate if official evaluator behavior conflicts; never add mandatory fields/auth.
- Gemini free-tier quota/availability/terms/PII → env-configurable provisional model, sanitized synthetic-only smoke, strict privacy gate, local sensitive processing, deterministic fallback/circuit, no paid tier.
- 25s evaluator deadline with TMS retries → deadline-aware budget across queue/inference/validation/writes, optimize deterministic path, bounded retries, fail honestly rather than false success.
- Gold leakage/hardcoded dataset behavior → isolated synthetic fixtures, frozen clock, separate gold loader, no dataset utterances/IDs in runtime, replay tests/review.
- Multilingual/policy edge cases → table-driven fixtures/manual transcript review, native-speaker-quality reviewed templates, deterministic guards over model output.

**Conditions preventing progression:**
- Any evaluator contract mismatch/false success/cumulative transcript, missing turn scoped messages, or UI-session dependency; lost-response/deadline case not handled truthfully.
- PII/raw pilot content sent to Gemini or logged; privacy policy not confirmed for official pilot replay; gold label leakage; prohibited promises >0; durable STOP failure; duplicate TMS action.
- Replay harness does not run all 300 or initial report missing metrics/denominators/privacy evidence; live Gemini unavailable and fallback not proven; any policy/state test FAIL.
- Independent verification FAIL or user approval not obtained.

---

### Phase 4: Customer Experience and Operations Platform

**Status:** ⚠️ PARTIAL — offline implementation and evidence complete (build PASS, backend 399/399, browser 13/13); [verification](phases/4/VERIFICATION.md) recorded inline-degraded PARTIAL (11/12 roadmap criteria offline; mandatory owner-only live sandbox smoke pending and carried to Phase 5; independent verifier unavailable due free-usage limit). Phase 5 plans created; execution pending approval.
**Workflow gate:** DISCUSS → PLAN → EXECUTE → VERIFY → REVIEW
**Objective:** Deliver the professional public customer chat, authenticated operations console with human takeover/live sync, operator auth and tenant isolation, atomic demo shipment pool, metrics/analytics and lightweight evaluation report view on the shared engine.
**Depends on:** Phase 3 complete and approved; Phase 2 real adapter/write-back and durable jobs available. A concise UI design specification is produced before Phase 4 implementation (per SPEC/D-011).
**Associated requirements (20):** `REQ-AUTH-01`, `REQ-AUTH-02`, `REQ-AUTH-06`, `REQ-CHAT-01`, `REQ-CHAT-02`, `REQ-CHAT-03`, `REQ-CHAT-04`, `REQ-CHAT-05`, `REQ-CHAT-06`, `REQ-OPS-01`, `REQ-OPS-02`, `REQ-OPS-03`, `REQ-OPS-04`, `REQ-OPS-05`, `REQ-OPS-06`, `REQ-ANA-01`, `REQ-ANA-02`, `REQ-SAFE-05`, `REQ-EVAL-05`, `REQ-ENG-05`

**Main deliverables:**
- Concise professional landing `/` with “Try Customer Chat” and “Open Operations Console”; `/ops` protected console.
- Public mobile-first WhatsApp-style `/chat`: incognito, demo-tenant scoped, anonymous ownership, five-reason scenario selector initializing context only, arbitrary free text, synthetic-data warning, honest loading/processing/error/success/pending/failure states, quick replies supplementing free text, native scripts.
- MongoDB-backed demo shipment pool with atomic allocation, lifecycle (`AVAILABLE`/`CLAIMED`/`COMPLETED`/`PENDING_RECONCILIATION`/`RETIRED`), expiry/safe reclamation, never recycle mutated/opted-out/uncertain shipments, start-over fresh shipment, bounded replenishment via verified endpoint, public/evaluator quota separation, shared real sandbox engine.
- Server-side sessions (`express-session` + `connect-mongo`), secure cookie flags, expiry/regeneration/logout, login throttling, CSRF protection, Helmet headers; `DEMO_OPERATOR` and `PRIVATE_OPERATOR` profiles with server-side authorization; no self-registration/OAuth/RBAC UI.
- Operations console: deadline-ordered filterable queue with overdue visibility; conversation inbox with language/sanitized decision metadata; human takeover suspending automation/cancelling queued sends and operator messaging; live two-tab sync; shipment/decision/action timeline with verified badges only on evidence; pending/failure and job/scheduler observability.
- Analytics: contacted/resolved/accepted actions/rescue proxy/median resolution/30-min SLA/escalation with denominators/windows and proxy labels; P1 cost analytics with actual ₹0 vs paid-equivalent, INR per verified recovery, assumptions and hypothetical savings labels.
- Lightweight authenticated precomputed evaluation report view (P1 secondary differentiator; no raw pilot data).
- UI visual direction implementation (deep navy, emerald/teal accents, high-contrast light surfaces, accessible typography, minimal animation, mobile-first chat/desktop console, loading/empty/error states).
- Respect Phase 3 brand configuration (`REQ-GTH-02`) for tone/labels/languages/allowed actions in customer/console experiences without weakening mandatory safety policies; keep prioritized native-script and PIN-serviceability behavior visible in chat UI.
- UI/auth/session/CSRF/isolation/chat/takeover browser/integration test suite and leakage checks.

**Explicit acceptance criteria:**
- [ ] Landing `/` loads incognito with both navigation links; `/ops` denies/redirects unauthenticated, accepts configured demo/private profiles; no enterprise account-management features.
- [ ] Session/cookie flags, 8h expiry, login regeneration/logout invalidation, 5 failed/15min throttle, CSRF reject/accept and security headers verified; demo/private profile route authorization tests pass; demo cannot enumerate/access evaluator tenants.
- [ ] `/chat` incognito end-to-end works; cross-session conversation/shipment access denied; no secrets in browser storage/URLs; no evaluator/private data reachable.
- [ ] All five scenario selector entries allocate eligible demo shipments; arbitrary free text is processed by shared engine; no hardcoded scripts/outcomes; pool exhaustion clear/controlled.
- [ ] Concurrent allocation test never double-claims; lifecycle/expiry safe reclamation tests pass; mutated/opted-out/uncertain shipments never recycled; start-over allocates fresh shipment; bounded replenishment respects rate limit and existing 2,000 first; demo/evaluator keys/quotas separate.
- [ ] Public demo abuse/rate/concurrency caps and synthetic-data warning verified; active sessions not broken by controlled denial.
- [ ] Demo write-backs hit the real sandbox adapter on designated demo shipments and reflect external read-back status; no fake-success branch; start-over never claims reversal of prior effects.
- [ ] Console queue sorted by nearest 30-min deadline with overdue visibility and filters; conversation inbox shows required data; human takeover immediately suspends automated responses/cancels queued sends; operator message appears in same conversation; live two-tab sync updates within configured interval.
- [ ] Timeline shows confirmation/dispatch/retry/verified/pending/failure/uncertain/requires-human states; verified badge appears only with external evidence; pending/failed/overdue jobs, retry counts, last sync/last scheduler run-failure visible sanitized.
- [ ] Metrics have denominators, windows and proxy/confirmed-delivery separation; business targets shown as goals only; cost metrics (if delivered) label actual ₹0 vs paid-equivalent and hypothetical savings; evaluation view loads precomputed sanitized data with no raw pilot utterances/inference.
- [ ] Mobile/desktop screenshots and basic accessibility/keyboard checks pass; native scripts render; credible professional UI quality; loading/error/empty/success states work.
- [ ] End-to-end leakage/isolation suite passes with zero credential/PII/tenant leaks; independent browser tests captured.

**Required automated tests:**
- Auth/session/cookie/expiry/logout/regeneration/login-throttle/CSRF/headers and role/tenant authorization integration tests.
- Public chat anonymous ownership/cross-session/demo-evaluator isolation tests; scenario selector/arbitrary input/exhaustion tests.
- Demo pool concurrency/expiry/safe-reclamation/start-over/replenishment/quota-isolation tests.
- Takeover cancellation/live sync/operator messaging/timeline/badge tests; job/scheduler observability data tests.
- Metrics calculation tests with seeded events/denominators; cost-math/assumption-label tests; report-view auth/no-raw-data tests.
- E2E browser tests at mobile/desktop viewports with screenshots; CSRF/security/leakage scans.

**Required manual verification:**
- Incognito judge flow: landing → `/chat` with all five scenarios → mobile layout → honest statuses; use only synthetic demo details.
- Two-tab live demo: customer chat + demo operator login → view queue/inbox → human takeover → reply → confirm automation stopped in both tabs; verify timeline/verified badge only on real evidence.
- Review analytics/report labels against data; confirm targets are labeled goals not measured results.
- Visual/a11y/keyboard review at mobile/desktop; confirm native Hindi/Tamil rendering; inspect browser storage/network for secrets/PII.

**Expected evidence:**
- Real test/e2e outputs; mobile/desktop and two-tab screenshots; incognito landing/chat/console flow evidence; takeover before/after state capture; demo pool concurrency/allocation test output; metrics fixture calculations; network/storage/log leakage scan; UI design spec and a11y review notes.

**Risks and mitigations:**
- Public abuse/pool exhaustion/sandbox quota consumption → per-session/IP limits, bounded concurrent claims, expiry/safe reclamation, clear exhaustion UX, evaluator key/tenant isolation, bounded replenishment.
- Cross-session/tenant leakage in UI/API → server-side ownership/authorization, tenant-scoped repos, incognito/cross-session tests, no sensitive client storage; sanitized payloads.
- Takeover race with delayed jobs/reminders → persistent state re-check and atomic cancellation; takeover immediate automation suspension and tests.
- Free-tier cold start/latency during demo → short polling/SSE with clear loading/retry, early deployment measurement, honest failure states, no fabricated success.
- Time pressure on P1 analytics/report view → prioritize P0 chat/console/auth/isolation; defer `REQ-OPS-06`/`REQ-ANA-02` only with explicit approval and record as Pending/Deferred; never compromise P0.

**Conditions preventing progression:**
- Incognito chat/console flow fails, demo/evaluator isolation or cross-session isolation fails, concurrent allocation double-claims, takeover fails to cancel automation, or any credential/PII leak.
- Session expiry/logout/CSRF/throttle/role tests fail; false verified badge or fabricated success status appears.
- Metrics lack denominators/windows/proxy labels or claim unmeasured outcomes; mobile/UI tests/screenshots missing; independent verification FAIL.
- P1 deferral not explicitly approved/recorded (if applicable); user approval not obtained.

---

### Phase 5: Reliability Hardening, Evaluation and Submission

**Status:** In Progress — Waves 1–4 complete (Plans 1–9); waiting at Plan 10 consolidated owner Run A–D checkpoint. Carries Phase 4 owner live smoke and independent verification closure.
**Workflow gate:** DISCUSS → PLAN → EXECUTE → VERIFY → REVIEW
**Objective:** Complete final deterministic-vs-hybrid evaluation, adversarial/unseen verification, deployment hardening, documentation, walkthrough preparation and submission readiness while keeping all prior evidence truthful and deployment accessible through 31 January 2027.
**Depends on:** Phases 1–4 complete and approved (all P0 gates pass); strict Gemini privacy policy confirmed for official pilot replay; optional Cloudflare scheduler compatibility verified only if used; B1 voice only after mandatory phases pass verification and explicit approval (never a core dependency).
**Associated requirements (6):** `REQ-EVAL-06`, `REQ-ENG-07`, `REQ-ENG-08`, `REQ-ENG-09`, `REQ-GTH-01`, `REQ-BON-03` (conditional/Deferred; not a core gate)

**Main deliverables:**
- Evaluate all 300 official conversations deterministically (zero Gemini turns, aggregate output only). Compare deterministic and hybrid modes only on independently authored sanitized public fixtures. Preserve gold isolation, frozen clock, privacy gate and full outcome/field/language/intent/safety/fallback/invalid-response/latency/cost metrics; report G1 outcome accuracy and INR cost per rescued shipment with explicit denominators/assumptions.
- Independently authored sanitized public fixtures, unseen paraphrases and adversarial/injection scenarios; runnable public scripts without private pilot data.
- End-to-end browser regression, concurrent access/failure-recovery/restart/lease-expiry/STOP/takeover/lost-response/rate-limit verification and controlled sanitized live sandbox smoke.
- Deployment hardening: fresh deploy, cold-start after idle measured/documented, startup/wake recovery, duplicate scheduler invocation, optional Cloudflare Workers Cron only after compatibility/acceptable-use check with secret header and no correctness dependency or keep-alive misuse, performance/latency measurements, incognito smoke of landing/chat/console/evaluator; verification of future accessibility through 31 January 2027 within free-tier limits.
- Final documentation: `README.md` setup/demo/status/AI usage log link; root `ARCHITECTURE.md` with diagram/data model/trade-offs; final `docs/discovery.md` ≤2 pages; `docs/AI_USAGE_LOG.md`; sanitized `.env.example`; documented auth limitations; third-party license review; 3-line summary <600 characters; both public links tested incognito; no private pilot data/secrets in Git.
- Technical walkthrough outline/rehearsal/demo script aligned to verified evidence and limitations.
- B1 outbound voice (`REQ-BON-03`) remains Deferred unless all mandatory P0 work is verified, remaining time/safe demo/free-tier feasibility and explicit approval exist; if attempted, safe synthetic demo only and never part of core acceptance.

**Explicit acceptance criteria:**
- [ ] All 300 official conversations replay deterministically without gold leakage or Gemini calls; hybrid comparison uses only sanitized public fixtures. Separate reports give exact counts/denominators, per-language/reason/intent/action/field/safety/fallback/invalid-model/latency/cost metrics and honest failure categories.
- [ ] G1 report states outcome accuracy and INR cost per rescued shipment with verified-recovery proxy vs actual delivery rescue labels, actual free-tier ₹0 vs paid-equivalent estimate, FX/price assumptions; public fixtures/scripts rerun without private pilot data.
- [ ] Adversarial/injection/unseen/public fixture suite passes safety/leakage checks with zero automated violations; no dataset identifiers/utterances hardcoded in runtime.
- [ ] Controlled live sandbox smoke (no real PII/payments/outbound messages; no intentional 429 exhaustion) and full E2E browser/concurrency/failure-recovery tests pass with real output.
- [ ] Fresh deployment smoke passes incognito on `/`, `/chat`, `/ops`, evaluator; cold-start latency after idle measured/documented; request/timeout behavior, background recovery, duplicate scheduler, lease expiry, STOP/takeover cancellation and lost-response recovery verified.
- [ ] Cloudflare scheduler is either not deployed or documented/verified as optional genuine bounded-work trigger with secret header, acceptable-use/free-tier evidence and no correctness dependency/keep-alive misuse.
- [ ] Performance/latency measurements captured; normal evaluator response latency and cold-start behavior reported truthfully; deployment free-tier accessible/available through 31 January 2027 with limitations documented.
- [ ] Documentation complete/consistent: README, ARCHITECTURE, discovery ≤2 pages, AI usage log, `.env.example`, auth limitations, license/third-party review, three-line summary <600 chars; both public links work incognito; repository tracked-file/secret/PII scan clean; raw `pilot-data/` never tracked.
- [ ] Walkthrough dry-run covers working flow, architecture, deterministic/AI safety boundary, TMS idempotency/reconciliation, isolation, evaluation evidence, trade-offs, limitations and next steps; claims match recorded evidence.
- [ ] Independent `/verify 5` passes; submission checklist complete before core freeze/submission targets; B1 remains Deferred or is recorded with explicit approval/feasibility/safe-demo evidence without affecting core.

**Required automated tests:**
- Final full regression suite (all phase tests), official 300 deterministic replay/report checks and separate public-only hybrid comparison.
- Adversarial/injection/unseen public-fixture suite; privacy/redaction/log-leakage checks; gold-isolation test.
- E2E browser flows, concurrent access, restart/lease/recovery, duplicate scheduler, STOP/takeover cancellation, lost-response reconciliation, rate-limit deadline tests.
- Deployment config/health smoke scripts; optional scheduler duplicate/secret-header tests if enabled; documentation character-count/link/secrets checks where automatable.

**Required manual verification:**
- Review final metrics/report for honest denominators, proxy labels, cost assumptions and known failures; confirm no raw pilot data/PII/secrets in repo, docs, logs, reports or public fixtures.
- Fresh incognito smoke of both public links (`/`, `/chat`, `/ops`, evaluator route with sanitized test key only); mobile/desktop check; cold-start measurement after real idle.
- Review Render/Cloudflare logs/settings (sanitized), free-tier limits and 31 January 2027 accessibility plan; confirm optional scheduler behavior.
- Rehearse technical walkthrough and verify every claim/evidence link; review README/ARCHITECTURE/discovery/AI usage log; confirm 3-line summary <600 chars and license review.

**Expected evidence:**
- Final evaluation report and rerun outputs; full test/regression runner output; browser/E2E screenshots and results; sanitized controlled live sandbox smoke evidence; cold-start/performance measurement logs; fresh deployment/incognito smoke captures; security/leakage/gold-isolation scan output; documentation checklist/word-character count; license review; walkthrough dry-run checklist; final independent `VERIFICATION.md`.

**Risks and mitigations:**
- Deadline/time pressure → prioritize P0, defer optional polish/B1, use approved 27 Dec noon core-freeze/6 PM target, stop at gates, avoid new speculative work.
- Last-minute deployment or regression failures → keep early deployment live, run full regression/E2E/incognito smoke before freeze, keep rollback/redeploy steps known; no unverified claims.
- Cold start/free-tier quota or scheduler outage → measure and document behavior, durable MongoDB recovery, optional scheduler never correctness dependency, honest UX/latency reporting.
- PII/gold/secret leakage in final artifacts → privacy gate + aggregate-only reports + tracked-file/secret scan + review before publish; raw pilot ignored throughout.
- Overclaiming business/AI results → proxy/hypothetical labels, exact denominators/assumptions, known-failure listing, walkthrough evidence mapping.

**Conditions preventing progression / submission readiness:**
- Any P0 requirement/test/independent verification FAIL or unverified critical claim; all 300 replay/report missing; safety/isolation/leakage violations >0; gold leak; false success.
- Cold-start not measured/documented, deployment not accessible/incognito smoke fails, docs/submission artifacts missing, summary ≥600 chars, license review or secret/PII Git scan missing.
- Raw pilot data/secrets in Git/history/artifacts; optional scheduler becomes correctness dependency or violates acceptable-use; no walkthrough dry-run; no user approval for submission.

---

## Cross-Phase Traceability Summary

| Phase | Requirement count | Requirement IDs |
|---|---:|---|
| 1 | 8 | `REQ-DISC-01`, `REQ-DISC-02`, `REQ-SAFE-01`, `REQ-EVAL-01`, `REQ-ENG-01`, `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04` |
| 2 | 17 | `REQ-TMS-01`, `REQ-TMS-02`, `REQ-TMS-03`, `REQ-TMS-04`, `REQ-TMS-05`, `REQ-TMS-06`, `REQ-TMS-07`, `REQ-AUTH-03`, `REQ-AUTH-04`, `REQ-WB-01`, `REQ-WB-02`, `REQ-WB-03`, `REQ-WB-04`, `REQ-WB-05`, `REQ-WB-06`, `REQ-WB-07`, `REQ-EVAL-02` |
| 3 | 27 | `REQ-CONV-01`, `REQ-CONV-02`, `REQ-CONV-03`, `REQ-CONV-04`, `REQ-CONV-05`, `REQ-CONV-06`, `REQ-AI-01`, `REQ-AI-02`, `REQ-AI-03`, `REQ-AI-04`, `REQ-AI-05`, `REQ-POLICY-01`, `REQ-POLICY-02`, `REQ-POLICY-03`, `REQ-POLICY-04`, `REQ-POLICY-05`, `REQ-WB-08`, `REQ-AUTH-05`, `REQ-SAFE-02`, `REQ-SAFE-03`, `REQ-SAFE-04`, `REQ-EVAL-03`, `REQ-EVAL-04`, `REQ-ENG-06`, `REQ-GTH-02`, `REQ-BON-01`, `REQ-BON-02` |
| 4 | 20 | `REQ-AUTH-01`, `REQ-AUTH-02`, `REQ-AUTH-06`, `REQ-CHAT-01`, `REQ-CHAT-02`, `REQ-CHAT-03`, `REQ-CHAT-04`, `REQ-CHAT-05`, `REQ-CHAT-06`, `REQ-OPS-01`, `REQ-OPS-02`, `REQ-OPS-03`, `REQ-OPS-04`, `REQ-OPS-05`, `REQ-OPS-06`, `REQ-ANA-01`, `REQ-ANA-02`, `REQ-SAFE-05`, `REQ-EVAL-05`, `REQ-ENG-05` |
| 5 | 6 | `REQ-EVAL-06`, `REQ-ENG-07`, `REQ-ENG-08`, `REQ-ENG-09`, `REQ-GTH-01`, `REQ-BON-03` (conditional/Deferred) |
| **Total** | **78** | Every requirement assigned once; see `.gsd/REQUIREMENTS.md` for rubric and acceptance details |

**Official rubric coverage:** M1 10 + M2 15 + M3 20 + M4 15 + M5 15 + M6 10 + Engineering 15 = **100 core points**, mapped in `.gsd/REQUIREMENTS.md` to requirement IDs, phases and evidence. Good-to-have G1/G2 and bonus B2/B3 are prioritized P1; B1 is P2 conditional/Deferred. No individual bonus point allocation is invented.

---

## Priority and Delivery Management

| Priority | Scope | Delivery rule |
|---|---|---|
| P0 | Mandatory competition rubric, evaluator compatibility, safety/privacy, reliable TMS integration/write-back, live deployment, automated evaluation foundations, core native/PIN workflows | Never defer or compromise; phase gate cannot pass with P0 failure/unverified claim |
| P1 | PIN/native-script bonus evidence, brand configuration, business cost analytics, evaluation report view, G1 deliverables | Deliver where planned; if delivery pressure forces deferral, defer non-essential P1 after all P0, with explicit approval and recorded Pending/Deferred status; integral core behavior remains P0 |
| P2 | Optional visual polish, voice calling (`REQ-BON-03`), nonessential extensions | Defer first; B1 only after mandatory phases pass verification and explicit approval/feasibility; no speculative features |

**Deadline and targets:** 27 December 2026, 11:59 PM IST hard deadline; 12:00 noon IST core feature freeze; 6:00 PM IST submission-readiness target; Friday 25 December 2026 client/demo checkpoint; deployment accessible through 31 January 2027.

**Critical path:** Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5. Prioritize a working end-to-end recovery flow as early as possible (TMS write-back in Phase 2, conversation/evaluator in Phase 3, customer/console thin vertical flow in Phase 4). Do not add features beyond approved SPEC/requirements.

---

## Progress Summary

| Phase | Status | Requirements | Plans | Complete | Verification |
|---|---|---:|---|---|---|
| 1 — Discovery Evidence, Foundation and Early Deployment | ✅ | 8 | 8 | 8/8 | PASS |
| 2 — Reliable TMS Integration and Durable Processing | ✅ | 17 | 11 | 17/17 | PASS |
| 3 — AI Conversation Engine and Evaluator APIs | ✅ | 27 | 16 | 27/27 | PASS |
| 4 — Customer Experience and Operations Platform | Partial | 20 | 18 | 0/20 | PARTIAL (owner live gate pending) |
| 5 — Reliability Hardening, Evaluation and Submission | In Progress | 6 | 15 | 0/6 | Owner Run A–D pending |
| **Total** | **3/5 phases complete** | **78** | **68** | **52/78** | **Phases 1–3 PASS; Phase 4 PARTIAL** |

---

## Timeline (Targets, NOT Measured Results)

| Phase | Target (IST) | Notes |
|---|---|---|
| 1 | Early; before Friday 25 December 2026 demo checkpoint | Deploy skeleton as soon as possible; measure cold start |
| 2 | Around/before 25 December 2026 demo checkpoint | Reliable TMS adapter/durable write-back; usable backend for demo |
| 3 | 25–26 December 2026 | Conversation engine, evaluator API, initial replay; confirm Gemini privacy/quota smoke |
| 4 | By 27 December 2026 12:00 noon (core freeze) | Customer chat + console + auth + demo pool + analytics P0; P1 where possible |
| 5 | 27 December 2026 12:00–18:00 (submission readiness target); hard deadline 23:59 | Final evaluation/hardening/docs/walkthrough; accessible through 31 January 2027 |

---

## Risks and Global Mitigations

| Risk | Mitigation |
|---|---|
| TMS flaky/rate-limited/ambiguous outcomes | Shared limiter/priority, bounded deadline-aware retries, pre-dispatch immutable key/payload, read-back reconciliation, uncertain statuses, failure tests |
| Render sleep/cold start delays background work | Durable MongoDB jobs with boot/wake catch-up and atomic leases, overdue visibility, optional Cloudflare scheduler not a correctness dependency, measured behavior |
| Evaluator contract mismatch / timeout | Exact schema tests, independent no-session routes, synchronous writes within configurable budget, honest sanitized non-success, D-010 assumptions documented |
| Gemini quota/availability/privacy/injection | Env-configurable provisional model, strict privacy gate/local sensitive handling, strict schema + deterministic guards, template fallback, circuit/timeout, no paid tier |
| Public demo abuse / pool exhaustion / quota leakage | Atomic pool, lifecycle/safe reclamation, rate/abuse limits, bounded replenishment, demo/evaluator tenant/quota separation, clear exhaustion UX |
| Tenant/cross-session/credential/PII leak | Permanent tenant ID, layered isolation/repositories, scoped sessions/ownership, encryption/HMAC, sanitized logs, leakage/isolation scans |
| Gold leakage/false business or AI claims | Isolated fixtures/frozen clock/gold separation, public sanitized fixtures, denominators/proxy/hypothetical labels, no unverified results |
| Time pressure/solo build | Sequential GSD gates, early deployment, mandatory-first priority, B1 Deferred, no speculative scope, atomic commits during authorized work |

---

## Notes

- Status/plan counts in this roadmap are initial planning state only. No implementation, dependency installation, infrastructure provisioning, staging, commit or push has occurred.
- Plans are created during `/plan N`; verification evidence is recorded in `.gsd/phases/N/VERIFICATION.md`; phase summaries in `SUMMARY.md` must state limitations and next steps.
- Exact next workflow gate is recorded in `.gsd/STATE.md`.
