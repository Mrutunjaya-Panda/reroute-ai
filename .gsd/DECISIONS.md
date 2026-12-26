# DECISIONS.md — Architecture Decision Records

> **Purpose**: Log significant technical decisions and their rationale.

---

## [DECISION-001] Use the official pilot pack locally for discovery and evaluation

**Date**: 2026-12-24
**Status**: Accepted

### Context
The India AI Open Round 2 pilot pack includes a client brief, kickoff transcript, 2,000 NDR events and 300 labelled customer conversations. The pack is supplied for evaluation, not for publication. The initial question asked whether to use a self-authored replay corpus or the official 300-example corpus.

### Decision
Use **Option B**. The official pack stays in `pilot-data/`, which is excluded from Git. Discovery uses the briefs and aggregate-only analysis of both JSONL files. The evaluation harness will replay all 300 official sample conversations with gold labels isolated from runtime inference and business logic. Independently authored, sanitized fixtures and reproducible evaluation scripts will be committed so public reviewers can run tests without the private pilot data.

### Rationale
- Measures against the organizers' actual gold outcomes rather than only self-authored scenarios.
- Preserves privacy and legal constraints by keeping raw pilot files and personal data out of Git, prompts, logs and agent context.
- Separate public fixtures keep the repository testable for reviewers.

### Consequences
- Any script that reads `pilot-data/` must emit aggregates or redacted output only.
- Evaluation code must not read gold fields during inference.
- Dataset-specific identifiers, customer utterances and expected outputs must never be hardcoded into application logic.
- Sandbox integration must still be verified separately against live endpoints.

### Alternatives Considered
- **A) Self-authored corpus only** — feasible and public, but would not measure against the official 300 conversations.
- **C) Hosted corpus** — not applicable; the pack was supplied locally.

---

## [DECISION-002] Deterministic-first architecture with privacy-preserving Gemini NLU

**Date**: 2026-12-24
**Status**: Accepted

### Context
The brief calls for an AI-powered multilingual recovery product, while the client brief, kickoff transcript and safety requirements forbid third-party AI exposure of customer addresses, phone numbers and other PII. The backend must stay deterministic for business rules, state and TMS writes. Question 2 offered a deterministic-first NLU boundary, AI-assisted replies, or Gemini-first handling; the user selected Option A with refinements.

### Decision
Use a deterministic-first, hybrid architecture:

1. **Gemini is a replaceable NLU adapter only.** It may handle complex intent classification, multilingual understanding, uncertain language detection, Hinglish/code-mixed text, relative date and slot interpretation, contextual intent changes, ambiguous refusal detection, and corrections/conversational variations. It returns structured JSON validated against strict schemas. It may not execute external actions, mutate shipment state or decide business permissions.
2. **The backend exclusively controls** conversation state transitions, policy enforcement, delivery date/slot validation, confirmation requirements, address and PIN validation, TMS eligibility and write-back, idempotency and failure recovery, reminder scheduling, human takeover, STOP and communication suppression, and final customer-facing response selection.
3. **Privacy:** Customer addresses, PIN codes, landmarks, phone numbers and other sensitive details are processed locally. Raw customer PII is never sent to external AI providers. Address collection turns bypass Gemini whenever sensitive content is present. PII is redacted before both inference and logging; if safe redaction cannot be guaranteed, the turn bypasses Gemini and uses local processing or human escalation. All customer messages are treated as untrusted data, and prohibited promises are enforced deterministically.
4. **Layered inference:**
   - Layer 1 — deterministic handling of STOP, confirmations, simple refusals, standard selections and clearly recognized intents.
   - Layer 2 — Gemini-assisted structured interpretation of complex or ambiguous sanitized messages.
   - Layer 3 — schema validation and deterministic business validation.
   - Layer 4 — localized clarification or human escalation when interpretation remains uncertain.
   Missing API keys, HTTP 429, provider outages, timeouts, malformed JSON and invalid model output are handled gracefully. Irreversible business actions are never guessed.
5. **Responses:** Reviewed multilingual templates for English, Hinglish, Hindi in Devanagari and Tamil in native script, with contextual variables, polite natural phrasing, optional brand tone/variation and dynamic language switching.
6. **Cost and performance:** Prefer free-tier Gemini infrastructure; avoid unnecessary LLM calls; do not call Gemini for every turn; configure model selection through environment variables; do not hardcode a model until availability and free-tier suitability are verified; keep prompts compact; track inference usage, latency, fallback usage and estimated cost; no unnecessary AI frameworks.
7. **Evaluation and observability:** The harness supports deterministic-only baseline and hybrid AI-assisted runs, with per-language and per-intent accuracy, fallback activation rate, invalid-model-response rate, TMS action correctness, safety violations and estimated inference cost. Sanitized decision metadata records local vs Gemini vs fallback processing. No private model reasoning or sensitive customer data is stored in decision logs.

### Rationale
- Meets the product's multilingual understanding needs while keeping business actions auditable and deterministic.
- Satisfies the legal constraint against sending customer PII to third-party AI.
- Allows measurable comparison of deterministic-only vs hybrid AI value.

### Consequences
- Address capture must be built as a local slot-filling flow with deterministic parsing and validation.
- Strict JSON schemas, sanitizers, post-validators and banned-promise guards are required around the Gemini adapter.
- Template quality and variation matter for natural tone; AI does not invent final replies.
- Model choice and prompts remain configurable and subject to a later research step.

### Alternatives Considered
- **B) AI-assisted replies on scrubbed text** — more fluent, but higher latency, quota exposure and safety surface.
- **C) Gemini-first intent and phrasing** — least deterministic and weakest safety guarantee.

---

## [DECISION-003] Pilot-analysis clarifications for address, replay, Sunday rule, STOP and contact SLA

**Date**: 2026-12-24
**Status**: Accepted

### Context
Analysis of the official pilot pack (`pilot-data/`, ignored by Git) surfaced gaps relative to `PROJECT_BRIEF.md`: missing city field, no conversation clock or AWB in the sample conversations, Sunday attempt records, STOP interaction with dispatched actions, and the meaning of the 30-minute contact SLA without real outbound messaging.

### Decision
- **Address city:** Reuse the existing TMS shipment city when appropriate; ask the customer only if it is missing or contradicted. Never invent a city.
- **Replay:** Use isolated shipment fixtures and a controllable clock for deterministic conversation replay. Do not depend on live tenant IDs or wall-clock time.
- **Sunday:** Historical Sunday attempts are valid input records. Enforce the no-Sunday rule only when scheduling new reattempts.
- **STOP:** STOP immediately suppresses future communications and cancels pending automation. Already-dispatched external operations are reconciled honestly rather than reported as undone.
- **Contact SLA:** Define the 30-minute contact SLA using observable customer chat initiation within the pilot environment. Do not claim real WhatsApp delivery.

### Consequences
- Address-update flow needs a documented city-reuse/ask rule and a fixture field for existing city.
- Eval harness must freeze time per scenario and generate isolated shipment state.
- Scheduler must distinguish historical `attempted_at` dates from candidate reattempt dates.
- STOP handling and write reconciliation must agree on action states and ordering.
- Metric definitions must use "contacted" = observable chat initiation within the pilot environment.

