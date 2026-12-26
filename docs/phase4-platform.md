# Phase 4 Platform — Customer Experience and Operations

This note describes the implemented Phase 4 platform as of 2026-12-25. Offline build, backend and browser evidence is in [the Phase 4 index](evidence/phase4-index.md). The owner-only live sandbox smoke remains pending; this page does not claim a live verification or full Phase 4 PASS.

## Safe defaults and configuration

All Phase 4 behavior is disabled by default (`BROWSER_AUTH_ENABLED` blank/false). The sanitized variable names and safe placeholders are in [`.env.example`](../.env.example); validation lives in `backend/src/config/` and rejects missing, malformed or conflicting settings without echoing values.

| Area | Variables | Validated behavior |
|---|---|---|
| Browser auth | `BROWSER_AUTH_ENABLED`, `BROWSER_SESSION_SECRET` | Enabling requires a secret of at least 32 characters that is distinct from TMS/Gemini secrets. Disabling leaves `/api/chat` and `/api/ops` unmounted. |
| Operators | `DEMO_OPERATOR_USER`, `DEMO_OPERATOR_PASS_HASH`, `PRIVATE_OPERATOR_USER`, `PRIVATE_OPERATOR_PASS_HASH`, `PRIVATE_TENANT_ACL` | Distinct usernames; scrypt hashes only; private ACL is a comma-separated list of existing authorized tenant IDs, never the demo tenant. |
| Inventory and limits | `DEMO_POOL_SIZE`, `CHAT_RATE_LIMIT`, `DEMO_ASSIGNMENT_TTL_MS` | Defaults 5 (max 50), 20 writes/min (max 60), 1 h expiry (max 24 h). |
| Cost display | `COST_MODEL`, `COST_AS_OF`, `COST_INPUT_USD_PER_MILLION`, `COST_OUTPUT_USD_PER_MILLION`, `COST_INR_PER_USD` | Optional dated pricing; incomplete or mismatched pricing shows cost as unavailable rather than zero. |
| Owner smoke | `OWNER_SMOKE_ENABLED`, `OWNER_SMOKE_START`, `OWNER_SMOKE_END`, `OWNER_SMOKE_AWB`, `OWNER_SMOKE_DATE`, `OWNER_SMOKE_SLOT` | Off by default. When on, requires browser auth, TMS demo mode, no evaluator flag, no Gemini key, UTC `Z` timestamps and a window of at most 15 minutes. |

TMS variables and defaults are unchanged from Phase 2 (`TMS_ENABLED`, `TMS_DEMO_ENABLED`, keys and budgets). `EVAL_ROUTES_ENABLED` is unchanged from Phase 3. Browser auth requires a running runtime (`TMS_ENABLED=true`); `TMS_DEMO_ENABLED=true` is required for the demo pool.

### Owner provisioning and judge access

The owner provisions MongoDB Atlas, the Render service, the authorized demo TMS tenant key and operator values privately. Judges receive demo credentials **out of band** and only for the isolated demo tenant. Never place passwords, scrypt hashes, API keys, session secrets, tenant credentials or connection strings in prompts, docs, logs, screenshots or Git.

## Routes, sessions and isolation

