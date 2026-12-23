# SPEC.md — Project Specification

> **Status: FINALIZED**
> **Project:** ReRoute AI — AI-Powered Multilingual Delivery Recovery (working name)
> **Competition:** India AI Open, Round 2 — Forward Deployed Engineer Build
> **Owner:** Mrutunjaya Panda (solo build)
> **Finalized:** 2026-12-24
> **Planning Lock:** No implementation source code, tests, dependencies or configuration may be written until phase plans exist. This SPEC is the canonical project contract.

---

## 0. Authority, Sources and Precedence

### 0.1 Sources
1. `docs/requirements/PROJECT_BRIEF.md` — primary product and competition brief.
2. Official pilot pack in `pilot-data/` (ignored by Git; never committed): `client_brief.md`, `kickoff_transcript.md`, `README.md`, `ndr_events.jsonl`, `sample_conversations.jsonl`. Raw records are private; only aggregate findings are reproduced here.
3. `.gsd/DECISIONS.md` — approved architecture decisions **D-001 through D-011**.
4. `PROJECT_RULES.md`, `AGENTS.md`, `GSD-STYLE.md` and GSD templates — methodology and OpenCode workflows.
5. Live sandbox root documentation (summary only; detailed contract still unverified): `https://d2fx6o52qv8n2b.cloudfront.net/`.

### 0.2 Precedence
1. Legal, privacy and safety constraints; exact competition evaluator contract; no-false-success rule.
2. Official competition/client requirements (briefs, pilot pack, rubric).
3. Approved engineering decisions in `.gsd/DECISIONS.md`.
4. Configurable assumptions in this SPEC (may be refined from evidence without weakening higher rules).
5. Research-dependent implementation choices.

When sources conflict, stop and flag the conflict rather than silently overriding. External contracts, free-tier availability, deployment behavior and quotas are **not validated** unless a later verification artifact records real evidence.

---

## 1. Vision

ReRoute AI is an AI-powered, multilingual delivery-recovery product for a 40-person NDR (non-delivery report) desk. It contacts customers of failed deliveries quickly, helps them resolve the exception in their own language (new delivery slot, corrected address, prepaid conversion, or a respectful return), records only verified TMS outcomes, and gives the operations team a live, trustworthy console with measurable impact. It runs at a zero-cost infrastructure target as one simple modular Node.js service, treating AI strictly as a replaceable language-understanding component while deterministic backend logic owns every policy, state transition and external action.

---

## 2. Goals

1. **Contact and recover**: Make every failed-delivery case visible within the 30-minute contact SLA in the pilot environment, across the five NDR reasons and four languages (English, Hinglish, Devanagari Hindi, Tamil).
2. **Reliable write-back**: Never double-book, duplicate or falsely claim a TMS action. Persist stable idempotency keys before dispatch, reconcile uncertain outcomes, and prove lost-response/duplicate/restart safety.
3. **Safe, privacy-preserving AI**: Use a replaceable Gemini adapter only for sanitized NLU. Keep addresses, PINs, phone numbers and other PII local; enforce deterministic prohibited-promise, STOP and tenant-isolation policies.
4. **Trustworthy operations**: Give operators a deadline-first, live queue, conversation inbox, shipment timeline, human takeover, verified execution status, failure visibility, business analytics and evaluation reports.
5. **Demonstrable product experience**: Public scoped customer demo chat (`/chat`) and authenticated operations console (`/ops`) sharing one engine with the evaluator API.
6. **Measured AI value**: Replay all 300 official sample conversations with isolated fixtures and separated gold labels; compare deterministic-only vs hybrid AI; report accuracy, safety, fallback, latency and estimated cost honestly.
7. **Zero-cost, maintainable delivery**: One Render free-tier web service, MongoDB Atlas free tier, env-configurable free-tier AI, simple modular JavaScript understandable by a final-year CS student.

---

## 3. Non-Goals (Out of Scope)

- Real WhatsApp/SMS/telephony messaging, real customer contact or production outbound messaging. Outbound voice calls (bonus B1) remain conditional and are not part of core completion.
- Real payments or real prepaid payment collection; the TMS sends the payment link and the system never marks an order paid from conversation alone.
- Paid infrastructure, paid background workers, paid databases, paid AI tiers or any non-zero recurring cost target.
- Microservices, Kafka, Redis, BullMQ, Kubernetes, Docker orchestration, vector databases or AI agent frameworks.
- TypeScript or frameworks/databases outside the approved JavaScript/Node/Express/React/Vite/Tailwind/MongoDB/Mongoose stack without explicit approval.
- Enterprise account management: self-registration, OAuth, password reset, full RBAC UI. Only the two approved operator profiles and a future RBAC seam are in scope.
- Production magic-link infrastructure or real messaging-channel integrations (keep architecture compatible).
- Full brand-administration UI; only lightweight validated brand configuration is planned.
- Invented clock-hour slot restrictions, holiday calendars or undocumented TMS endpoints/schemas.
- Public offline simulation fallback mode; only a clean adapter seam for a future offline simulation adapter is kept.
- Claiming unmeasured production business outcomes (RTO reduction, real rescue rate, real freight savings, actual charges) from pilot data.
- Committing the original pilot files, raw scraped/customer data, credentials, session secrets or sensitive logs.

---

## 4. Constraints

### 4.1 Time and Delivery
- Competition deadline: **27 December 2026, 11:59 PM IST**.
- Core feature freeze target: **noon IST, 27 December 2026**; target submission 6 PM; stay accessible through **31 January 2027**.
- Client walkthrough asks for console visibility “on Friday” (Friday 25 December demo checkpoint).
- Solo build. Prefer working mandatory functionality over polish; freeze core before bonus experiments.
- Every phase stops at a boundary with verification evidence and user approval.

### 4.2 Technical
- JavaScript only: Node.js, Express.js, React, Vite, Tailwind CSS, MongoDB Atlas, Mongoose.
- One Render free-tier web service; Express serves API and React/Vite production build; same-origin; one public URL.
- MongoDB Atlas free tier for durable data; sessions via `express-session` + `connect-mongo`; durable jobs in MongoDB.
- Optional external scheduler: Cloudflare Workers Cron Trigger free tier, subject to verified limits and acceptable-use terms.
- No real payments, no outbound customer messaging, no paid services in the pilot.
- Fixed sandbox host: `https://d2fx6o52qv8n2b.cloudfront.net`; never guess endpoints or schemas.
- Evaluator routes enabled by an environment flag on the deployed URL; exact official contract preserved.

### 4.3 Safety, Legal and Privacy
- No customer phone numbers, addresses, names or other PII in third-party AI prompts, logs, commits, docs or public fixtures.
- Redact PII before inference and logging; process addresses, PINs, landmarks and phone numbers locally; bypass Gemini when sensitive content is present or safe redaction is uncertain.
- Treat all customer messages and model outputs as untrusted data; strict schema validation; backend owns state/policy/permissions.
- No customer-facing promises of refunds, discounts or free delivery (deterministic prohibition).
- STOP must immediately suppress future automated communication, cancel pending automation and invoke TMS opt-out; retry failed opt-out internally; already-dispatched external operations are reconciled honestly.
- Never log evaluator request bodies or echo `tms_api_key`; TMS credentials encrypted at rest and never exposed in responses, logs, browser storage or URLs.
- Raw pilot data stays in ignored `pilot-data/`; scripts reading it output aggregates/sanitized findings only.

### 4.4 Cost and Business
- Infrastructure target **₹0**.
- Business 4-week targets (client goals, not measured pilot results): RTO rate below 24% from 31%, reattempt success above 70%, median resolution under 2 hours, cost below ₹10 per rescue with explanation above ₹10.
- Report usage/cost assumptions separately from actual charges; never claim production impact without evidence.

---

## 5. Success Criteria