### Alternatives Considered
- Collecting city from every address-update customer — rejected because it changes the scripted flow and gold data has no city field.
- Blocking on real message delivery — impossible within the zero-cost pilot scope.

---

## [DECISION-004] Stable tenant identity, credential rotation and layered tenant isolation

**Date**: 2026-12-24
**Status**: Accepted

### Context
The pilot isolates credentials, quotas, jobs, conversations and actions per tenant. Keying tenant identity directly to the TMS API key would prevent credential rotation and couple historical records to a secret. The user supplied an additional architectural refinement for tenant identity and authorization layering.

### Decision
1. **Permanent internal tenant ID.** Each tenant has a permanent internal `tenantId` (MongoDB ObjectId or UUID) independent of any TMS API key.
2. **Key fingerprint for lookup only.** Use a keyed HMAC fingerprint of the TMS API key exclusively for credential lookup and deduplication. The fingerprint never serves as the tenant ID.
3. **Credential rotation.** Support adding a new verified credential to the same tenant without changing `tenantId` or losing historical records. Store credentials in a separate tenant-credential record linked to `tenantId`, with an explicit verified association before activation. An old credential can remain revocable without orphaning history.
4. **Separate middleware responsibilities.** Keep authentication, authorization and tenant-isolation as distinct middleware concerns rather than combining them.
5. **Centralized tenant-scoped data access.** Enforce tenant-scoped database operations through a centralized service/repository layer. Controllers and routes do not issue unscoped model queries; tenant context is required for data access.
6. **Extensible authorization.** Leave clean extension points for future individual operator accounts and RBAC without implementing full enterprise account management during the pilot.

### Rationale
- Decouples tenant history and ownership from rotatable secrets.
- Makes cross-tenant leakage harder by construction and easier to test.
- Keeps the pilot simple while leaving a clear path to individual accounts and roles.

### Consequences
- Tenant, credential and domain collections must be modeled separately.
- Evaluator requests resolve a credential fingerprint to a verified `tenantId` before any state change.
- All tenant-scoped repositories/services accept an explicit tenant context.
- Ops console access design must fit this model; the Question 3 access-model choice remains open pending user selection.

### Alternatives Considered
- Using the TMS API key or its hash directly as the tenant ID — rejected because rotation would break identity and history.
- Combining auth, authorization and tenant scoping in one middleware — rejected because responsibilities and failure modes become tangled.
- Building full operator account management now — deferred as unnecessary pilot scope.

---

## [DECISION-005] Ops console authentication, operator profiles, demo tenant provisioning and eval-endpoint independence

**Date**: 2026-12-24
**Status**: Accepted

### Context
Question 3 asked how the ops console should be protected and populated. The user selected Option A with approved modifications, including the already-approved demo tenant seeding method.

### Decision
1. **Authentication**
   - Use lightweight server-side session authentication, preferring `express-session` with `connect-mongo`.
   - Use signed `HttpOnly` cookies, `Secure` in production, appropriate `SameSite` settings and bounded session expiration.
   - Add login rate limiting, CSRF protection, session regeneration at login and invalidation at logout.
   - Keep credentials and session secrets in environment variables.
2. **Operator access profiles**
   - `DEMO_OPERATOR`: dedicated demo credentials documented for judges; restricted server-side to the isolated demo tenant only; may use core dashboard functionality, chat simulation, human takeover and analytics; must not access or enumerate evaluator tenants.
   - `PRIVATE_OPERATOR`: environment-configured private credentials; access only explicitly authorized tenants; credentials never published.
   - Do not implement enterprise account management, self-registration, OAuth or password reset during the pilot.
3. **Tenant management**
   - Follow DECISION-004 in full.
   - Automatically register an evaluator tenant only after successful sandbox authentication and shipment lookup.
   - Enforce server-side tenant authorization for every read and write.
   - Encrypt stored TMS credentials at rest.
   - Never expose credentials in frontend responses, logs, browser storage or URLs.
4. **Demo tenant provisioning**
   - Use a pre-provisioned sandbox tenant configured through `DEMO_TMS_API_KEY`.
   - Implement idempotent demo synchronization; do not create new sandbox tenants on each restart.
   - Ensure the deployed application is populated and usable by judges directly from an incognito browser.
5. **Evaluation endpoints**
   - Keep mandatory `/api/eval/*` routes independent of operator login and preserve their exact contracts.
   - Enable them through the required environment flag.
6. **Verification and documentation**
   - Include tests for authentication, session expiry, logout, cross-tenant isolation, unauthorized access, credential-leakage prevention and demo initialization.
   - Document pilot authentication limitations and future production improvements.

### Rationale
- Provides usable judge access without exposing evaluator tenants.
- Keeps auth dependencies minimal and session state durable in MongoDB.
- Separates demo and private access cleanly without building enterprise IAM.

### Consequences
- Sessions require a MongoDB-backed store and cleanup.
- Demo operator authorization must be enforced server-side, not by hiding UI controls.
- Evaluator auto-registration must validate the key with the sandbox before creating tenant/credential records.
- Auth tests and documentation are required in the engineering phase.

### Alternatives Considered
- Public read-only console — rejected in favor of authenticated profiles.
- Full operator accounts/RBAC — deferred.

---

## [DECISION-006] Modular monolith, persistent MongoDB job runner, supplementary external scheduler and rate-limit guarantees

**Date**: 2026-12-24
**Status**: Accepted

### Context
Question 4 asked how the UI, API, TMS poller and reminder scheduler should run under Render's free-tier sleep behavior. The user selected Option A enhanced with Option C as a supplementary execution mechanism.

### Decision
1. **Primary deployment architecture**
   - Modular monolith deployed as one Render free-tier web service: Node.js + Express backend; React + Vite production build served through Express; MongoDB Atlas free tier; same-origin frontend/backend; one public deployment URL.
   - Keep separate frontend and backend source modules for development and maintainability.
   - Do not add Redis, BullMQ, Kafka, microservices, Docker orchestration or paid background workers.
2. **Durable background processing**
   - Implement a MongoDB-backed persistent job runner in the single service. Job categories include NDR synchronization, conversation reminders, human handoff, failed TMS write retries, opt-out synchronization retries and pending-action reconciliation.
   - Persist scheduled work in MongoDB and do not rely exclusively on `setTimeout`, `setInterval`, in-memory queues or process-local state.
   - Job fields include `tenantId`, `jobType`, `status`, `dueAt`, `attempts`, `maxAttempts`, `leaseUntil`, `deduplicationKey`, `createdAt`, `updatedAt`.
   - Use atomic conditional claiming, recoverable leases, deduplication, bounded retry policies, appropriate indexes for due-job queries, and mechanisms that prevent concurrent processing or duplicate external business effects.
3. **Restart and failure recovery**
   - Safely recover overdue jobs when the application starts or resumes, covering restarts, Render cold starts, expired leases, duplicate scheduler triggers, MongoDB interruptions, failed external calls and lost responses after successful TMS writes.
   - Persist stable idempotency keys before external writes; never blindly replay uncertain external operations.
   - Re-check opt-out, conversation state, human takeover and job eligibility immediately before dispatching any scheduled customer communication.