- `GET /health` and `GET /ready` are unchanged. Evaluator routes exist only when `EVAL_ROUTES_ENABLED=true`. Browser routes exist only when `BROWSER_AUTH_ENABLED=true` and the runtime starts.
- **Public chat** (`/api/chat`): `GET /session` returns a CSRF token and alias; `POST /start`, `POST /messages`, `GET /messages` use a Mongo-backed `reroute.chat` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production, path `/api/chat`, 24 h). Unsafe requests require exact same-origin `Origin`, JSON content type and `X-CSRF-Token`. The start/message bodies use strict schemas and query strings are rejected. Chat is bound to the demo tenant and the caller's anonymous ownership hash.
- **Operations** (`/api/ops`): `GET /session`, `POST /login`, `POST /tenant`, `POST /logout`, then `GET /queue`, `/conversations`, `/overview`, `/health`, `/metrics`, `/evaluation`, `/conversations/:key`, and `POST .../takeover` or `.../reply`. The `reroute.ops` cookie has the same flags with path `/api/ops` and an 8-hour absolute server-enforced expiry. Login is throttled to 5 failures per 15 minutes per account and IP; cookies are regenerated on login. Tenant IDs are server-derived: query/body `tenantId` returns 403. `DEMO_OPERATOR` sees only the demo tenant; `PRIVATE_OPERATOR` sees only ACL tenants and can switch among them with `/tenant`; the demo tenant is filtered out of the private ACL.
- **Evaluator** (`/api/eval`): exact contract routes `POST /conversations` and `POST /conversations/:id/messages`, with `tms_api_key` supplied per contract and no operator session, browser cookie or CSRF token. Evaluator identity is separate from operator roles and cannot use the demo tenant (`conversationStart`/`conversationMessage` enforce official-mode, non-demo access). Inputs are strict and bounded; mutation failures return `EVAL_WRITE_UNRESOLVED` rather than false success.
- **Static app**: in production Express serves `frontend/dist` with SPA fallback for HTML requests while leaving `/api`, `/health`, `/ready`, `/assets` and unknown extensions to JSON 404 handling. Helmet and sanitized request/error logging apply to every route.

## Shared engine, jobs, inventory and expiry

Chat, operations actions, evaluator conversations and background jobs all call the same deterministic orchestrator and single TMS adapter. The orchestrator owns state transitions, policy checks, confirmations, STOP suppression and dispatch; Gemini (when enabled) only assists sanitized NLU with deterministic fallback. TMS writes use durable idempotency keys, atomic action claims, read-back verification and explicit pending/uncertain/failed states.

- Durable `jobs` have 30 s leases, generation fencing, bounded retries and a worker heartbeat (`workerHealth`); stale workers are fenced from committing. The runtime drains due work every 5 s and on Mongo reconnect. Sync checkpoints, retries, reminders, handoffs and reconciliation are tenant-scoped.
- Demo inventory lives in `demoPool` (unique per tenant/AWB/NDR, one active assignment per owner). Allocation uses a transactional serial counter to avoid write skew. `start` claims a current eligible shipment for the anonymous owner; messages update lifecycle (`CLAIMED`, `COMPLETED`, `PENDING_RECONCILIATION`, `RETIRED`). Mutated, opted-out and uncertain shipments are never recycled. Assignments expire after the configured TTL and are reclaimed only through the guarded lifecycle; ownership and revision checks prevent cross-owner continuation.
- Browser rate limits (`browserLimits`) cap starts, messages and history per owner and per IP in one-minute windows and store only hashes. Public chat and evaluator limits are separate. Replenishment is capped to one outstanding reservation per tenant and at most five synthetic creations per IST day, only when a reason's available inventory drops below two and the created shipment passes allocation eligibility; it uses the verified sandbox creation endpoint. Owner smoke explicitly disables replenishment and restricts eligibility to the configured AWB.

## Metrics and evaluation provenance

`GET /api/ops/metrics` accepts an IST date window (default last 7 days, max 92 days) and derives one row per `ndrId` from attempted cases plus verified events, rejecting invalid timestamps rather than silently dropping them. Displayed measures include chat initiated, resolved, verified recovery, recovery proxy among contacted cases, first contact within 30 minutes, human handoff, delivery evidence and median minutes to verified recovery; denominators and `reason` are returned with each rate. Cost is computed only when every call has token coverage and the dated pricing matches the model; otherwise it is `null` with an explicit reason. `GET /api/ops/evaluation` serves the checked `backend/eval/public-summary.json` replay summary, labeled `OFFLINE_ENGINE_REPLAY` with `NO_MODEL` and `LOCAL_TMS` limitations; it is not a live-provider benchmark.