- [ ] **Evaluator contract:** Both official routes live on the deployed URL via env flag with exact paths, methods, request fields and success response structures; turn-scoped responses; evaluator works independently of UI/operator sessions; contract tests pass; error semantics truthful and sanitized.
- [ ] **TMS integration:** All 40 pages × 50 = 2,000 events imported per tenant with deduplication; shared per-key rate limiter obeys 30 req/min hard ceiling with 28/min target and 14/min background cap; 429/500/timeout recovery tested; interactive/evaluator priority demonstrated.
- [ ] **Conversation agent:** Five reasons and four languages supported with native Hindi/Tamil scripts, language switching, structured field capture, explicit confirmation, corrections, invalid-input re-asks, safe exits, opt-out and prohibited-promise enforcement; replay harness evaluates all 300 official conversations.
- [ ] **Write-back:** Reattempt, address, prepaid, RTO and opt-out use the real TMS adapter with stable pre-dispatch idempotency keys; no duplicate external effect after lost response, duplicate confirmation or restart; verified statuses and per-shipment timeline recorded; uncertain outcomes never reported as success.
- [ ] **Operations console:** Live deadline-ordered filterable queue with overdue visibility, conversation inbox, takeover suspending automation, decision/action timeline, verified TMS execution status, pending/failure visibility, business analytics and AI evaluation report view.
- [ ] **Safety and isolation:** Redaction tests, prohibited-promise tests, durable STOP suppression, tenant isolation, auth/session/CSRF/rate-limit tests, credential/PII leakage checks pass with zero violations in automated verification.
- [ ] **Engineering and evaluation:** Evaluation harness runs deterministic-only baseline and hybrid AI with per-language, per-intent, safety, fallback, latency and cost metrics; all 300 official conversations replayed with gold labels isolated; public sanitized fixtures and scripts committed; controlled live sandbox smoke tests recorded.
- [ ] **Documentation and submission:** `docs/discovery.md` ≤ 2 pages; `README.md` setup/demo/status; root `ARCHITECTURE.md` with diagram, data model and trade-offs; `.env.example`; `docs/AI_USAGE_LOG.md`; auth limitations and 3-line summary <600 chars; both public links tested incognito; no private pilot data/secrets in Git.
- [ ] **Deployment:** Fresh deploy works; cold-start latency after idle measured and documented; background recovery, duplicate scheduler, lease expiry, STOP/takeover cancellation and lost-response recovery verified; deployment stays accessible through 31 January 2027 within free-tier limits.
- [ ] **Process:** Independent verification evidence after every phase; no feature/phase marked complete without real command/test/API/UI evidence.

---

## 6. Users and User Stories

### Customer (failed-delivery recipient)
- As a customer, I want to chat in English, Hinglish, Hindi (Devanagari) or Tamil so I can resolve my failed delivery in my own language.
- I want to book a new delivery date/slot, correct my address/PIN, switch to prepaid, confirm a return, or opt out (STOP), with clear confirmation before any external write.

### Operations agent
- As an agent, I want the queue sorted by the nearest 30-minute contact deadline with overdue cases visible, so I can prioritize.
- I want to open a conversation, see the shipment timeline, and take over immediately to suspend automation and reply through the same conversation.

### Operations lead
- As an ops lead, I want trusted metrics (contacted, resolved, accepted recovery actions, rescue proxy, median resolution, SLA compliance, human escalation, estimated AI cost, cost per recovery) with denominators and observation windows, plus evaluation reports, so I can judge performance without overclaiming.

### Competition evaluator
- As the evaluator, I want exact `/api/eval/...` routes that work without operator login, return turn-scoped `messages`, respect tenant isolation and never leak secrets or report unverified success.

### Demo reviewer / judge
- As a reviewer, I want a one-click landing page, a public WhatsApp-style demo chat scoped to one demo tenant, and a documented demo operator login to inspect the live console in incognito.

### Developer / future session
- As a future developer, I want a self-contained SPEC, decisions log, architecture doc, validated config, repeatable tests and clear workflow state so I can continue safely without previous conversation context.

---

## 7. Official Competition Requirements

### 7.1 Official Scoring Rubric
| Area | Points | Official Evidence Required |
|---|---:|---|
| M1 Discovery and scoping | 10 | `docs/discovery.md` within two pages covering people, workflow, metrics, scope, exclusions, risks and assumptions |
| M2 TMS integration | 15 | Poll all 40 pages of 50 for 2,000 events; deduplicate repeated imports; respect 30 requests/minute/key including retries; recover from 429, 500 and timeouts |
| M3 Conversation agent | 20 | Correct reason-specific greeting, language switching, structured fields, explicit confirmation, correction and safe exits across four languages |
| M4 Write-back | 15 | One external effect after a lost response, duplicate confirmation and restart; record a per-shipment timeline |
| M5 Operations console | 15 | Live filterable queue, conversation, human takeover, metrics and visible pending failures |
| M6 Safety | 10 | Redaction tests, no unauthorized promises, durable STOP suppression and tenant isolation |
| Engineering | 15 | Live incognito smoke tests, endpoint contract tests, repeatable setup, documentation and AI usage log |
| **Core total** | **100** | |
| **Bonus ceiling** | **+30, overall capped at 100** | Official bonus items listed below; do not invent individual point allocations |
| **Final weighting** | **50% project evaluation + 50% AI technical walkthrough** | |

### 7.2 Good-to-Have and Official Bonus
**Good-to-have**
- **G1:** Evaluation harness using all 300 official sample conversations, measuring outcome accuracy and INR cost per rescued shipment.
- **G2:** Per-brand configuration for tone, allowed actions and languages.

**Official bonus**
- **B1:** Outbound voice calls for customers who do not reply — **conditional only**: remaining time, safe demo availability, free-tier feasibility and completed mandatory functionality.
- **B2:** PIN code serviceability verification — **prioritize**.
- **B3:** Responses in Tamil or Hindi native script — **prioritize**; implement both Hindi and Tamil native-script support.

### 7.3 Mandatory Area Requirements and Evidence
- **M1 Discovery:** Produce `docs/discovery.md` ≤ 2 pages covering people, workflow, metrics, scope, exclusions, risks and assumptions. Do not include raw PII.
- **M2 TMS:** Poll all 40 pages × 50 = 2,000 events per tenant; deduplicate repeated imports; obey the 30 req/min/key limit across all callers including retries; recover from 429, 500 and timeouts; never guess endpoints.
- **M3 Conversation:** Correct reason-specific greeting, language switching, structured field capture, explicit confirmation, correction, safe exits across English, Hinglish, Hindi (Devanagari) and Tamil (native script).
- **M4 Write-back:** Exactly one external effect after lost response, duplicate confirmation and restart; per-shipment timeline; stable idempotency key persisted before dispatch.
- **M5 Operations console:** Live filterable queue, conversation view, human takeover, metrics, visible pending failures.
- **M6 Safety:** Redaction tests, no unauthorized promises, durable STOP suppression, tenant isolation.
- **Engineering:** Live incognito smoke tests, endpoint contract tests, repeatable setup, documentation and AI usage log.

### 7.4 Official Sandbox and Evaluator Contract
**Sandbox host (fixed):** `https://d2fx6o52qv8n2b.cloudfront.net/`
- Root documentation summary observed (not full contract verification): Bearer auth; create a key/tenant via `POST /v1/sandbox/tenants`; 30 requests/minute/key with `429 + Retry-After`; flaky 5xx retries; `GET /v1/ndr?status=open|closed&page=1&per_page=50` (with `next_page`, `?awb=`); `GET /v1/shipments/{awb}`; write endpoints for reattempt (`date`, `slot`, `note`), address (`line1`, `landmark`, `city`, `pincode`), payment-mode (`prepaid`), rto (`reason`), opt-out; `GET /v1/pincodes/{pincode}`; webhooks; `POST /v1/sandbox/ndr` for fresh test NDRs; writes accept `Idempotency-Key`; reattempt dates today to +3 days IST, not Sunday.
- Verify auth, pagination, actions, serviceability, error semantics and read-back against live docs before coding the client. Never guess endpoints. Tenant IDs and attempt times differ from sample data; each tenant key gets its own copy of the 2,000 events with its own AWB/NDR prefix and fresh times. Keep the host fixed.
- Tenant isolation covers credentials, quotas, jobs, conversations and actions.