4. **Supplementary external scheduler**
   - Plan an optional Cloudflare Workers Cron Trigger integration on the free tier, subject to current provider limits and acceptable-use requirements.
   - Use a configurable schedule, initially every five minutes, to trigger genuine scheduled job processing through a protected internal endpoint authenticated by a dedicated server-side secret (never in URLs or logs).
   - The scheduler must never receive customer PII or TMS credentials, must be safe under duplicate/overlapping invocation, use bounded execution and work batches, and report sanitized execution results.
   - Do not use it merely as an artificial keep-alive mechanism. The application keeps durable recovery if the scheduler is unavailable. Document that timely processing during service sleep depends on successful scheduled invocations.
5. **TMS rate limiting**
   - Enforce 30 requests/minute per sandbox API key across all callers: background sync, interactive conversations, evaluation requests, retries, pincode serviceability checks and writes.
   - Prioritize interactive and evaluator operations over bulk background synchronization; bulk ingestion of 2,000 shipments must not starve active conversations.
   - Honor `Retry-After` and use bounded exponential backoff with jitter.
6. **Critical evaluator requirement**
   - Mandatory evaluation endpoints must process the requested conversation turn and required TMS operations before returning the final response, within practical timeout limits.
   - Do not defer required evaluator writes entirely to background processing. Never return false success for an unconfirmed external operation.
7. **Observability**
   - Provide lightweight visibility into pending, failed and overdue jobs, retry counts, last successful synchronization, last scheduler execution and scheduler failures.
   - Avoid building excessive monitoring infrastructure before core requirements are complete.
8. **Deployment verification**
   - Include verification of fresh deployment startup, Render cold-start latency after inactivity, incognito access, job recovery after restart, duplicate scheduler invocation, concurrent job claims, expired lease recovery, STOP cancellation, human takeover cancellation, rate limiting across interactive and background jobs, and lost-response recovery without duplicate writes.
   - Deploy a minimal working application early in the roadmap; do not postpone deployment verification to the final submission day.
9. **Cost and scope**
   - Maintain a zero-cost target. Prioritize the single-service modular monolith and durable MongoDB job runner first; add the external scheduler during deployment hardening after verifying provider compatibility.

### Rationale
- Keeps the stack small and explainable for the deadline while making delayed execution safe.
- The external scheduler improves timeliness without becoming a correctness dependency.

### Consequences
- Job runner, lease handling, indexes and recovery tests are core Phase 1–2 work.
- The internal scheduler endpoint requires secret authentication, rate/batch bounds and sanitized logging.
- Rate-limiter tests must demonstrate interactive/evaluator priority over bulk sync.

### Alternatives Considered
- Separate worker/cron service — extra cost and operational surface.
- Reliance on external scheduler alone or `setTimeout` — rejected; durable recovery must stay in-app.

---

## [DECISION-007] Approved operational defaults: scheduling, reminders, retries, request budget, rate limits, sessions and timing tests

**Date**: 2026-12-24
**Status**: Accepted

### Context
Question 5 proposed configurable defaults for timing, retries, sessions and rate pacing. The user selected Option A with additional refinements.

### Decision
1. **Timezone and delivery scheduling**
   - Use Asia/Kolkata for business date calculations and store timestamps in UTC.
   - Allow today through the next three calendar days inclusive, excluding Sundays. Preserve historical Sunday attempt records.
   - Support `morning`, `afternoon` and `evening` as official delivery slot labels only; do not invent clock-hour restrictions unless explicitly required by the TMS contract.
   - Revalidate dates and slots immediately before writes; handle midnight transitions and relative-date interpretation correctly.
2. **Reminders and human handoff**
   - One automated no-response reminder after 10 minutes of silence; human handoff after another 10 minutes of silence; substitute automation suspended on handoff.
   - Limit to one automated no-response reminder per NDR recovery conversation, enforced with persistent state and atomic job claiming.
   - Any customer reply cancels obsolete pending reminder and handoff jobs. STOP and human takeover immediately suppress future automated communication.
   - After downtime, handle overdue reminders intelligently: if the handoff deadline has already elapsed, do not send a stale reminder immediately before handoff; escalate and record the missed reminder.
3. **TMS retries and timeouts**
   - Configurable defaults: 8-second per-call timeout; maximum 5 total attempts for eligible operations; exponential backoff from 1 second with multiplier 2 and jitter, capped at 30 seconds; honor `Retry-After` where applicable.
   - Use deadline-aware retries. Remaining interactive/evaluation request budget overrides maximum attempt count; never start a retry when insufficient time remains.
   - Retry only transient or explicitly retryable failures; never blindly retry validation or authentication errors.
   - Reuse the original persisted idempotency key for the same external business action. Reconcile uncertain writes before issuing conflicting or additional operations.
4. **Evaluation request budget**
   - Use 25 seconds as a provisional configurable upper bound, subject to actual evaluator constraints; optimize normal responses for substantially lower latency.
   - Account for queue waiting, inference, validation, TMS calls and retries within the end-to-end budget.
   - Never falsely report completion for an unconfirmed TMS operation. Preserve the evaluator response contract and determine error semantics during API contract discovery.
5. **Rate limiting**
   - Hard ceiling 30 requests/minute/TMS key; internal target 28/minute; background bulk synchronization capped at 14/minute while interactive capacity is reserved.
   - Use one shared per-key limiter across all TMS operations, including retries and serviceability checks. Prioritize interactive and evaluation requests.
   - Avoid continuous unnecessary full-dataset polling; use supported incremental polling or checkpointing where the actual TMS API permits (to verify in contract discovery).
6. **Authentication defaults**
   - Eight-hour absolute session expiration; five failed login attempts per 15 minutes with account- and IP-aware throttling; session regeneration after successful login; invalidation on logout.
7. **Testing**
   - Use a controllable clock for all timing-dependent tests and never real 10/20-minute waits.
   - Test reminder at 10 minutes, handoff at 20 minutes, reply before/after reminder, STOP cancellation, takeover cancellation, duplicate scheduler execution, restart recovery, overdue jobs, IST midnight transitions, Sunday rejection, three-day boundary, rate-limit exhaustion, retry deadline exhaustion and lost-response recovery.
8. **Configuration and documentation**
   - Centralize and validate operational defaults; avoid scattered magic numbers. Document which values are mandatory client requirements and which are pilot engineering assumptions.

### Rationale
- Makes timing behavior testable, deterministic and safe under delayed execution.
- Prevents retry storms, double effects and false success signals.

### Consequences
- Config schema and validation are required.
- Reminder/handoff jobs must be stateful and cancelable via persistent checks.
- API contract discovery must confirm TMS incremental-polling support and evaluator error semantics.
- Test suite must include a controllable clock and the listed edge cases.

### Alternatives Considered
- Clock-window slot restrictions — rejected unless explicitly required by the TMS contract.
- Fixed real-time delays for tests — rejected as slow and flaky.

---

## [DECISION-008] Public scoped demo chat, scenario selection, shared engine, session isolation, live dual-view and product entry point