## Owner-only live sandbox smoke — PENDING

The offline harness proves the code paths with injected transports and a local replica set, but it cannot replace the owner-controlled live sandbox check. This checkpoint is intentionally **pending** and is carried into Phase 5 final deployment verification. Do not self-certify it or treat it as a full Phase 4 PASS.

Minimum owner procedure (run only by the owner, from the repository root, using existing authorized sandbox resources and private configuration):

1. Privately prepare a clean, empty isolated MongoDB database/namespace on the existing authorized cluster and an ignored private env file (for example `.env.phase4-owner`; `.env.*` is gitignored). Include the validated TMS/browser variables from `.env.example`: `TMS_ENABLED=true`, `TMS_DEMO_ENABLED=true`, existing demo TMS key and existing encryption/fingerprint keys, a new `BROWSER_SESSION_SECRET`, private `DEMO_OPERATOR_*`/`PRIVATE_OPERATOR_*` values and optional `PRIVATE_TENANT_ACL`, with `EVAL_ROUTES_ENABLED=` and `GEMINI_API_KEY=` blank. Set `OWNER_SMOKE_ENABLED=true`, `OWNER_SMOKE_START`/`OWNER_SMOKE_END` as UTC timestamps `YYYY-MM-DDTHH:MM:SSZ` spanning at most 15 minutes, and `OWNER_SMOKE_AWB`, `OWNER_SMOKE_DATE` (today through +3 days IST, not Sunday) and `OWNER_SMOKE_SLOT` (`morning`, `afternoon` or `evening`) for one pre-approved eligible synthetic shipment. Never reuse an existing dirty store or delete the guard ledger to repeat a run.
2. Start the bounded app with one command behind the owner-approved HTTPS proxy (`NODE_ENV=production`, `HOST`/`PORT` matching the proxy, `TRUST_PROXY_HOPS=1`): `node --env-file=.env.phase4-owner backend/src/server.js`. The configured window and one-POST guard bound the external effect; stop the process after the window.
3. In an incognito browser through HTTPS, exercise the five reasons and languages, keyboard/zoom/200% and reduced-motion basics, sign in as the demo operator and confirm cookie flags (HttpOnly, Secure, SameSite), CSRF rejection on a missing token and server-side tenant denial. Keep `/chat` open and use a second `/ops` tab to take over and reply once; confirm the customer sees the reply and polling/focus refresh works. Perform exactly one synthetic confirmed reattempt through `/chat`, compare the `/ops` timeline to an independent read-only sandbox read-back (not the app's own view), confirm the elapsed time, exactly one external effect and no late/retried sends after the window. Record only sanitized results in `docs/evidence/phase4-owner.md`.
4. Roll back by stopping the process and deleting only the private env file/dedicated smoke namespace after preserving sanitized evidence. Never weaken normal policies, quotas or STOP obligations.

## Trade-offs and interview-relevant limitations

- Deterministic policies and a replaceable AI adapter trade some conversational flexibility for auditable safety and privacy; owner smoke and live provider behavior are still required before claiming live readiness.
- MongoDB transactions and leases give durable idempotency without Redis, but a crash after reservation intentionally burns the one-shot smoke attempt rather than risking a duplicate external write.
- The demo pool minimizes free-tier resources by capping inventory/replenishment and using one shared TMS budget; these limits are deliberate and tested.
- Offline browser runs use the local loopback harness (`e2e/server.js`) with a disposable replica set and injected synthetic transports. `/fixture/reset` exists only inside that test harness, never in production `createApp`; it is unreachable without the loopback test process. Security and isolation assertions were not weakened.
- Manual visual review in the final batch covered representative current captures; automated layout/focus checks and the full browser run cover the rest. Live HTTPS proxy cookie behavior and the pending owner smoke remain unverified until the owner check above.