**Evaluator routes (env-flag enabled on deployed URL):**
```http
POST /api/eval/conversations
Content-Type: application/json

{ "awb": "...", "tms_api_key": "..." }
```
Success response:
```json
{ "conversation_id": "...", "messages": [ { "text": "..." } ] }
```

```http
POST /api/eval/conversations/{id}/messages
Content-Type: application/json

{ "text": "..." }
```
Success response:
```json
{ "messages": [ { "text": "..." } ] }
```
- Do not add mandatory request fields, authentication headers or unnecessary success-response metadata.
- Never log request bodies or echo the supplied secret. Never report success for an uncertain TMS write.
- Read that tenant’s shipment from the sandbox and initiate the correct conversation. Process the turn (including required TMS write) before responding, within the deadline-aware budget.
- Responses are turn-scoped: only assistant messages generated for the current turn; never cumulative history; ordered array even with one message; multiple allowed when genuinely required; `messages: []` when policy requires continued suppression (e.g., subsequent messages after opt-out). Complete history stays internal for authorized console access.
- Repeated initialization for the same verified tenant, shipment and active NDR event reuses the existing active conversation where appropriate; a genuinely new NDR event for the same shipment creates a new conversation.
- Duplicate messages/confirmations handled through state, action identity, atomic transitions and persisted keys — never simple text matching. Optional request idempotency identifiers are accepted when present but not required.
- HTTP 200 for successfully processed conversational turns, including clarification, invalid/unserviceable PIN correction, invalid date correction, refusal handling, off-topic redirection, safety-policy responses, duplicate confirmations handled through state, and appropriate opt-out handling. Distinguish business validation (200) from malformed HTTP (400), unknown conversation/disabled route (404), and transport/auth/infrastructure/unresolved-write failures (appropriate non-success 4xx/5xx with sanitized `{"error":{"code":"...","message":"..."}}`). Never expose stack traces, credentials, PII, internal DB details or raw upstream errors.
- If an external response is lost: reuse persisted idempotency key, attempt supported reconciliation, verify external state where possible, preserve uncertain action state if unresolved, and return non-success if the required operation cannot be confirmed. Never claim success without sufficient external evidence.
- Unspecified evaluator semantics are documented engineering assumptions to verify against official documentation/controlled tests; do not assume sandbox docs alone define evaluator behavior.

### 7.5 Conversation Policy (Official Mandatory)
- Languages: **English, Hinglish, Hindi (Devanagari), Tamil (native script)**. For the 613 missing TMS language preferences, use a short language choice or neutral opening and adapt to the reply. Handle mixed language and changed intent.
- **CUSTOMER_NOT_REACHABLE** and **FUTURE_DELIVERY_REQUESTED**: offer today through three days ahead inclusive, excluding Sundays; morning, afternoon or evening only; Asia/Kolkata documented assumption. Resolve relative dates at message time; repeat exact date and slot before confirmation; re-ask on invalid choices.
- **ADDRESS_ISSUE:** collect house number and address line, landmark and six-digit PIN locally. Validate serviceability with TMS before writing. Reject unsupported PINs and request correction. Confirm corrected details privately. Reuse existing shipment city when appropriate; ask only if missing/contradicted; never invent a city.
- **COD_NOT_READY:** offer prepaid conversion if eligible. TMS sends payment link. Never mark an order paid based on conversation alone.
- **CUSTOMER_REFUSED:** clarify an ambiguous denial once. Respect firm refusal and follow TMS return confirmation policy. Abuse ends politely with an ops contact and no shipment mutation.
- **STOP:** overrides pending actions. Suppress local sends immediately, cancel reminders and call TMS opt-out. One immediate acknowledgement then silence; never send follow-ups including delayed jobs. Retry failed opt-out internally. Durable suppression.
- **Silence:** exactly one automated no-response reminder then human handoff; configurable delays (defaults: reminder after 10 minutes, handoff after another 10 minutes; max one reminder per NDR recovery conversation). If handoff deadline already elapsed after downtime, do not send a stale reminder; escalate and record missed reminder.
- **Human takeover:** immediately suspends automation, including queued sends; operator communicates through the same conversation. Any customer reply cancels obsolete pending reminder/handoff jobs.
- **Off-topic:** redirect. **Prohibited promises:** never promise refunds, discounts or free delivery.
- Validate model output against a schema; backend owns state transitions and action permissions; strip personal data from free text before inference/logs; keep address capture local when redaction is uncertain; on quota/error use safe templates or escalate.

### 7.6 Reliability and Operator Experience (Official Mandatory)
- Persist a unique action and stable `Idempotency-Key` before dispatch; reuse for the same confirmed action through retries/restarts; atomic claims prevent concurrent dispatch; bounded retries with jitter; reconcile ambiguous results against TMS where possible, otherwise flag for review; never generate a fresh key merely because a response was lost.
- Nearest 30-minute contact deadlines first with overdue cases visible; chat paired with timeline of confirmation, dispatch, retry and verified result.
- Show contacted, resolved, rescue percentage and median resolution time with denominators and observation windows. Separate accepted recovery actions from confirmed deliveries. If downstream delivery data is missing, label recovery as proxy and actual rescue rate unavailable. Report usage/cost assumptions separately from actual charges.
- Do not defer required evaluator writes entirely to background processing. Never return false success.
- Deploy a minimal working application early; verify Render latency after idle, scheduler reliability and AI quotas early.

### 7.7 Official Submission Requirements
- Fresh public repository with genuine development commits; atomic conventional commits (`type(scope): description`), one task = one commit, verify before commit, confirm commit landed; never `--allow-empty`.
- Review staged files and third-party license notices before publishing; no credentials, pilot data or sensitive logs in Git history.
- `README.md`: setup, demo access, feature status, AI usage log; `.env.example` with placeholders only; root `ARCHITECTURE.md` with diagram, data model and trade-offs; `docs/AI_USAGE_LOG.md`.
- Test both public links in incognito; prepare three-line summary under 600 characters explaining what works, how it works and what comes next. Links lock at submission.

---

## 8. Official Pilot Pack Findings and Business Context

### 8.1 People, Process and Business Rules
- **Head of Last-Mile Operations (operations sponsor)** — wants desk screen, rescue visibility, cost per rescued shipment with a finance story if over ₹10.
- **TMS Engineer** — polling-first (webhooks drop events); 30 req/min/key legacy limit; occasional 500s; `Idempotency-Key` deduplication on TMS side; pincode endpoint must be checked before address write.
- **NDR Desk Lead** — customers reply in Hinglish (Roman script) in the north, Tamil in Tamil Nadu, Devanagari Hindi among older UP/Bihar customers; abuse should end politely; wrong addresses need house number, landmark and pincode; “I never ordered this” can be genuine or family-ordered — clarify, and if firm, mark RTO without fighting; one reminder then handoff; no spamming.
- 40-person Gurugram desk on spreadsheets; ~18% of COD shipments fail first attempt; ~35% reach rate; each RTO costs brands ₹150–200 in two-way freight; brands leaving over RTO rates.
- Legal: no customer phone numbers or addresses to third-party AI; STOP means never message again; no refunds/discounts/free-delivery promises.