**Date**: 2026-12-24
**Status**: Accepted

### Context
Question 6 asked how the customer-facing WhatsApp-style chat should be exposed. The user selected Option A (public chat scoped to the isolated demo tenant) with detailed product and isolation refinements.

### Decision
1. **Customer chat access**
   - Provide a public, mobile-first WhatsApp-style chat at `/chat`; no registration or login; works directly in incognito.
   - Strictly restrict it server-side to the designated demo tenant. Never expose evaluator tenants, their conversations, TMS credentials or unnecessary PII.
   - Use synthetic or appropriately sanitized demo data; apply rate limits and abuse protection.
2. **Demo scenario selection**
   - Provide an intuitive selector covering all five official failure reasons: `CUSTOMER_NOT_REACHABLE`, `ADDRESS_ISSUE`, `FUTURE_DELIVERY_REQUESTED`, `CUSTOMER_REFUSED`, `COD_NOT_READY`.
   - Support multilingual interaction, human takeover, safety handling and opt-out testing through these flows.
   - Scenario selection only initializes shipment context. Do not hardcode outcomes, scripted replies or fixed customer-message sequences; users can type arbitrary natural-language messages.
3. **Shared application engine**
   - Customer demo chat, operations console and evaluator endpoints use the same conversation orchestrator, business rules, safety policies, validation and TMS integration services. No separate fake demo logic.
   - Where real sandbox write-backs are demonstrated, use designated demo shipments and accurately reflect actual external state. Clearly distinguish any explicitly simulated functionality.
4. **Demo session isolation**
   - Prevent concurrent public demo users from interfering with each other's conversations.
   - Use server-generated unpredictable conversation IDs and anonymous session ownership checks; prevent access to arbitrary shipment IDs or other visitors' conversations.
   - Safely allocate demo shipments and avoid conflicting external writes across concurrent sessions.
   - Provide controlled start-over without pretending previously completed external TMS operations were reversed.
5. **Live dual-view demonstration**
   - Support opening customer chat and authenticated ops console in separate browser tabs.
   - Console reflects incoming customer messages, agent responses, detected language, sanitized intent/decision metadata, conversation status, takeover status, shipment timeline, TMS action status and updated metrics.
   - Prefer simple reliable synchronization (short polling, SSE or another justified lightweight approach).
   - Human takeover immediately suspends automated responses and lets the operator communicate in the same conversation.
6. **Customer experience**
   - Polished responsive interface with distinct customer/agent bubbles, timestamps, typing/processing indicators, optional quick replies supplementing free text, native Hindi/Tamil script support, clear shipment context, accessible mobile layout and loading/failure/completion states.
   - Never fabricate delivery receipts, TMS confirmations, successful actions or AI decisions.
7. **Product entry point**
   - Concise professional landing page at `/` with one-click navigation to “Try Customer Chat” and “Open Operations Console.” Avoid excessive marketing, animations or decorative features.
8. **Future extensibility**
   - Keep architecture compatible with future signed, time-limited shipment-specific links and real messaging channels. Do not build production magic-link infrastructure during the pilot unless required.
9. **Verification**
   - Test incognito customer access, anonymous ownership, cross-session isolation, demo/evaluator tenant isolation, concurrent demo visitors, arbitrary multilingual messages, live dashboard synchronization, human takeover, duplicate-action prevention, credential/PII exposure prevention, mobile responsiveness and accurate TMS action reporting.
   - Maintain the free-tier target and prioritize functional reliability over visual extras.

### Rationale
- Lets judges experience the customer product directly in incognito without weakening evaluator tenant isolation.
- Shared engine ensures what is demonstrated is what is evaluated.

### Consequences
- Demo session ownership, shipment allocation and rate limiting are required security components.
- Console sync and takeover must reflect real state transitions.
- Demo data and UI copy must avoid claiming unverified actions.

### Alternatives Considered
- Authenticated chat only inside ops console — rejected for weaker judging UX.
- Per-conversation magic links — deferred as future extension.

---

## [DECISION-009] Live demo write-backs with an atomically allocated, MongoDB-backed replenishable demo shipment pool

**Date**: 2026-12-24
**Status**: Accepted

### Context
Question 7 asked how public demo sessions should source shipments and handle TMS writes. The user selected Option A: genuine live sandbox write-backs with an atomically allocated, replenishable demo pool.

### Decision
1. **Demo shipment pool**
   - Use the isolated demo tenant provisioned through `DEMO_TMS_API_KEY`; synchronize eligible sandbox NDR shipments into a persistent MongoDB-backed demo pool supporting all five official failure reasons.
   - Claim shipments with atomic conditional database operations, associated to the anonymous demo session and conversation; prevent concurrent visitors from claiming the same shipment.
   - Do not expose internal tenant identifiers, credentials or unnecessary customer information.
2. **Shipment lifecycle**
   - Track `AVAILABLE`, `CLAIMED`, `COMPLETED`, `PENDING_RECONCILIATION` and `RETIRED` states with configurable allocation expiry.
   - Release abandoned allocations only when no external mutation or pending operation occurred and conversation isolation is preserved. Never recycle modified, opted-out or uncertain-state shipments as fresh demos.
   - Start-over allocates a fresh eligible shipment and never pretends completed external operations were reversed.
3. **Pool replenishment**
   - Prioritize the existing 2,000 sandbox NDR events. After verifying the actual sandbox contract, support controlled creation of fresh synthetic demo NDRs via the documented sandbox endpoint when required.
   - Use configurable low-water thresholds and bounded replenishment; do not create unnecessary shipments or tenants; respect the shared TMS rate limit.
4. **Real TMS integration**
   - All supported public demo business actions use the same real sandbox adapter and business services as the evaluator: reattempt scheduling, address correction, PIN serviceability verification, prepaid conversion, return-to-origin confirmation and opt-out.
   - Never fabricate successful external actions. Avoid sending real personal data to the sandbox through public demo interactions; use synthetic demo details and clearly instruct visitors accordingly.
5. **Verified execution**
   - Persist action attempts, idempotency keys, sanitized results and verification evidence; perform read-back verification where supported and appropriate.
   - Distinguish `Pending`, `Submitted`, `Acknowledged`, `Verified`, `Retry scheduled`, `Uncertain`, `Failed` and `Requires human intervention`, and expose concise integration status in the console timeline.
   - Show a verified badge only with sufficient external evidence; avoid unnecessary verification calls that consume the TMS budget.
6. **Graceful failure handling**
   - On timeout, 429, 500, lost response or outage: preserve conversation/action state, apply deadline-aware retries, reuse the original idempotency key, reconcile uncertain writes, show honest pending/failure status, give appropriate customer responses and escalate unresolved operations.
   - Never switch an active live sandbox conversation into simulated mode automatically; never silently mutate local state as if an external write succeeded.
7. **Demo resource protection**
   - Apply reasonable per-session and IP-aware limits; prevent unnecessary repeated scenario allocation; bound concurrent active demo shipments; preserve interactive capacity.
   - Public demo traffic must not consume evaluator tenant quotas. On pool exhaustion show a clear message and controlled recovery.
