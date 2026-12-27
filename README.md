# ReRoute AI

**Deployment update (`f53611c`):** Same-area address correction verified live after explicit confirmation. Authenticated demo health reported 971 candidates, 9/20 slots occupied. The operator metrics/queue check returned 500. Full sandbox queue correction tested locally; redeployment and live takeover verification pending.

**27 Dec 2026 · Live at `69264ec`.** [Customer chat](https://reroute-ai-2jxn.onrender.com/chat) — choose a synthetic scenario, use sample addresses only. [Operations](https://reroute-ai-2jxn.onrender.com/ops) — demo login provided privately to judges. Five reasons opened and four language settings worked. One evaluator booking was independently verified. Browser takeover and full browser outcomes remain unverified. At capacity, reuse the same browser session or wait for an assignment to expire. [Live evidence](docs/evidence/phase5-owner.md) · [Results](docs/evidence/phase5-evaluation.md).

**AI-assisted failed-delivery recovery for Indian last-mile logistics**

> **Status (2026-12-26):** Phases 1–3 are implemented and independently verified where recorded in `.gsd/`. Phase 4 (customer chat, operations console, auth/isolation, demo pool, metrics and evaluation view) passes the consolidated offline build/backend/browser gates, but verification is recorded as inline-degraded **PARTIAL** (11/12 roadmap criteria; the independent `gsd-verifier` subagent was unavailable) and the mandatory owner-only live sandbox smoke is pending and carried to Phase 5. Do not treat Phase 4 as a full PASS or as live-verified until that gate is recorded. See [Phase 4 evidence index](docs/evidence/phase4-index.md) and [owner gate](docs/evidence/phase4-owner.md).

Official deterministic outcome/action: 55/300 (18.33%); fields 14/461 (3.04%). Independent synthetic hybrid: 15/16 outcomes (93.75%), 21/23 fields (91.3%). Different datasets and inference policies prevent a direct uplift claim. See [architecture](ARCHITECTURE.md).

ReRoute AI pairs a mobile-first multilingual customer web chat with an authenticated operations console on one shared backend. Deterministic policies, confirmations and TMS reconciliation own every business action; a replaceable Gemini adapter may assist sanitized NLU with deterministic fallback. Built as a solo entry for **India AI Open, Round 2 — Forward Deployed Engineer Build** by **Mrutunjaya Panda**.

## Business problem

When a delivery attempt fails, the operations desk must contact the customer, understand why, and coordinate a recovery action with the transport management system (TMS). The pilot covers five common NDR reasons: customer not reachable, address issue, future delivery requested, customer refused, and cash-on-delivery (COD) not ready. Manual calling is slow and does not scale across languages and time zones.

## Implemented capabilities

- **Public customer chat (`/chat`)**: incognito, anonymous ownership, synthetic five-reason selector initializing context only, arbitrary free text with strict input filtering, quick replies as supplements, English/Hinglish/Hindi/Tamil native scripts, honest loading/pending/verified/failed/uncertain states, offline draft retention and STOP handling. Scoped server-side to the isolated demo tenant.
- **Atomic demo shipment pool**: MongoDB-backed allocation, one active assignment per anonymous owner, expiry and no recycling of mutated, opted-out or uncertain shipments. Replenishment is off by default and not env-configurable. Enabling it requires an approved change to trusted runtime composition.
- **Operations console (`/ops`)**: cookie-authenticated operator workspace with deadline-ordered queue, filters, conversation inbox, shipment/action timeline including pending/failed/uncertain states, human takeover and reply, job/worker health, metrics and a protected evaluation report view. Live polling refreshes active cases, queue and metrics without stale-response overwrites; focus/online refresh restores state.
- **Authentication and isolation**: Express sessions backed by Mongo (`connect-mongo`), `HttpOnly`/`SameSite=Lax`/production-`Secure` cookies, 8-hour absolute expiry with server enforcement, regeneration on login, logout invalidation, 5 failed logins per 15 minutes per account/IP, CSRF synchronizer tokens plus exact-origin/JSON checks on unsafe requests. Server-side roles: `DEMO_OPERATOR` sees only the demo tenant; `PRIVATE_OPERATOR` is limited to env-configured authorized tenants. Query/body tenant IDs are rejected.
- **Evaluator contract**: exact `POST /api/eval/conversations` and `POST /api/eval/conversations/:id/messages` routes behind `EVAL_ROUTES_ENABLED`; independent of operator sessions/CSRF and isolated from the demo tenant. Strict inputs and explicit unresolved-write errors; no false success.
- **Shared deterministic engine and durable jobs**: chat, console, evaluator and background jobs share one orchestrator, policy set and single TMS adapter. Persisted idempotency, atomic claims, leases/generation fencing, read-back verification, retries, reminders, handoffs, reconciliation and maintenance are tenant-scoped. TMS defaults remain 28 total / 14 bulk per rolling 60 s, 25 s caller budget, 8 s call timeout, 5 attempts, 1–30 s backoff, batches of 10 and 60 s leases.
- **Metrics and evaluation provenance**: IST date-window metrics with explicit denominators/reasons (chat initiated, resolved, verified recovery, recovery proxy among contacted cases, first contact ≤30 min, human handoff, delivery evidence, median minutes to verified recovery) and honest `null` cost when token coverage or dated pricing is missing. `/api/ops/evaluation` serves a checked offline replay summary labeled `OFFLINE_ENGINE_REPLAY` with `NO_MODEL`/`LOCAL_TMS` limitations.
- **Safety**: tolerance/timing-safe password checks, hashed owner/IP identities, strict body limits, Helmet, sanitized JSON logs/errors, prohibited-promise and STOP policies, no raw PII to AI or logs, tenant-scoped credentials and audited boundaries.

Detailed setup, route/ACL, job/inventory, metric and smoke notes are in [`docs/phase4-platform.md`](docs/phase4-platform.md).

## Local setup and tests

Use Node.js **22.23.1** (pinned in `.node-version`; `engines.node` is `>=22.12 <23`) and npm from the repository root.

1. `npm ci` for a clean lockfile install.
2. `npm run build` to produce `frontend/dist` with Vite.
3. Backend offline tests: `npm test --workspace backend` (after a build, avoids rebuilding). The full suite uses a disposable local MongoDB replica set at `127.0.0.1:37127` named `rerouteTest` and synthetic transports; setup is in [`docs/test-storage.md`](docs/test-storage.md). Never point tests at production data.
4. Browser tests: `npm run test:e2e` (its `pretest:e2e` builds) or reuse the bundle with `node node_modules/@playwright/test/cli.js test`. Playwright starts the loopback-only harness on `127.0.0.1:42619`, blocks external requests and resets synthetic state per test through a test-only `/fixture/reset` route that does not exist in production `createApp`.
5. Local app: copy `.env.example` to `.env`, set a private `MONGODB_URI` plus any enabled feature variables, then `npm start` (that `.env` is gitignored). `npm run dev` runs backend and Vite concurrently; Vite proxies to `http://127.0.0.1:5000`.

### Configuration defaults

Every `.env.example` key is documented there with safe blank/disabled defaults; `backend/src/config/` validates names, ranges and cross-field constraints without echoing values. Key groups:

| Area | Variables (examples) | Default / note |
|---|---|---|
| Core | `NODE_ENV`, `PORT`, `HOST`, `MONGODB_URI`, `TRUST_PROXY_HOPS`, `LOG_LEVEL` | `development`, 5000, `0.0.0.0`, private URI, 1, `info`; Render supplies `PORT` |
| TMS | `TMS_ENABLED`, `TMS_DEMO_ENABLED`, `TMS_*`, `DEMO_TMS_API_KEY` | Disabled; fixed host; keys only from env |
| Gemini | `GEMINI_API_KEY`, `GEMINI_MODEL` | Blank key = deterministic fallback only |
| Evaluator | `EVAL_ROUTES_ENABLED`, `EVAL_TURN_BUDGET_MS` | Disabled |
| Browser/ops | `BROWSER_AUTH_ENABLED`, `BROWSER_SESSION_SECRET`, `DEMO_OPERATOR_USER`, `DEMO_OPERATOR_PASS_HASH`, `PRIVATE_OPERATOR_USER`, `PRIVATE_OPERATOR_PASS_HASH`, `PRIVATE_TENANT_ACL` | Disabled; requires runtime/TMS; secrets/hashes are private and never committed |
| Inventory/limits/cost | `DEMO_POOL_SIZE`, `CHAT_RATE_LIMIT`, `DEMO_ASSIGNMENT_TTL_MS`, `COST_MODEL`, `COST_AS_OF`, `COST_INPUT_USD_PER_MILLION`, `COST_OUTPUT_USD_PER_MILLION`, `COST_INR_PER_USD` | 5, 20/min, 1 h; pricing blank = cost N/A |
| Owner live smoke | `OWNER_SMOKE_ENABLED`, `OWNER_SMOKE_START`, `OWNER_SMOKE_END`, `OWNER_SMOKE_AWB`, `OWNER_SMOKE_DATE`, `OWNER_SMOKE_SLOT` | Off; when on requires browser auth/demo TMS, no evaluator or Gemini key, clean isolated store and ≤15 min UTC window |

The owner provisions Atlas, the Render service and sandbox credentials privately; demo judge credentials are shared out of band only for the isolated demo tenant. Never place passwords, hashes, keys, tokens or connection strings in docs, prompts, logs, screenshots or Git.

## HTTP surface and two-tab walkthrough

| Request | Behavior |
|---|---|
| `GET /health`, `GET /ready` | Process liveness `{"status":"ok"}`; DB readiness 200 `{"status":"ready"}` or sanitized 503 |
| `GET /`, `/chat`, `/ops` | Production built SPA with guarded HTML fallback; `/chat` public, `/ops` login-gated |
| `/api/chat/session`, `/start`, `/messages` | Public demo-tenant chat with CSRF token and ownership checks |
| `/api/ops/session`, `/login`, `/tenant`, `/logout`, `/queue`, `/conversations`, `/overview`, `/health`, `/metrics`, `/evaluation`, `/conversations/:key`, `.../takeover`, `.../reply` | Authenticated role/tenant-scoped operations API |
| `POST /api/eval/conversations`, `/conversations/:id/messages` | Evaluator contract when `EVAL_ROUTES_ENABLED=true` |

Two-tab walkthrough (offline harness or an owner-approved demo deployment): open `/chat` incognito in tab 1, choose one of the five reasons and converse (sample synthetic details only); open `/ops` in tab 2, sign in as the demo operator, find the case, inspect its timeline, take over, send one reply, and confirm it appears in `/chat`. Continue as the customer, confirm the final verified/pending/uncertain status and that both tabs refresh. Never enter real names, addresses, phone numbers or credentials.

## Architecture

```text
frontend (React + Vite)  ──►  Node.js + Express (one Render free service)
                                   ├─ /api/chat  (demo tenant, anonymous owner)
                                   ├─ /api/ops   (session roles, tenant ACL)
                                   └─ /api/eval  (contract key, official tenant only when enabled)
                                          │
                            deterministic orchestrator + policies
                                   ├─ replaceable Gemini NLU (sanitized text only)
                                   ├─ single TMS adapter (fixed host, budgets, idempotency, read-back)
                                   └─ durable MongoDB stores/jobs (Atlas)
```

`backend/src/app.js` builds the Express app independently of `server.js` lifecycle management and `runtime.js` composition. Logging uses allowlisted JSON fields; errors are sanitized `{error:{code,message}}` envelopes. Backend boundaries are enforced by tests, including reviewed exact exceptions in `backend/test/boundaries.test.js`.

## Render deployment

[`render.yaml`](render.yaml) defines one free Node web service in Singapore with build `npm ci --include=dev && npm run build`, start `npm start`, health check `/health`, `NODE_VERSION=22.23.1`, `NODE_ENV=production`, `HOST=0.0.0.0` and `TRUST_PROXY_HOPS=1`; `MONGODB_URI` is a `sync: false` secret. A manual dashboard fallback is described in [`docs/runbook.md`](docs/runbook.md). Free-tier trade-offs: cold starts/sleep, single instance, MongoDB Atlas M0 limits and Render's shared outbound network constraints; the existing live smoke evidence is from the Phase 1 foundation only and observed a cold-start failure/recovery gap. Phase 4 live behavior, HTTPS proxy cookies and the owner sandbox write remain pending.

## Documentation, evidence and AI disclosure

- [Architecture](ARCHITECTURE.md) · [MIT license](LICENSE) · [third-party notices](THIRD_PARTY_NOTICES.md) · [submission summary](docs/submission-summary.md) · [walkthrough script](docs/walkthrough.md)
- [Phase 4 platform and operations notes](docs/phase4-platform.md) · [Phase 4 evidence index](docs/evidence/phase4-index.md) · [regression/build](docs/evidence/phase4-regression.md) · [browser](docs/evidence/phase4-browser.md) · [Phase 4 owner gate — PENDING](docs/evidence/phase4-owner.md) · [Phase 5 owner window — PENDING](docs/evidence/phase5-owner.md)
- [Operational runbook](docs/runbook.md) · [test storage](docs/test-storage.md) · [TMS smoke procedure](docs/tms-smoke.md) · [Gemini smoke](docs/gemini-smoke.md) · [evaluator contract](docs/evaluator-contract.md)
- [AI usage log](docs/AI_USAGE_LOG.md) · [discovery](docs/discovery.md) · [TMS contract notes](docs/tms-contract-notes.md) · [Phase 1 evidence](docs/evidence/phase1-deployment.md) · [Phase 2 evidence](docs/phase2-evidence.md) · [Phase 3 bonus evidence](docs/phase3-bonus-evidence.md)
- [`.gsd/SPEC.md`](.gsd/SPEC.md), [`.gsd/REQUIREMENTS.md`](.gsd/REQUIREMENTS.md), [`.gsd/ROADMAP.md`](.gsd/ROADMAP.md), [`.gsd/DECISIONS.md`](.gsd/DECISIONS.md)

AI tools including OpenCode assisted planning, implementation, testing and documentation. The human owner remains responsible for review, approval and any live credentials/sandbox actions. AI-generated claims are not proof of behavior. No private conversation transcripts, credentials, raw pilot data or customer PII belong in this repository or the AI log. Raw pilot data remains local and gitignored; free-tier AI use is restricted to sanitized text with deterministic fallback.

## Roadmap and current limitation

Five approved phases: (1) discovery, foundation and early deployment; (2) reliable TMS integration and durable processing; (3) conversation engine and evaluator APIs; (4) customer experience and operations platform; (5) reliability hardening, official evaluation replay, deployment verification and submission. Phase 1–3 records live in `.gsd/phases/`; Phase 4 offline work is complete and verification is recorded in `.gsd/phases/4/VERIFICATION.md` as inline-degraded PARTIAL, with the independent verifier unavailable and the owner live sandbox gate explicitly carried forward to Phase 5.