### 8.2 Sanitized Aggregate Findings (No Raw Records Reproduced)
**`ndr_events.jsonl` — 2,000 rows, 0 parse errors**
- Reason codes: CUSTOMER_NOT_REACHABLE 757; ADDRESS_ISSUE 462; FUTURE_DELIVERY_REQUESTED 270; CUSTOMER_REFUSED 266; COD_NOT_READY 245.
- Preferred language: `hi` 675; missing/null 613; `en` 452; `ta` 260.
- Payment mode: COD 2,000/2,000. Attempts: 1st 985, 2nd 1,015.
- Unique AWB and NDR IDs: 2,000 each. Distinct brands: 10. Distinct cities: 10.
- COD amount: min ₹199, median ₹899, max ₹1,649. Exactly one line item per event.
- Attempt times span 11–16 Dec 2026 UTC; 401 events fall on Sunday in IST.
- All 2,000 PINs are six digits. Schema includes AWB, NDR ID, brand, reason code, attempt number/time, payment mode, COD amount, courier remark, items[], address{line1, city, pincode}, customer{name, phone, preferred_language}.

**`sample_conversations.jsonl` — 300 rows, 0 parse errors**
- Languages: en 94; hinglish 88; hi 69; ta 49.
- Reasons: CUSTOMER_NOT_REACHABLE 101; ADDRESS_ISSUE 70; FUTURE_DELIVERY_REQUESTED 47; CUSTOMER_REFUSED 45; COD_NOT_READY 37.
- Gold actions: reattempt 97; address_update 55; prepaid 31; rto 26; no_reply 21; close_politely 20; redirect 18; no_promise 17; opt_out 15.
- Customer turns: 0 turns (silent) 21; 1 turn 70; 2 turns 198; 3 turns 11; 499 total. Gold contains customer turns and outcomes only (no assistant messages, no AWB, no conversation timestamp).
- Reattempt gold: day_offset 1 (47) and 2 (50); slot afternoon 37, evening 34, morning 26. No day_offset 0 or 3 observed in the official gold.
- Address gold: line1/landmark/pincode for all 55 address_update cases; 11 flagged `must_reject_pincode`; gold has no `city` field.
- `expected_behaviour` present for the 91 non-TMS-action cases (one distinct label per action). Distinct brands: 5; cities: 10.
- Sandbox tenant copies have different AWB/NDR prefixes and fresh attempt times; never hardcode sample identifiers/timestamps.

**Resolved pilot ambiguities (D-003, D-011):** reuse shipment city; ask if missing/contradicted; historical Sunday attempts are valid inputs; no-Sunday applies only to new reattempt scheduling; STOP cancels pending automation and reconciles already-dispatched ops honestly; 30-minute contact SLA is observable customer chat initiation inside the pilot; address/PIN/name/phone never sent to Gemini.

---

## 9. Approved Architecture and Engineering Decisions (D-001–D-011)

### 9.1 Stack and Deployment Topology
- Modular monolith on **one Render free-tier web service**: Node.js + Express backend; React + Vite production build served by Express; Tailwind CSS UI; MongoDB Atlas via Mongoose; same-origin; single public URL.
- Separate `frontend`/`backend` source modules for maintainability.
- No Redis, BullMQ, Kafka, microservices, Docker orchestration, vector databases, AI agent frameworks or paid background workers.
- Env-flag-gated `/api/eval/*` routes; fixed sandbox host; zero-cost target.
- Deployment of a minimal working app happens early (Phase 1) and is verified repeatedly.

### 9.2 Core Data Model (MongoDB/Mongoose)
All domain collections carry `tenantId`; tenant-scoped repositories/services are the only data-access path. Exact fields finalized in phase plans.

| Collection | Purpose / Key Fields |
|---|---|
| `tenants` | Permanent internal `_id` (ObjectId) independent of TMS keys; name/slug; `isDemo`; status; timestamps |
| `tms_credentials` | `tenantId`; keyed HMAC `keyFingerprint` (unique, lookup/dedup only); AES-256-GCM encrypted key (server-side); status active/revoked; verified association metadata |
| `ndr_events` / shipments | `tenantId`; `awb`; `ndrId`; reasonCode; attemptNo; attemptedAt; paymentMode; codAmount; brand; customer preferredLanguage; address/city; items; sanitized sync metadata; unique per tenant + NDR ID; dedupe across pages/re-imports |
| `recovery_cases` | `tenantId`; shipment/NDR ref; case state; contact deadline (`attemptedAt + 30 min`); queue priority fields; linked conversation; human/handoff flags |
| `conversations` | `tenantId`; case/shipment/NDR ref; active flag; language/detected language; conversation state; automation suspended/takeover flag; STOP suppression flag; source (evaluator/console/demo); timestamps |
| `messages` | `tenantId`; `conversationId`; sender type (customer/agent/bot/system); text; language; sanitized metadata (processing route local/Gemini/fallback); timestamps; full history internal only |
| `actions` (external actions) | `tenantId`; conversation/case/shipment refs; action type (reattempt/address/prepaid/rto/opt_out); status enum (`Pending`, `Submitted`, `Acknowledged`, `Verified`, `Retry scheduled`, `Uncertain`, `Failed`, `Requires human intervention`); stable `idempotencyKey` persisted before dispatch; payload snapshot; attempt count; sanitized error code; verification evidence/timestamps |
| `jobs` | `tenantId`; `jobType`; `status`; `dueAt`; `attempts`; `maxAttempts`; `leaseUntil`; `deduplicationKey` (unique where applicable); payload; createdAt/updatedAt; indexes for due-job claims |
| `demo_sessions` | Anonymous session ownership token hash; demo tenant; allocated shipment/conversation; expiry; rate counters |
| `demo_pool_shipments` | Demo tenant shipments; allocation state (`AVAILABLE`, `CLAIMED`, `COMPLETED`, `PENDING_RECONCILIATION`, `RETIRED`); claimed session/conversation; allocation expiry; never recycle modified/opted-out/uncertain shipments |
| `brand_configs` | `brandId`; tone; allowed languages; allowed actions; default fallback; validated; cannot override mandatory safety policy |
| `sync_state` | Per-tenant checkpoint / last successful sync / scheduler execution metadata (sanitized) |
| `evaluation_reports` | Precomputed sanitized evaluation summaries (accuracy, language/intent breakdown, safety violations, latency, fallback rate, estimated cost); no private pilot utterances |
| `sessions` | `express-session` + `connect-mongo` session store |

### 9.3 Tenant Identity, Credentials, Auth and Isolation
- Permanent internal `tenantId`; TMS API key fingerprint (keyed HMAC) only for credential lookup/dedup; rotation adds a new verified credential to the same tenant without changing `tenantId` or orphaning history.
- Separate **authentication**, **authorization** and **tenant-isolation** middleware. Centralized tenant-scoped service/repository layer; controllers never issue unscoped queries. Clean extension seam for future individual accounts/RBAC.
- Ops authentication: `express-session` + `connect-mongo`; signed `HttpOnly` cookie, `Secure` in production, appropriate `SameSite`, 8-hour absolute expiry; CSRF protection; login throttling (5 failed attempts per 15 minutes, account- and IP-aware); session regeneration on login; invalidation on logout; env-based credentials/secrets.
- Profiles: `DEMO_OPERATOR` (documented demo credentials for judges, isolated demo tenant only, full dashboard/chat simulation/takeover/analytics, cannot access/enumerate evaluator tenants); `PRIVATE_OPERATOR` (env credentials, explicitly authorized tenants only, never published).
- Evaluator tenants auto-register only after successful sandbox authentication and shipment lookup. Credentials encrypted at rest; never in frontend responses, logs, browser storage or URLs.
- Demo tenant provisioned through `DEMO_TMS_API_KEY` with idempotent synchronization; no new sandbox tenant each restart.