8. **Future extensibility**
   - Keep TMS integration behind a clean adapter interface so a separately labelled offline simulation adapter could be added if the sandbox is discontinued. Do not build that public simulation mode in the current pilot.
9. **Verification**
   - Test concurrent atomic allocation, session isolation, scenario eligibility, allocation expiry/safe reclamation, start-over with a fresh shipment, pool exhaustion, controlled replenishment, duplicate-write prevention, lost-response reconciliation, sandbox outage handling, verified-vs-uncertain status reporting and demo/evaluator tenant isolation.
   - Maintain the zero-cost target and avoid overengineering.

### Rationale
- Demonstrates real end-to-end TMS integration to judges without risking evaluator tenants or faking outcomes.
- Atomic pool ownership and honest action states prevent conflicting writes and false success claims.

### Consequences
- Demo pool collection, allocation states, expiry handling and replenishment jobs join the durable job runner.
- Customer-facing chat needs synthetic detail guards and resource limits.
- Verification tests must stress concurrency, outage and uncertainty paths.

### Alternatives Considered
- Locally simulated demo TMS — rejected for weaker authenticity and second adapter mode.
- Live-first with simulated fallback — rejected for state consistency and mislabeling risk.

---

## [DECISION-010] Exact evaluator contract, turn-scoped responses, stateful duplicate handling and truthful failure semantics

**Date**: 2026-12-24
**Status**: Accepted

### Context
Question 8 asked how evaluator responses and errors should behave where the published contract only specifies success shapes. The user selected Option A with detailed contract refinements.

### Decision
1. **Exact evaluator contract**
   - Preserve official paths, methods, request fields and successful response structures:
     - `POST /api/eval/conversations` with `{"awb":"...","tms_api_key":"..."}` → `{"conversation_id":"...","messages":[{"text":"..."}]}`
     - `POST /api/eval/conversations/{id}/messages` with `{"text":"..."}` → `{"messages":[{"text":"..."}]}`
   - Do not add mandatory request fields, authentication headers or unnecessary success-response metadata.
2. **Turn-scoped responses**
   - Return only assistant messages generated for the current turn; never cumulative history. Preserve ordered `messages` array even when one message; support multiple messages when genuinely required.
   - Return `messages: []` when policy requires continued suppression (e.g., subsequent messages after opt-out). Retain full conversation history internally for authorized console access.
3. **Conversation initialization**
   - Repeated initialization for the same verified tenant, shipment and active NDR event reuses the existing active conversation where appropriate, avoiding duplicate openings, duplicate reminders and conflicting active conversations.
   - A genuinely new NDR event for the same shipment must create a new conversation rather than reuse an obsolete one.
4. **Duplicate messages and actions**
   - Use conversation state, action identity, atomic state transitions and persisted idempotency keys; never rely on simple text matching to dedupe customer messages (identical text may be valid on different turns).
   - Prevent duplicate business actions for repeated/concurrent confirmations. Support optional request idempotency identifiers when available without requiring them from evaluators. Never create a second external business action because a prior HTTP response was lost.
5. **Success and error semantics**
   - Return HTTP 200 for successfully processed conversational turns, including clarification requests, invalid/unserviceable PIN correction, invalid delivery-date correction, refusal handling, off-topic redirection, safety-policy responses, duplicate confirmations handled through existing state and appropriate opt-out handling.
   - Distinguish conversational business validation from malformed HTTP requests. For transport, authentication, infrastructure or unresolved external-write failures, use appropriate non-success responses with sanitized error details, subject to verification against the official contract.
   - Never expose stack traces, credentials, customer PII, internal database details or raw upstream errors.
6. **Uncertain TMS operations**
   - Complete required external operations within the approved deadline-aware request budget. On a lost response, reuse the existing idempotency key, attempt supported reconciliation, verify external state where possible, preserve uncertain action state if unresolved, and return non-success if the required operation cannot be confirmed.
   - Never claim successful rescheduling, address update, prepaid conversion or RTO confirmation without sufficient external evidence.
7. **Contract verification**
   - Treat unspecified response/error semantics as documented engineering assumptions; verify via official competition documentation and controlled sandbox testing where possible. Do not assume sandbox docs alone define undocumented competition evaluator behavior.
   - Include automated contract tests for exact schemas, turn-scoped responses, multiple messages, repeated initialization, legitimately repeated messages, duplicate confirmation, concurrent messages, invalid conversational inputs, invalid API payloads, opt-out suppression, lost TMS responses, deadline exhaustion, tenant isolation and credential/PII leakage prevention.
   - Evaluator endpoints must operate independently of frontend sessions and UI interaction.

### Rationale
- Preserves the official contract exactly while keeping turn replies unambiguous.
- Stateful duplicate handling and explicit uncertainty reporting prevent duplicate courier effects and false success.

### Consequences
- Evaluator API layer, orchestrator, action model and reconciliation must share one state model.
- Contract test suite is mandatory and will formalize undocumented assumptions.
- Real contract discovery is still required before coding the TMS/evaluator surface.

### Alternatives Considered
- Cumulative transcript responses — rejected.
- Always-200 single status bubble — rejected as potentially false success.

---

## [DECISION-011] Final specification refinements: official rubric, brand configuration, continuous evaluation, AI evaluation lab, business analytics, product UX and five-phase roadmap

**Date**: 2026-12-24
**Status**: Accepted

### Context
At the SPEC approval gate the user authorized creation and finalization of `.gsd/SPEC.md` with final refinements clarifying official competition scoring, bonus/good-to-have requirements, brand configuration, continuous evaluation, analytics, UI direction, engineering quality and phase structure.

### Decision
1. **Official scoring and bonus priorities**
   - Core rubric: Discovery and scoping 10; TMS integration 15; Conversation agent 20; Write-back 15; Operations console 15; Safety 10; Engineering 15; total 100. Bonus up to 30; overall cap 100. Final weighting 50% project evaluation + 50% AI technical walkthrough.
   - Good-to-have: G1 evaluation harness using all 300 official sample conversations measuring outcome accuracy and INR cost per rescued shipment; G2 per-brand configuration for tone, allowed actions and languages.
   - Official bonus: B1 outbound voice calls for non-responders (conditional only: remaining time, safe demo availability, free-tier feasibility, completed mandatory functionality); B2 PIN code serviceability verification; B3 native-script Tamil/Hindi responses. Prioritize B2 and B3; implement both Hindi and Tamil native script. Do not invent individual bonus point allocations.
2. **Brand-specific configuration (planned deliverable)**
   - Lightweight validated config (code/JSON or MongoDB-backed) supporting brand identifier, configurable conversation tone, allowed languages, allowed business actions and default fallback. No enterprise admin infrastructure. Brand config can never override mandatory safety policies. Include tests demonstrating different brand policies.
3. **Continuous evaluation strategy**
   - Phase 1: testing framework, sanitized fixture conventions, configuration validation, deployment smoke tests.
   - Phase 2: TMS integration, rate-limit, idempotency, duplicate action, retry, reconciliation and failure-recovery tests.
   - Phase 3: conversation replay harness and initial official-dataset evaluations.
   - Phase 4: UI integration, authentication, tenant isolation, customer chat and human takeover tests.
   - Phase 5: full regression, final evaluation, adversarial cases, deployment hardening and submission evidence.
   - Independent verification after every phase.
