# Architecture — ReRoute AI

ReRoute AI is a deterministic-first, multilingual failed-delivery recovery platform for Indian last-mile logistics. At `69264ec`, the production process waits for storage and demo registration before listening. A 90-second startup watchdog reports the last initialization stage. Inventory sync runs in the background. `DEMO_POOL_SIZE` bounds concurrent session owners (default five), independently of shipment count. Closing a browser does not immediately release its assignment; the default lease lasts one hour. See [live evidence](docs/evidence/phase5-owner.md).

## System context and components

```text
 Customer browser                 Operator browser                Judge / evaluator
 /  /chat /ops (React SPA)        /ops sign-in                   exact /api/eval routes
          │                                │                              │
          └──────────── HTTPS / JSON ──────┴──────────────────────────────┘
                                         │
                        Single Render free Node.js/Express service
                 ┌───────────────────────┴────────────────────────┐
                 │                                                │
       Static Vite production bundle                 Express route composition
                                                      /api/chat  /api/ops  /api/eval
                                                      /health    /ready
                                                                │
                                              Shared deterministic orchestrator
                                              ├─ policy, confirmation and STOP gates
                                              ├─ replaceable Gemini NLU (sanitized text only)
                                              ├─ single fixed-host TMS adapter + budgets
                                              └─ durable runtime jobs and reconciliation
                                                                │
                     ┌──────────────────────────────────────────┴───────────────┐
              MongoDB Atlas M0                                          Authorized TMS host
       conversations, actions, jobs, leases,                      shipments, serviceability,
       demo pool, credentials, audit facts                       cancellable recovery actions
```

The optional Cloudflare scheduler is not deployed. It is never a correctness dependency, and the app does not rely on artificial keep-alive traffic. The single free Render service serves the SPA and APIs; cold-start behavior is handled honestly rather than as a proven uptime guarantee. See [Phase 4 platform notes](docs/phase4-platform.md) and the [runbook](docs/runbook.md).

## Route and module boundaries

`backend/src/app.js` composes middleware and routes without server lifecycle concerns; `server.js` owns startup and graceful shutdown, while `runtime.js` wires configuration, Mongo indexes and background workers. Logging is allowlisted JSON and error responses use sanitized `{error:{code,message}}` envelopes.

| Boundary | Responsibility |
|---|---|
| `backend/src/routes/health.js` | Liveness `/health` and database readiness `/ready` without leaking connection details. |
| `backend/src/routes/chat.js` | Anonymous demo-tenant customer session, start and messages with strict schemas, CSRF/origin checks, ownership and rate limits. |
| `backend/src/routes/ops.js` | Cookie-authenticated operator session, queue/conversation/timeline reads, takeover/reply, metrics and evaluation report view. |
| `backend/src/routes/eval.js` | Exact evaluator contract routes when explicitly enabled; independent of browser sessions and demo tenant. |
| `backend/src/conversation/`, `policies/`, `actions/` | Language/context handling, safety/STOP/confirmation policies, and idempotent dispatch/read-back reconciliation. |
| `backend/src/db/`, `jobs/`, `tms/` | Tenant-scoped repositories, durable job claims/leases, shared TMS limiter and retry/read-back adapter. |
| `backend/src/ai/` | Strict privacy filtering, optional Gemini NLU adapter, sanitized usage accounting and deterministic fallback. |
| `frontend/src/` | Responsive React/Vite SPA for landing, `/chat`, `/ops` operations, metrics and the Evaluation Lab. |

## Data model and tenant scoping

MongoDB collections are accessed through tenant-scoped repositories (`backend/src/db/`). Tenant identity is derived from the server route context or the configured evaluator credential, never trusted from an arbitrary request field.

- `tenants` and `tms_credentials` hold registered tenant metadata and encrypted TMS credentials; browser operator roles are constrained to the demo tenant or an explicitly configured private ACL.
- `conversations` and `conversationMessages` hold conversation state and sanitized message history. Public demo ownership is bound to an anonymous owner hash and session.
- `ndrEvents`, `ndrSync`, `jobs`, `workerHealth` and `action_timeline` support TMS polling checkpoints, durable sync/retry work, worker heartbeats and append-only action evidence.
- `actions`, `action_heads` and `tmsBudgets` implement action idempotency, confirmation linkage, rolling per-key TMS budgets and reconciliation facts.
- `demoPool`, `demoLocks`, `demoReservations` implement finite synthetic inventory allocation and one active assignment per owner; `browserLimits`, `loginAttempts` and `ownerSmoke` record hash-based limits, throttle failures and the owner-smoke guard.
- `modelUsage` records sanitized token/latency metadata, never raw prompt text or customer identifiers.