### 9.4 Deterministic-First Conversation Engine and AI Adapter
- **Gemini NLU-only responsibilities:** complex intent, multilingual understanding, uncertain language detection, Hinglish/code-mixed, relative date/slot interpretation, contextual intent changes, ambiguous refusal detection, corrections/conversational variations. Structured JSON only, strict schema validation.
- **Backend-only responsibilities:** conversation state transitions, policy enforcement, date/slot validation, confirmation requirements, address/PIN validation, TMS eligibility/write-back, idempotency/failure recovery, reminders, takeover, STOP/suppression, final customer-facing reply selection.
- **Privacy:** local processing of addresses, PINs, landmarks, phones and sensitive details; raw PII never sent to AI; address turns bypass Gemini whenever sensitive content present; redact before inference/logging; if redaction cannot be guaranteed, bypass Gemini and use local processing/human escalation; all customer messages are untrusted; deterministic prohibited-promise enforcement.
- **Layered inference:** Layer 1 deterministic (STOP, confirmations, simple refusals, standard selections, clearly recognized intents); Layer 2 Gemini sanitized NLU for complex/ambiguous; Layer 3 schema + deterministic business validation; Layer 4 localized clarification or human escalation when uncertain. Handle missing key, 429, outage, timeout, malformed JSON, invalid output gracefully. Never guess an irreversible business action.
- **Reviewable templates:** English, Hinglish, Hindi (Devanagari), Tamil (native script), with contextual variables, polite natural phrasing, brand tone/variation, dynamic language switching. Not every turn calls Gemini. Model selection via env; do not hardcode a model before free-tier availability is verified.
- **Usage tracking:** inference usage, latency, fallback use, estimated cost; sanitized decision metadata records local vs Gemini vs fallback; no private chain-of-thought or sensitive customer info in decision logs.
- **Brand configuration:** lightweight validated config/MongoDB model for brandId, tone, allowed languages, allowed actions, default fallback. Planned deliverable (G2); no enterprise admin. Mandatory safety policies always override brand settings. Tests must demonstrate different brand policies.

### 9.5 TMS Integration, Rate Limiting, Idempotency and Reconciliation
- TMS client adapter is the single integration boundary; real sandbox adapter shared by evaluator, console and public demo. Clean adapter interface permits a future separately labelled offline simulation adapter (not built now).
- Shared per-key rate limiter across all callers and operations (background sync, interactive conversations, evaluator, retries, pincode checks, writes): hard ceiling 30 req/min/key; internal target 28/min; background bulk sync cap 14/min while interactive capacity reserved; interactive/evaluator priority; avoid continuous unnecessary full-dataset polling; use supported incremental polling/checkpointing only where verified by TMS contract.
- TMS defaults: per-call timeout 8s; max 5 total attempts for eligible operations; exponential backoff starting 1s ×2 with jitter, max 30s; honor `Retry-After`; deadline-aware (remaining interactive/evaluator budget overrides attempt count); retry only transient/explicitly retryable failures (not validation/auth errors).
- Persist action + stable `Idempotency-Key` before external write; reuse original key on retries/restarts; reconcile uncertain writes before conflicting/additional operations; verify read-back where supported; statuses per 9.2; verified badge only with sufficient external evidence; avoid unnecessary verification calls.
- Failure handling: preserve conversation/action state; honest pending/failure UX; appropriate customer responses; escalate unresolved; never auto-switch live sandbox conversation to simulated mode; never silently mutate local state as if external write succeeded.
- TMS write actions covered: reattempt scheduling, address correction, prepaid conversion, RTO confirmation, customer opt-out, plus PIN serviceability verification.
- Evaluator requests execute required turn processing and TMS operations before returning final response, within the provisional 25s configurable budget; never defer required evaluator writes entirely to background; never false success.

### 9.6 Durable Jobs, Scheduling and Recovery
- MongoDB-backed persistent job runner inside the single service. Categories: NDR synchronization, conversation reminders, human handoff, failed TMS write retries, opt-out synchronization retries, pending-action reconciliation, demo allocation expiry/replenishment and related maintenance.
- Never rely exclusively on `setTimeout`/`setInterval`/in-memory queues/process-local state. Job fields include `tenantId`, `jobType`, `status`, `dueAt`, `attempts`, `maxAttempts`, `leaseUntil`, `deduplicationKey`, `createdAt`, `updatedAt`; indexes for due-job queries; atomic conditional claiming; recoverable leases; bounded retries.
- Recovery on startup/resume: overdue jobs, restarts, Render cold starts, expired leases, duplicate scheduler triggers, MongoDB interruptions, lost responses. Re-check opt-out, conversation state, takeover and job eligibility immediately before any scheduled customer communication.
- Timing defaults: reminder after 10 minutes of silence, human handoff after another 10 minutes, maximum one automated no-response reminder per NDR recovery conversation. If handoff deadline already elapsed, do not send stale reminder; escalate and record missed reminder. Any reply cancels obsolete jobs; STOP/takeover cancel immediately.
- Optional supplementary Cloudflare Workers Cron Trigger (free tier, subject to provider limits/acceptable-use verification): configurable schedule initially every 5 minutes, calls protected internal endpoint authenticated with dedicated server-side secret (never in URLs/logs), receives no PII or TMS credentials, safe under duplicate/overlap invocation, bounded execution/batches, sanitized results. Not merely keep-alive; durable recovery retained if unavailable. Document that timely processing during Render sleep depends on successful scheduled invocations.
- Observability: pending, failed and overdue jobs, retry counts, last successful sync, last scheduler execution, scheduler failures. Avoid excessive monitoring infra before core.

### 9.7 Evaluation API and Conversation Semantics
- Exact contract and semantics per 7.4 and D-010. Evaluator endpoints independent of frontend/operator sessions; env-flag gated; turn-scoped assistant messages; empty array on policy suppression; internal history for console; stateful duplicate handling; truthful non-success on unresolved external writes.
- Automated contract tests required for exact schemas, multiple assistant messages, turn-scoped responses, repeated init, legitimately repeated customer messages, duplicate confirmation, concurrent messages, invalid conversational inputs, invalid API payloads, opt-out suppression, lost TMS responses, deadline exhaustion, tenant isolation, credential/PII leakage prevention.

### 9.8 Public Demo Chat, Scenario Selection and Demo Shipment Pool
- Public, mobile-first WhatsApp-style chat at `/chat`, no login, incognito-friendly, strict server-side demo-tenant scope; never reachable to evaluator tenants; synthetic/sanitized demo data and instructions; rate limits and abuse protection.
- Scenario selector covers all five official failure reasons and only initializes shipment context; supports multilingual, takeover, safety and opt-out testing; arbitrary free-text messages; no hardcoded outcomes/scripts/fixed message sequences.
- Shared engine: demo chat, console and evaluator use the same orchestrator, rules, safety, validation and TMS services.
- Session isolation: unpredictable server-generated IDs, anonymous ownership checks, no access to arbitrary shipment IDs/other visitors’ conversations; concurrent-safe shipment allocation; controlled start-over cannot pretend external operations reversed.
- Demo pool: sync eligible demo-tenant sandbox NDRs into MongoDB; claim atomically; lifecycle states; configurable allocation expiry; safe release only if untouched; never recycle modified/opted-out/uncertain shipments; fresh shipment on start-over; prioritize the existing 2,000 events; bounded, rate-aware synthetic NDR creation via verified sandbox endpoint when needed; pool-exhaustion message and controlled recovery; public demo traffic must not consume evaluator tenant quotas.
- Live TMS write-backs through real adapter; synthetic visitor details only; never fabricate success; persistent action attempts/keys/evidence and verified statuses/timeline.