4. **AI Evaluation Lab**
   - Lightweight authenticated evaluation-report view showing (where measured): overall outcome accuracy, field extraction accuracy, language-wise and intent-wise performance, safety violations, deterministic-only vs hybrid performance, fallback rate, latency statistics, estimated inference cost, sanitized failure categories.
   - Prefer precomputed sanitized reports to avoid unnecessary public inference costs; never fabricate results; report view remains secondary to the mandatory working product.
5. **Business impact and analytics**
   - Include contacted shipments, resolved cases, accepted recovery actions, rescue percentage with documented definition, median resolution time, 30-minute contact SLA compliance, human escalation rate, estimated AI cost, INR cost per recovery action and estimated freight cost avoided where defensible.
   - Clearly distinguish confirmed delivery outcomes, recovery proxies, hypothetical savings and measured results; never claim production business impact without evidence.
6. **Professional product experience**
   - Working name ReRoute AI. Direction: professional enterprise logistics SaaS with deep navy navigation, emerald/teal accents, light high-contrast surfaces, modern accessible typography, clear hierarchy, mobile-first customer chat, desktop-optimized ops workspace, meaningful loading/empty/error/success states, minimal animation, minimal marketing.
   - Preferred UI stack: React, Vite, Tailwind CSS, shadcn/ui or equivalent lightweight components, Lucide React, Recharts where appropriate — subject to compatibility and simplicity.
   - Ops interface priorities: shipment queue, deadline/SLA urgency, conversation inbox, shipment details, human takeover, decision/action timeline, verified TMS execution status, business analytics, evaluation reports. Allow a dedicated UI design specification before Phase 4 implementation.
7. **Engineering and portfolio quality**
   - Modular readable JavaScript; separation of controllers, services, repositories, integrations and business policies; centralized error handling; schema validation; consistent naming; minimal dependencies; env configuration; meaningful tests; sanitized structured logging; reproducible setup; architecture diagrams; decision/trade-off documentation; no speculative enterprise abstractions.
   - Each phase supplies a developer-facing summary: what was implemented, why, component interactions, failure scenarios handled, trade-offs, verification evidence and interview-relevant concepts.
8. **Approved five-phase structure**
   - Phase 1: Discovery evidence, foundation and deployed skeleton.
   - Phase 2: Tenant-scoped TMS integration, rate limiting, durable jobs and verified write-back.
   - Phase 3: Multilingual conversation engine, Gemini integration, business policies, evaluation API contracts and initial replay evaluation.
   - Phase 4: Operations console, public customer chat, authentication, demo shipment pool and analytics.
   - Phase 5: Final evaluation, reliability hardening, documentation, deployment verification and submission.
   - Every mandatory requirement must be traceable to an implementation phase and measurable acceptance criteria.
9. **Specification finalization**
   - Create `.gsd/SPEC.md` using the GSD template/workflow with `Status: FINALIZED`.
   - Preserve all approved decisions and mandatory competition contracts; explicitly separate official requirements, approved engineering decisions, configurable assumptions, outstanding technical verification, stretch goals and out-of-scope functionality.
   - Do not claim unverified API contracts, free-tier availability, deployment behavior or external quotas validated; keep research-dependent details open for evidence-based refinement. SPEC must stand alone for future sessions.
   - Authorization covers specification generation/finalization only: no application code, dependency installation, infrastructure provisioning, staging, committing or phase execution.

### Consequences
- SPEC.md becomes the canonical project source of truth; REQUIREMENTS.md and ROADMAP.md follow after the Research decision gate.
- Brand configuration, evaluation harness/initial replay and continuous verification are now planned deliverables across phases.
- B1 voice remains conditional on mandatory completion; B2/B3 are prioritized and B3 native Hindi/Tamil support is required.

### Alternatives Considered
- Deferring evaluation infrastructure to Phase 5 — rejected; distributed continuously.
- Deferring brand configuration as unspecified future — rejected; lightweight brand config planned.
- Full enterprise brand admin UI — rejected as unnecessary scope.

---

## Phase 1 Decisions

**Date:** 2026-12-24

### Scope
- Phase 1 covers `REQ-DISC-01`, `REQ-DISC-02`, `REQ-SAFE-01`, `REQ-EVAL-01`, `REQ-ENG-01`, `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04`.
- Deliverables: `docs/discovery.md` (≤2 pages, sanitized aggregates only, professional roles rather than named personas), sanitized TMS contract notes grounded in verified findings, validated centralized configuration, Express app/server separation, MongoDB lifecycle management, health/readiness endpoints, centralized error handling and safe logging, React/Vite/Tailwind honest landing shell, production same-origin static serving, automated foundation tests, synthetic fixture conventions, Render deployment configuration and early deployment/cold-start evidence.
- No later-phase business features, authentication, TMS client, Gemini integration or evaluator endpoints in Phase 1. No raw pilot data, credentials or PII in tracked files, logs, docs or fixtures.