## Deterministic-first conversation engine and AI privacy boundary

The orchestrator, policy objects and TMS reconciliation own every state transition and external effect. The model may only propose structured natural-language understanding for sanitized text when explicitly configured; invalid output, missing credentials or provider failure falls back to deterministic handling. Confirmation, serviceability checks, STOP rules and write eligibility cannot be delegated to the model.

**Strict privacy policy:** all 300 official pilot conversations are evaluated deterministically with **zero official turns sent to Gemini**. Hybrid deterministic-plus-Gemini comparison is permitted only on independently authored, sanitized public fixtures. Raw pilot data, customer PII, credentials and private `.env` content never enter prompts, logs, fixtures, docs or Git. See the [evaluator contract](docs/evaluator-contract.md) for the external API.

## Safety, STOP, opt-out and prohibited promises

Safety policies are server-side and evaluated before a proposed reply or write. Prohibited commitments (discounts, refunds, guaranteed delivery, free items) are rejected. Ambiguous refusals receive bounded clarification; firm refusals and abuse close politely. STOP/opt-out immediately suppresses outbound contact, cancels pending automation and drives opt-out synchronization; already-dispatched actions are reconciled honestly rather than reported as undone. Timeout reminders and human handoff are bounded and tenant-scoped. Uncertain outcomes stay pending/uncertain and never become false success.

## Idempotency, read-back verification and durable jobs

Every external action receives a stable key derived from the immutable tenant-scoped target and action context. MongoDB atomic claims reserve dispatch so duplicate confirmation, lost responses, overlapping workers or restart cannot create a second external effect. Workers use time-bounded leases with generation fencing and heartbeat records; stale workers cannot commit. TMS calls use a shared per-key rolling limiter, bounded retries/backoff, write read-back verification and reconciliation for ambiguous responses. Deadline-ordered queue and metrics are projections of persisted facts, not fabricated estimates. Details are in [Phase 4 platform notes](docs/phase4-platform.md).

## Authentication, isolation and operational security

The public demo uses an anonymous ownership cookie; operator access uses a separate server-managed session cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production) with CSRF tokens, exact-origin/JSON checks, absolute expiry, login regeneration and throttle windows. Tenant IDs supplied by callers are rejected; role and tenant scope are resolved server-side. Evaluator access is gated behind `EVAL_ROUTES_ENABLED` and its contract key, isolated from operator sessions and the demo tenant. Helmet headers, JSON body bounds, hash-only limit identities and sanitized errors apply across boundaries. Private secrets live only in environment configuration; `.env.example` contains placeholders.

## Evaluation pipeline and provenance

`backend/eval/` contains the deterministic replay runner, public fixture loader, scorer, cost estimator, report builder and aggregate-only CLI. Reports identify mode, provenance and limitations rather than implying a live-provider benchmark. The public summary uses independently authored sanitized fixtures; official aggregate replay is separate and deterministic-only. Metrics carry denominators, missing-data reasons and `null` where coverage/pricing is insufficient. Token and INR cost estimates are labeled as estimates with dated assumptions; actual charges and confirmed delivery remain unverified without external evidence.

## Trade-offs and limitations

- Deterministic guardrails prioritize auditable safety and privacy over open-ended conversational flexibility.
- MongoDB-backed jobs and leases avoid extra paid infrastructure but require an available Atlas replica set for transactions and atomic guarantees.
- The free Render service can sleep and cold-start; availability and wake latency are measured only from real owner-run checks.
- Demo inventory is finite and replenishment is off by default and not environment-configurable.
- The optional voice/B1 track is not implemented; it remains conditional on mandatory completion, feasibility and explicit owner approval.
- Offline replica-set/browser evidence is not a live sandbox verification. The owner-only deployed and TMS smoke status is tracked in `docs/evidence/phase5-owner.md` and the [Phase 4 evidence index](docs/evidence/phase4-index.md).