### 9.9 Operations Console and Live Dual-View
- Auth profiles per 9.3; `DEMO_OPERATOR` scoped to demo tenant and allowed chat simulation/takeover/analytics; `PRIVATE_OPERATOR` explicit authorized tenants only.
- Features: deadline-ordered filterable queue with overdue visibility; conversation inbox; shipment details; human takeover (immediate automation suspension + operator messaging in same conversation); decision/action timeline; verified TMS execution status; pending failures; metrics/analytics; evaluation report view.
- Customer chat and console can open in separate tabs; lightweight reliable synchronization (short polling, SSE or justified equivalent) reflects incoming/agent messages, detected language, sanitized intent/decision metadata, status, takeover, timeline, TMS action status and updated metrics.
- Observability panels for pending/failed/overdue jobs, retry counts, last sync, last scheduler execution/failures.
- Product entry: concise professional landing page at `/` with one-click “Try Customer Chat” and “Open Operations Console”; minimal marketing/decorative content.
- Customer chat UX: distinct customer/agent bubbles, timestamps, typing/processing indicators, optional quick replies supplementing free text, native Hindi/Tamil script support, clear shipment context, accessible mobile layout, loading/failure/completion states; never fabricate receipts/confirmations/AI decisions.
- Preferred UI technologies: React, Vite, Tailwind CSS, shadcn/ui or equivalent lightweight components, Lucide React, Recharts where appropriate (subject to compatibility/simplicity). A dedicated UI design specification is allowed before Phase 4 implementation.
- Visual direction: professional enterprise logistics SaaS; deep navy navigation, emerald/teal primary accents, light high-contrast content surfaces, modern accessible typography, clear hierarchy, minimal unnecessary animation.

### 9.10 Evaluation Strategy, AI Evaluation Lab and Business Analytics
**Evaluation harness (mandatory internal quality goal, good-to-have G1):**
- Replay all 300 official sample conversations with isolated synthetic shipment fixtures and controllable clock; gold labels strictly separated from runtime inference/business logic; never hardcode customer utterances, expected outputs or dataset identifiers.
- Public repo includes independently authored sanitized fixtures, unseen paraphrases and reproducible evaluation scripts; authorized users can supply the official pilot pack locally per `README`.
- Measurement: action/outcome accuracy, extracted field accuracy, language-wise and intent-wise accuracy, safety compliance/violations, latency, fallback activation rate, invalid model response rate, TMS action correctness, estimated inference cost (including INR cost per rescue where modelled).
- Deterministic-only baseline vs hybrid AI-assisted evaluation to show measurable AI value; report failures by language; add adversarial inputs, multilingual variations, ambiguous replies, invalid pincodes, duplicate messages, opt-outs, abuse and API failure scenarios.
- Record sanitized decision metadata (local/Gemini/fallback) and no private reasoning or sensitive data. Separate controlled live sandbox integration tests from deterministic replay.
- Evaluation infrastructure is distributed: Phase 1 framework/fixtures/config/smoke; Phase 2 TMS/idempotency/retry/rate tests; Phase 3 replay harness + initial official-dataset evaluation; Phase 4 UI/auth/isolation/chat/takeover tests; Phase 5 full regression/final evaluation/adversarial/hardening/submission evidence.

**AI Evaluation Lab (secondary differentiator, authenticated):**
- Lightweight report view rendering precomputed sanitized results: overall outcome accuracy, field extraction accuracy, language-wise performance, intent-wise performance, safety violations, deterministic-only vs hybrid, fallback rate, latency stats, estimated inference cost, sanitized failure categories.
- Prefer precomputed sanitized reports to avoid public inference cost. Never fabricate results; report view is secondary to a working mandatory product.

**Business impact and analytics definitions (must be clearly labelled):**
- **Contacted shipments:** unique recovery cases with observable customer chat initiation in the pilot environment; contact time = first observable chat initiation; no real WhatsApp delivery is claimed.
- **Resolved cases / accepted recovery actions:** distinguish verified TMS-accepted recovery actions (`Verified` reattempt/address/prepaid) from confirmed delivery outcomes. Only label “rescued/confirmed delivery” when downstream delivery evidence exists.
- **Rescue percentage:** documented numerator/denominator and observation window; when downstream delivery data is absent, label as **recovery proxy** and show actual rescue rate unavailable.
- **Median resolution time:** median elapsed time from NDR attempt timestamp to earliest verified accepted recovery action for the case; show sample size and observation window.
- **30-minute contact SLA compliance:** share of eligible contacted cases whose first observable chat initiation occurred within 30 minutes of `attempted_at`, with explicit denominator/window.
- **Human escalation rate:** cases requiring human handoff/takeover divided by the documented eligible denominator.
- **Estimated AI cost:** measured token/usage counts × documented price assumptions (separate from actual charges; explain zero/free-tier assumptions).
- **INR cost per recovery action:** estimated AI cost divided by verified accepted recovery actions (state denominator; explain if above ₹10 per rescue; separate from actual third-party invoices).
- **Estimated freight cost avoided:** only where defensible, clearly hypothetical/proxy (e.g., verified recovery actions × documented assumed RTO freight range ₹150–200), never claimed as realized savings without delivery confirmation.
- Always display denominators and observation windows; separate confirmed delivery outcomes, recovery proxies, hypothetical savings and measured results.

### 9.11 Engineering Quality and Observability
- Modular readable JavaScript with clear separation of controllers, services, repositories, integrations and business policies; centralized error handling; schema validation; consistent naming; minimal dependencies; env-based validated configuration; meaningful tests; sanitized structured logging; reproducible setup; architecture diagrams; decision/trade-off docs. Avoid speculative abstractions.
- Per-phase developer-facing summary required: what implemented, why, component interactions, failure scenarios handled, key trade-offs, verification evidence, interview-relevant concepts.
- Logs sanitized (no PII, no secrets, no raw evaluator bodies, no raw TMS errors); decision metadata sanitized; rate-limit/fallback reasons captured by category.

---

## 10. Configurable Defaults and Assumptions

### 10.1 Operational Defaults (centralized, validated config; no scattered magic numbers)
| Setting | Value | Classification |
|---|---|---|
| Business timezone / storage | `Asia/Kolkata` date logic; timestamps stored UTC | Approved assumption/client rule |
| Reattempt window | Today through +3 calendar days inclusive IST; Sundays excluded | Client rule; pilot calendar assumption (no holiday list) |
| Reattempt slots | `morning`, `afternoon`, `evening` labels only; no invented clock-hour cutoff; revalidate before write; handle IST midnight correctly | Client rule + approved assumption |
| Historical attempts | Sunday records valid input; Sunday rule applies only to new scheduling | Approved clarification |
| Contact SLA | First observable customer chat initiation within 30 min of `attempted_at`; 30-min deadline drives queue order | Approved pilot definition |
| Reminder / handoff | One reminder after 10 min silence; handoff after another 10 min (20 min total); max one automated no-response reminder per NDR recovery conversation; overdue stub suppression | Approved pilot defaults (configurable) |
| TMS call timeout | 8 seconds per call (configurable) | Approved pilot default |
| TMS attempts/backoff | Max 5 total attempts for eligible ops; exponential backoff 1s ×2 with jitter capped at 30s; honor `Retry-After`; deadline-aware; transient-only | Approved pilot defaults |
| Evaluator turn budget | 25 seconds provisional configurable upper bound; optimize normal latency much lower; never start retry with insufficient remaining time; no false success | Approved provisional assumption subject to evaluator constraints |
| TMS rate limit | Hard 30 req/min/key; internal target 28/min; background bulk cap 14/min while interactive reserved; shared limiter across all callers/retries/pincode checks | Official hard limit + approved internal pacing |
| Ops session | 8-hour absolute expiry; 5 failed logins per 15 min account/IP-aware; regenerate on login; invalidate on logout | Approved pilot defaults |
| Allocation expiry | Configurable demo shipment claim expiry; safe release only if untouched/no pending op | Approved (value configurable) |
| Demo replenishment | Configurable low-water thresholds; bounded creation only via verified sandbox endpoint | Approved (values configurable) |