### Approach
- **Repository:** Separate `backend/` and `frontend/` directories under one npm workspaces root (`package.json` + single `package-lock.json`); modern JavaScript ES modules; Node 22 (`>=22.12 <23`, local/Render pin `22.23.1` where available). Root commands cover install, dev, build, test and production start; dev-only `concurrently` runs the two dev servers.
- **Proposed structure:** `backend/src/{app.js,server.js,config/,db/,routes/,middleware/,utils/}` with test code/fixtures under `backend/test/`; `frontend/src/` with `index.html` and `vite.config.js`; root `docs/`, `.env.example`, `render.yaml`, `README.md`. Reserve `controllers/`, `services/`, `repositories/`, `integrations/` and `policies/` boundaries and create each only when its first real module lands; no empty placeholder directories.
- **Dependencies:** Backend `express` 5.3.0, `mongoose` 9.13.6, `zod` 4.6.7, `helmet` 9.0.0; frontend `react`/`react-dom` 19.3.1, `vite` 8.4.5, `@vitejs/plugin-react` 6.4.0, `tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5; testing/tooling `vitest` 5.1.2, `supertest` 7.3.2, dev-only `concurrently`. Pin resolved versions in the root lockfile during execution. Do not add TypeScript, `dotenv`, pino, router/state libraries, auth/CSRF/session dependencies, Gemini SDK or database alternatives in Phase 1.
- **Config and startup:** Central Zod schema validates all operational defaults. Runtime `MONGODB_URI` is required and missing/invalid values fail clearly without leaking secrets. Phase 1 defaults: `NODE_ENV=development`, `PORT=5000`, `HOST=0.0.0.0`, `MONGODB_MAX_POOL_SIZE=10`, `MONGODB_MIN_POOL_SIZE=0`, `MONGODB_SERVER_SELECTION_TIMEOUT_MS=5000`, `MONGODB_CONNECT_TIMEOUT_MS=5000`, `LOG_LEVEL=info`, `TRUST_PROXY_HOPS=1`. `.env.example` documents only Phase 1 foundation variables with placeholders; Gemini, TMS, session and evaluator variables are deferred and not required for startup. Use Node built-in env loading rather than `dotenv`.
- **HTTP and runtime:** `app.js` exports an Express app factory without listening; `server.js` owns startup, `0.0.0.0`/`process.env.PORT` binding, `trust proxy` and graceful MongoDB shutdown. `GET /health` is a fast liveness check returning 200 without waiting on Atlas; `GET /ready` checks MongoDB readiness with a bounded timeout and returns 200 when connected or 503 with sanitized status when not ready. Centralized 404/error middleware returns `{ "error": { "code": "...", "message": "..." } }` with no stack traces or secrets.
- **Logging:** In-repo sanitized structured JSON logger with allowlisted metadata and redaction (no pino or logger framework), plus request/error context without bodies, credentials or customer data.
- **Frontend and static serving:** React 19 + Vite 8 + Tailwind 4 minimal professional landing shell using the approved navy/emerald/teal visual direction. Show honest Phase 1 status and planned capabilities; do not fabricate metrics, completed functionality or dead Chat/Console links. No router/state library in Phase 1. In production Express serves `frontend/dist` same-origin with Express 5-compatible SPA fallback that does not swallow `/api`, `/health` or `/ready`; Vite dev proxy forwards those paths to backend.
- **Testing:** Vitest + Supertest; backend config validation tests (missing/invalid/defaults/no secret output), health/readiness tests with injected DB state, error/logging sanitization tests, static-serving smoke using built frontend, test-runner smoke and schema-validated synthetic fixture conventions. Tests run completely offline, never read `pilot-data/`, and use no real network/Atlas credentials; real Atlas connectivity is verified through controlled deployment smoke.
- **Deployment:** Include `render.yaml` defining one Render free Web Service with Node 22, `npm ci` + root build, production start, `/health` health check and secret env markers, plus README manual dashboard fallback instructions. Plan an execution checkpoint for live smoke/cold-start once the user provisions Atlas and Render; measure and document cold start after a real >15-minute idle window or record the exact measurement gap honestly.

### Constraints
- Zero-cost infrastructure objective; one Render free web service serving API and built frontend same-origin; preserve existing Git identity and GSD/Git history; no force push.
- User must manually perform Atlas M0 cluster/user/network-access setup and store `MONGODB_URI` locally and in Render; create/connect the Render free service and configure its environment; never paste credentials into chat, project files or Git.
- Phase 1 execution must stop at any deployment checkpoint if Atlas/Render are not yet available; never fabricate live health, screenshots or cold-start measurements.
- Manual and automated evidence required: real test/build output, local/deployed health and readiness responses, incognito landing shell screenshot, cold-start log or documented gap, discovery page-count/section check, secret/PII/ignore scan, and Render settings/log inspection.
- No dependency installation, source implementation, cloud provisioning, commit or push occurs during this discussion stage; next gate is `/plan 1`.

---

## Phase 2 Decisions

**Date:** 2026-12-24 — planning scope authorized; execution pending owner approval.

### Scope
- Use ROADMAP Phase 2's 17 requirements. Backend tenant isolation, TMS access, sync, durable jobs and verified write-back only. Defer conversation and evaluator HTTP flows to Phase 3.

### Approach
- Reuse approved decisions and `docs/tms-contract-notes.md`. Keep one fixed-host adapter and shared per-key budget. Persist immutable intent before dispatch, reconcile ambiguous outcomes and require positive read-back evidence. Never infer upstream guarantees from limited sandbox observations.

### Constraints
- Preserve Phase 1 evidence. Use focused behavior tests per task and consolidated regression plus independent verification at the phase boundary. Use synthetic data with isolated storage. Require owner-designated existing demo credentials and synthetic shipment for bounded live checks; no new research tenants. Model recommendations are advisory.

---

## Phase 3 Decisions

**Date:** 2026-12-25

### Scope
- All 27 ROADMAP Phase 3 requirements are in scope, P0 first: 20 P0 requirements for the persistent backend conversation state machine, five reason workflows, English/Hinglish/Devanagari Hindi/native Tamil templates and switching, structured capture/confirmation/correction, deterministic-first layered NLU with replaceable `@google/genai` adapter, privacy gate, date/slot and address/PIN/city policies, COD/prepaid, refusal/RTO/abuse, silence reminder/handoff, deadline-bounded evaluator writes, evaluator route gating, prohibited-promise safety guard, durable STOP suppression, replay harness and initial aggregate report, evaluator contract suite and centralized sanitized errors/logging.
- After P0: prioritized P1 bonus evidence (`REQ-BON-01` B2 PIN serviceability, `REQ-BON-02` B3 native scripts), then lightweight `REQ-GTH-02` G2 brand configuration. No deferral unless execution pressure requires explicit owner approval.
- No Phase 3 code, dependencies, plans or infrastructure changes were made during discussion.

### Approach
- Chose: one backend conversation orchestrator shared by evaluator routes (and later console/public chat): deterministic Layer 1 → privacy-gated Gemini NLU only for sanitized complex/ambiguous text → Layer 3 strict Zod schema plus deterministic business validation → Layer 4 localized clarification/escalation. Final replies come from reviewed templates; model output cannot mutate state, execute actions or bypass policy.
- Reason: honors D-002, D-008 and D-010 with one policy/safety/validation path and no duplicate engines or model authority over state or TMS actions.
- Gemini integration uses `@google/genai` behind a replaceable adapter; model selected via `GEMINI_MODEL` env (provisional candidate `gemini-3.5-flash-lite` in `.env.example`; no hardcoded model in business logic); no paid tier; bounded timeout/brief transient retry/circuit and deterministic fallback; sanitized route/latency/token/fallback metadata only.
- Privacy is local-first: addresses, PINs, landmarks, phone numbers and names processed locally; address turns bypass Gemini; bypass or redact before inference/logging whenever sensitive content is present or safe redaction is uncertain.
- Replay harness: in-process deterministic TMS adapter behind the Phase 2 adapter interface recording calls/idempotency, synthetic isolated fixtures, frozen Monday IST reference clock, gold labels loaded only into a separate scorer outside runtime, deterministic-only and privacy-gated hybrid modes on the same fixtures, aggregate-only sanitized outputs.
- Brand configuration is lightweight validated per-brand config (tone, allowed languages, allowed actions, default fallback); mandatory safety policies always override brand settings.

### Constraints
- **Strict Gemini privacy gate (owner confirmed 2026-12-25):** all official pilot utterance text is treated as confidential client data. Zero official pilot turns may be sent to free-tier Gemini. The official 300-conversation replay runs deterministic/privacy-gated only (all official turns bypass Gemini). Full hybrid Gemini behavior is exercised only on independently authored sanitized public fixtures/paraphrases. Reports show privacy-gated results and AI-eligible subset coverage separately, including `gemini_attempt_rate`, `privacy_bypass_rate` and fallback metrics. Never send raw pilot text, PII, addresses, PINs, landmarks, names, phones, AWBs or gold labels to Gemini, prompts, logs or reports.
- **Live Gemini smoke (owner confirmed 2026-12-25):** owner will provide `GEMINI_API_KEY` privately in local `.env` and deployment environment for a bounded sanitized synthetic-only smoke recording model ID, date, latency, tokens and account free-tier limits. Missing-key, 401/403, 429, 503, timeout, malformed and invalid-schema fallback tests remain mandatory; no paid tier.
- D-010 evaluator semantics remain approved assumptions codified in contract tests: exact §7.4 paths/methods/schemas, turn-scoped ordered `messages`, `messages: []` on suppression, repeated init/new NDR rules, stateful duplicate handling, HTTP 200 conversational vs sanitized non-success, synchronous required TMS writes within the configurable 25s budget, no evaluator body logging and no `tms_api_key` echo.
- Reuse Phase 2 TMS adapter/actions/jobs/tenant isolation and existing config/logger/error middleware; no new research tenants; no raw pilot data or gold labels tracked; targeted per-task tests and consolidated regression plus independent verification at phase boundary; PII/secret/gold leak scans required.
- Deadline pressure (27 Dec 2026): P0 end-to-end recovery first; manual transcript review of four languages/scripts, replay report review and sanitized evaluator/smoke evidence required before phase closure.

## Phase 4 Decisions

**Scope:** Owner authorized discussion and planning. Proposed execution covers all 20 platform requirements, including cost analytics and the protected aggregate report. Phase 3 PASS at `756e4d2` is the baseline. Implementation awaits approval.

**Approach:** Use the [UI specification](phases/4/UI-SPEC.md) and existing React/Tailwind stack. Keep customer ownership independent of operator login on the same browser. Mount browser session/CSRF handling only on browser routes. Reuse conversation, safety, job, action, brand and tenant services behind separate allowlisted projections. Preserve evaluator wire contracts. Use revision-aware, non-overlapping same-origin polling of local state, immediate refresh after changes and bounded backoff. Keep takeover authoritative at dispatch, not just in the UI.

**Constraints:** Demo-only eligible inventory first; deny unsafe reuse and keep evaluator capacity separate. No private pilot data in the public demo or free model. Use synthetic tests and owner-controlled live sandbox verification. Preserve all human and independent verification gates; no automatic P1 deferrals.

## Phase 5 Decisions

**Date:** 2026-12-26

### Scope
- Deliver all Phase 5 requirements (`REQ-EVAL-06`, `REQ-ENG-07`, `REQ-ENG-08`, `REQ-ENG-09`, `REQ-GTH-01`, `REQ-BON-03` conditional) plus closure of the carried Phase 4 verification gates, final deployment, official/public evaluation, adversarial tests, targeted judge-facing UX polish, documentation/license work and walkthrough preparation.
- Owner selected **Maximum bonus attempt**: deliver judge-ready closure first, then perform a bounded B1 (`REQ-BON-03`) feasibility study only after every mandatory P0 gate and Phase 4 closure pass. B1 remains `Deferred` by default; any implementation requires proven free-tier feasibility, a safe synthetic-only demo, no real customer PII, and explicit owner approval before telephony or paid work. B1 must never risk core acceptance or delay the submission target.
- Prioritize B2 (PIN serviceability) and B3 (native Hindi/Tamil) evidence and G1/G2 deliverables as integral scoring strengths; do not invent bonus point values or add speculative features.
- Strict Gemini privacy policy remains unchanged: all 300 official pilot conversations run deterministic/privacy-gated with zero official turns sent to Gemini; hybrid Gemini comparison is evaluated only on independently authored sanitized public fixtures. Reports must show exact denominators, provenance and known failures.
- Carry forward and close both Phase 4 pending gates: owner-only live sandbox smoke and independent verification (or clearly recorded fallback if the verifier remains unavailable). No full Phase 4 or Phase 5 PASS claim without completed evidence.
- Avoid redundant checks, scans, subagents and repetitive documentation. Preserve existing green evidence; run targeted tests during implementation, one consolidated final regression, and independent final verification.

### Approach
- **Deployment and live closure:** Use the existing public repository `Mrutunjaya-Panda/reroute-ai` and existing Render URL `https://reroute-ai-2jxn.onrender.com`. Owner will privately configure Render/Atlas for the full live demo: MongoDB, existing authorized demo TMS key, demo/private operator credentials, `EVAL_ROUTES_ENABLED=true`, free-tier Gemini key, and the bounded owner-smoke settings only for the verification window. `/chat` may perform bounded real sandbox writes on designated demo shipments; deterministic fallback must remain.
- **One consolidated owner window:** After implementation, the owner runs one bounded live verification session covering Phase 4 carry-over, live sandbox write/read-back, deployed incognito `/`, `/chat`, `/ops` and evaluator smoke, HTTPS proxy cookie/CSRF/leak checks, and a real idle cold-start measurement. AI prepares exact commands/checklists and reviews sanitized outputs only; never access, print or commit secrets.
- **Evaluation and evidence:** Implement a runnable privacy-gated official 300-conversation aggregate replay, expand independently authored public fixtures and runnable public scripts, add unseen paraphrase/adversarial/injection cases, update the protected evaluation report view with real aggregate data, and document cost/provenance/failure categories honestly.
- **Judge experience:** Make targeted UI/UX improvements within the existing React/Tailwind architecture: clearer judge walkthrough and demo guidance, stronger evidence/timeline/status presentation, useful Evaluation view with real data, multilingual/accessibility and mobile polish. No redesign to a different framework and no speculative enterprise UI.
- **Submission hardening:** Add root `ARCHITECTURE.md`, MIT `LICENSE`, third-party license notices/review, refreshed `docs/discovery.md` within two pages, final README/AI log/`.env.example`, three-line summary under 600 characters, reconciled requirement/roadmap statuses, secret/PII/Git-history audit and walkthrough rehearsal. Release in meaningful atomic commits pushed to the existing remote at milestones.
- **Reliability:** Use existing durable jobs/leases/recovery; add only missing final deployment/live/failure-recovery verification. Keep optional Cloudflare scheduler disabled unless a concrete need and compatibility evidence justify it; it must never become a correctness dependency or keep-alive misuse.

### Constraints
- Planning lock remains in force: no implementation, dependency installation, deployment or live credential/live sandbox action until `/plan 5` creates checked plans and the owner approves execution.
- Deadline targets remain 27 December 2026: core freeze 12:00 noon IST, submission-readiness target 6:00 PM IST, hard deadline 11:59 PM IST; keep the deployment accessible through 31 January 2027 within free-tier limits.
- Owner owns private configuration and live execution. Use only existing authorized resources/tenants; no new research tenants, paid services or unapproved infrastructure. Never place secrets, raw pilot data, customer PII or sensitive logs in Git, docs, screenshots, prompts or chat.
- Preserve established architecture, evaluator wire contracts, tenant isolation, rate limits, STOP obligations, no-false-success rules, `/fixture/reset` test-only boundary and existing Phase 1–4 evidence.
- Use only `gsd-*` subagents when delegation is needed; keep final independent verification as a separate clean-context check. If unavailable, use documented inline fallback with explicit limitation disclosure.
- Final links are the existing GitHub repository and Render URL; add an MIT project license while reviewing third-party dependency licenses.

---

*Last updated: 2026-12-26*