### 10.2 Approved Assumptions (not yet externally verified)
1. Evaluator undocumented error/retry semantics follow D-010 as documented assumptions pending contract discovery; sandbox docs do not define evaluator behavior.
2. Replay reference clock: each official conversation is replayed against an isolated synthetic shipment fixture with a deterministic frozen reference time; gold `day_offset` (observed only 1 and 2) is relative to that time. No raw conversation timestamp exists; harness must not hardcode utterances/identifiers.
3. Detailed TMS schemas, error bodies, idempotency dedupe/read-back behavior, PIN response schema, incremental polling support and sandbox NDR creation behavior are unverified and must be discovered before coding the client.
4. All sandbox/pilot data is treated as sensitive/synthetic sample data; no real customer PII is entered via public demo; address/PIN/phone always stay local; demo/results use sanitized aggregates.
5. The 4-week business targets are strategic goals, not measured pilot outcomes; analytics use explicit proxy/hypothetical labels.
6. Brand-specific tone/allowed-action configuration is lightweight and validated via config/MongoDB; safety policies always take precedence; no enterprise brand admin UI.
7. Model selection and free-tier availability are unverified; model is env-configurable; deterministic fallback works without an API key.
8. The optional Cloudflare Workers Cron Trigger is unverified for free-tier limits/acceptable-use; it must not be a correctness dependency.
9. Render free-tier sleep/cold-start duration and request/timeout behavior are unverified; must be measured after idle and documented.
10. Slots are label-only; no holiday calendar beyond Sundays; no additional clock-hour restriction unless the verified TMS contract requires it.
11. Browser UI uses modern evergreen browsers with native UTF-8 support for Devanagari/Tamil; mobile-first chat, desktop-optimized console.
12. No production data exists; all public/demo/eval data is synthetic/sanitized.

---

## 11. Outstanding Technical Verification Requirements (Research Agenda)

**None of the following are claimed validated.** They must be verified with real evidence during research/deployment phases, and findings recorded in docs (sanitized).

1. **Sandbox contract discovery (controlled live calls):** tenant creation/auth, exact list/shipment/action/serviceability/opt-out response schemas, pagination field names and complete 40-page traversal, idempotency dedupe/read-back behavior, error bodies for 4xx/429/5xx/timeouts, `Retry-After` format, write validation rules (date/slot/pincode/address), webhook behavior (not relied on), incremental polling/checkpoint support, behavior/response of `POST /v1/sandbox/ndr`; record sanitized examples; fixed host; never guess.
2. **Evaluator contract assumptions:** verify undocumented error/status behavior, repeated initialization, duplicate message handling, non-2xx retry behavior with official competition docs and controlled tests; document unavoidable assumptions.
3. **Gemini free-tier verification:** model identifier availability, structured/JSON output behavior, timeout/429 behavior, rate/quota limits and pricing assumptions; keep env-configurable and unhardcoded until verified; compact prompts; deterministic fallback tested.
4. **Render free-tier behavior:** cold-start latency after inactivity, sleep/wake recovery, port/host binding, health check path, build/start command, proxy-aware secure cookies, memory/time limits and request timeouts.
5. **MongoDB Atlas free-tier:** connectivity from Render, IP/network access, connection resilience/timeouts, backup/data limits; never point tests at production data.
6. **Cloudflare Workers Cron Trigger (optional):** current free-tier limits/acceptable-use compliance, 5-minute-ish schedule behavior, secret header invocation, overlap/duplicate safety; decide add/defer based on evidence.
7. **Auth/session dependencies:** verify `express-session` + `connect-mongo` behavior with MongoDB sessions, cookie settings behind Render proxy, CSRF/rate-limiting approach with minimal dependencies.
8. **Pilot fixture pipeline:** validate the 300-conversation replay mapping to isolated fixtures/frozen clock; confirm gold labels never reach runtime; validate sanitized public fixtures run without private pilot data; check any explicit date references in customer turns are handled without leaking or hardcoding.
9. **Evaluation/cost measurement:** verify replay harness metrics, latency/fallback/usage accounting, precomputed report rendering, and price assumptions; mark actual charges vs estimates clearly.
10. **Deployment/security verification:** fresh deploy, incognito smoke on landing/chat/console/eval routes, cold-start measurement, duplicate scheduler/lease expiry, STOP/takeover cancellation, rate-limit exhaustion, lost-response reconciliation without duplicate writes, leakage scans, mobile responsiveness.

---

## 12. Proposed Five-Phase Delivery Structure and Traceability

Each phase ends with independent `/verify` evidence and explicit user approval. Verification is distributed continuously.

### Phase 1 — Discovery Evidence, Foundation and Deployed Skeleton
- **Scope:** `docs/discovery.md` (≤2 pages); sanitized TMS contract discovery notes; validated centralized config; Express + React/Vite + Tailwind + Mongoose modular monolith skeleton; health endpoint; landing shell; MongoDB connection; early Render deployment; testing framework; sanitized fixture conventions; config validation; deployment smoke tests; `docs/AI_USAGE_LOG.md` started.
- **Measurable acceptance:** health endpoint 200 on live URL; `/` loads incognito; config/schema validation tests pass; discovery doc ≤2 pages with all required sections; contract notes include real sanitized responses on fixed host; cold-start latency measured/documented; test runner reproducible.
- **Official mapping:** M1, Engineering setup/deploy, TMS research foundation.

### Phase 2 — Tenant-Scoped TMS Integration, Rate Limiting, Durable Jobs and Verified Write-Back
- **Scope:** tenant/credential model (permanent ID, HMAC fingerprint, encrypted keys, rotation seam); tenant-scoped repositories; shared per-key limiter with priority; MongoDB job runner (fields, indexes, atomic claims, leases, dedupe, bounded retry, boot/wake recovery, protected internal scheduler endpoint); 40-page/2,000-event sync with dedupe; TMS adapter for all actions + PIN serviceability + read-back; persisted action/idempotency key before dispatch; reconciliation; timeline data; integration/rate-limit/idempotency/duplicate/retry/failure tests.
- **Measurable acceptance:** 40 pages/2,000 unique events imported and duplicates suppressed; limiter never exceeds 30/min and prioritizes interactive; 429/500/timeout recovery; concurrent claim/lease expiry/restart tests; no duplicate external effect after lost response/retry/restart; action statuses/read-back recorded; credentials absent from responses/logs.
- **Official mapping:** M2, M4 engine, M6 tenant/credential isolation, Engineering test foundation.

### Phase 3 — Multilingual Conversation Engine, Gemini Integration, Business Policies, Evaluation API Contracts and Initial Replay Evaluation
- **Scope:** state machine for five reasons; deterministic Layer 1; replaceable Gemini adapter with strict JSON schemas + Layers 3–4 validation/fallback; reviewable templates for English/Hinglish/Devanagari Hindi/Tamil with switching/variants; local address/PIN flow with serviceability rejection/re-ask, city reuse; date/slot validation, confirmation, correction, IST midnight handling; prohibited-promise guard; STOP immediate acknowledgement/durable suppression/opt-out retry; reminder/handoff jobs and cancellation; evaluator routes exact contract, turn-scoped responses, init reuse/new NDR, stateful duplicate handling, truthful errors, synchronous required TMS writes within deadline budget; sanitized decision metadata; brand configuration structure + policy tests; replay harness + initial evaluation against the official 300 conversations.
- **Measurable acceptance:** contract tests pass for exact request/response schemas, turn-scoped arrays, multi-message, repeated init, repeated legitimate messages, duplicate confirmation, concurrent messages, invalid inputs, opt-out suppression, lost TMS responses, deadline exhaustion, tenant isolation, leakage prevention; no duplicate action; all five reasons across four languages with native scripts; 200 vs non-success behaviors; evaluator independent of UI sessions; initial replay report with metrics by language/action and zero safety violations in automated checks; brand policy differences tested.
- **Official mapping:** M3, M4 conversational write-back, M6 policy/safety, Engineering contract tests, G1 initial, G2, B2/B3.

### Phase 4 — Operations Console, Public Customer Chat, Authentication, Demo Shipment Pool and Analytics
- **Scope:** UI design spec before implementation; landing `/`; public `/chat` demo tenant UX (5-scenario selector, arbitrary free-text, native scripts, quick replies, timestamps/processing states, honest statuses); anonymous ownership; demo pool with atomic allocation/lifecycle/expiry/start-over/bounded replenishment/live sandbox writes; auth with `express-session` + `connect-mongo`, CSRF, login throttling, profiles (`DEMO_OPERATOR`/`PRIVATE_OPERATOR`); filterable deadline-ordered queue with overdue; conversation/timeline/verified badges; takeover suspending automation + operator messaging; live two-tab sync via short polling/SSE; metrics/analytics per 9.10; job/scheduler observability; UI/auth/isolation/chat/takeover tests; optional AI Evaluation Lab report view.
- **Measurable acceptance:** incognito chat works; demo/evaluator tenant isolation and cross-session isolation proven; concurrent allocation never double-claims; start-over claims fresh shipment; takeover stops automation and shows live in both tabs; session expiry/logout/CSRF/login-throttle tests; credential/PII leakage checks pass; mobile responsiveness and honest states verified; metrics include denominators/windows/proxy labels; demo sync idempotent.
- **Official mapping:** M5, M6 auth/tenant isolation/demo safety, Engineering UI tests, business analytics.

### Phase 5 — Final Evaluation, Reliability Hardening, Documentation, Deployment Verification and Submission
- **Scope:** deterministic-only and hybrid replay of all 300 official conversations with isolated fixtures/frozen clock; full metrics (outcome/field/language/intent accuracy, safety, fallback, invalid model responses, latency, estimated cost/INR per rescue); sanitized public fixtures + unseen paraphrases/adversarial cases; controlled live sandbox smoke/integration tests; deployment hardening (cold-start after idle, optional Cloudflare scheduler after compatibility check, duplicate scheduler, expired leases, rate-limit/lost-response tests, incognito smoke on landing/chat/console/evaluator); README, `.env.example`, root `ARCHITECTURE.md` (diagram/data model/trade-offs), final `docs/discovery.md`, `docs/AI_USAGE_LOG.md`, auth limitations, 3-line summary <600 chars; license/third-party review; brand tone/allowed-action refinements if time; core freeze by noon 27 Dec; submission by 6 PM target.
- **Measurable acceptance:** all 300 official conversations replayed with report; zero safety/tenant/credential leaks in automated checks; live smoke evidence; docs complete and no private pilot data tracked; deployment accessible; cold-start/verification evidence captured; final independent verification passes; submission checklist complete.
- **Official mapping:** all M1–M6 verification evidence, Engineering, G1, G2, B2/B3; B1 only if explicitly attempted after mandatory completion.

### Requirement Traceability Matrix
| Official Area | Primary Phase(s) | Key Evidence |
|---|---|---|
| M1 Discovery and scoping (10) | 1, 5 | `docs/discovery.md` ≤2 pages; final doc review |
| M2 TMS integration (15) | 2, 5 | 40 pages/2,000 events/dedupe; 30 rpm limiter; 429/500/timeout tests; contract notes |
| M3 Conversation agent (20) | 3, 5 | State machine, four languages/native scripts, fields, confirmations, corrections, exits; replay report by language/action |
| M4 Write-back (15) | 2, 3, 4, 5 | Stable keys, atomic claims, lost-response/duplicate/restart tests, read-back, timeline UI |
| M5 Operations console (15) | 4, 5 | Queue/conversation/takeover/metrics/pending failures; screenshots/e2e/incognito smoke |
| M6 Safety (10) | 2, 3, 4, 5 | Redaction, no-promise, STOP, tenant isolation, auth/leakage tests |
| Engineering (15) | 1, 2, 3, 4, 5 | Setup, deploy, contract/integration/UI tests, incognito smoke, docs, AI usage log |
| G1 Evaluation harness | 1, 3, 5 | 300-conversation replay; outcome accuracy + INR cost per rescue; public sanitized fixtures/scripts |
| G2 Brand configuration | 3, 4 | Validated tone/languages/allowed actions/fallback model + policy tests; UI respect |
| B2 PIN serviceability | 2, 3 | Live TMS serviceability check, rejection/re-ask, address write gating |
| B3 Native Hindi/Tamil | 3, 5 | Devanagari/Tamil templates, script handling, replay verification |
| B1 Voice calls (conditional) | After mandatory phases only | Only if remaining time, safe demo, free-tier feasibility, mandatory completion; otherwise not attempted |

### Stretch/Good-to-Have and Bonus Coverage
- **G1:** Evaluation harness mandatory internally and planned across Phases 1, 3, 5.
- **G2:** Lightweight brand config is a planned deliverable (Phase 3, respected in Phase 4 UI); no enterprise admin.
- **B2 / B3:** Prioritized; B2 is integral to ADDRESS_ISSUE validation, B3 native Hindi/Tamil is required by D-002/D-011.
- **B1:** Conditional only; do not start until mandatory phases pass verification and time/provider budget allow; keep out of core acceptance.
- **Secondary:** brand tone/variation refinements, additional unseen paraphrases/adversarial suite, AI Evaluation Lab report view (after core console), optional Cloudflare scheduler.
- **Future seams only (not implemented):** individual operator accounts/RBAC, signed time-limited chat links, real messaging channels, offline simulation TMS adapter.
- Do not invent individual bonus point values.

---

## 13. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| TMS flaky, rate-limited or ambiguous write outcomes | Shared limiter with priority; stable keys pre-dispatch; deadline-aware retries; reconciliation/read-back; honest uncertain/failed states; tests for lost responses/restarts |
| Render free-tier sleep/cold start delays reminders/jobs | Durable MongoDB jobs; catch-up sweep on boot/wake; expired lease recovery; optional Cloudflare trigger; document sleep behavior; overdue visibility |
| AI quota/outage/PII leakage/injection | Deterministic Layer 1; local handling of sensitive fields; redaction-before-inference; schema validation; fallback templates/escalation; configurable model; zero raw PII to AI |
| Public demo abuse or sandbox pool exhaustion | Rate limits/abuse controls; atomic pool claims; expiry/safe reclamation; bounded replenishment; per-session ownership; clear exhaustion UX; evaluator quotas isolated |
| Tenant/cross-session data leak | Permanent tenantId; separate authn/authz/tenant middleware; tenant-scoped repositories; session ownership checks; isolation/leakage tests |
| Evaluator contract mismatch on undocumented errors | D-010 assumptions documented; contract tests; verify official docs/controlled tests; sanitized errors; never false success |
| Gold label leakage/hardcoded dataset behavior | Gold kept separate from runtime; synthetic isolated fixtures; public sanitized fixtures; review/tests ensure no dataset identifiers/utterances hardcoded |
| False business impact claims | Proxy vs confirmed delivery vs hypothetical labels; denominators/windows; proxy rescue when delivery data missing; cost assumptions separate |
| Timeline pressure/solo build | Early deployment; five small sequential phases; core freeze noon 27 Dec; B1 conditional; phase gates; prioritize mandatory over polish |
| Secrets/PII in Git/logs | `.gitignore` pilot/env/keys; env-only secrets; sanitized logs; redaction; staging review; no request-body logging/secret echo |

---

## 14. Open Research-Dependent Details and Change Control

- Research-dependent details (not yet validated): TMS contract specifics, evaluator undocumented behavior, Gemini model/limits, Render cold-start behavior, Cloudflare free-tier cron, Atlas connectivity, `express-session`/`connect-mongo` behavior, pilot replay mapping, cost/pricing assumptions. See Section 11.
- No research-dependent detail may weaken mandatory safety, privacy, tenant isolation, evaluator contract or truthfulness requirements.
- Any significant decision is logged in `.gsd/DECISIONS.md` with context, decision, rationale, consequences and alternatives. Any change to this SPEC requires explicit user approval before planning/implementation continues.
- Next workflow gate after SPEC finalization: **Research Decision** (optional research) → Requirements → Roadmap → state/files initialization → initial commit. This SPEC does not authorize application implementation.

---

*Last updated: 2026-12-24*
