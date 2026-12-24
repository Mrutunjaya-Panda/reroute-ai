# ReRoute AI

**AI-assisted failed-delivery recovery for Indian last-mile logistics**

> **Phase 1 foundation deployed on Render.** The landing page and service probes were observed live on 2026-12-24. Independent Phase 1 verification is pending. Delivery workflows are planned.

ReRoute AI is a planned multilingual customer-conversation and operations platform for rescuing failed deliveries after a first delivery attempt. It is being built as a solo entry for **India AI Open, Round 2 — Forward Deployed Engineer Build**.

**Author:** Mrutunjaya Panda

---

## Business Problem

When a delivery attempt fails, a logistics operations desk has to contact the customer, understand why delivery failed, and coordinate a recovery action with the transport management system (TMS). Manual calling is difficult to scale, especially when customers speak different languages and need fast, clear help.

The pilot problem covers five common failed-delivery reasons:

- Customer not reachable
- Address issue
- Future delivery requested
- Customer refused delivery
- Cash-on-delivery (COD) not ready

The product aims to help operations teams contact customers quickly, resolve issues in the customer's preferred language, and keep a reliable record of what the TMS actually accepted.

## Proposed Solution

ReRoute AI will pair a WhatsApp-style customer web chat with an operations console on one shared backend. A deterministic-first conversation engine will enforce business rules, confirmations and safety policies, while a replaceable AI adapter may assist with sanitized natural-language understanding. Every TMS action will be planned around idempotency, read-back reconciliation and honest status reporting so the operations team can distinguish verified actions from pending or uncertain ones.

## Planned Core Capabilities

- Multilingual recovery conversations in **English, Hinglish, Hindi (Devanagari) and Tamil (native script)**, including language switching and missing-language adaptation.
- Reason-specific workflows for all five failed-delivery reasons, with structured field capture, explicit confirmation, corrections and safe exits.
- Deterministic business policies for delivery rescheduling, address/PIN validation, prepaid conversion, refusal/RTO handling, opt-out (`STOP`), reminders and human handoff.
- Privacy-preserving AI assistance: strict schema validation, local handling of sensitive address/PIN/phone details, sanitized text only for inference and deterministic fallback on quota or provider failure.
- TMS integration with shared per-key rate limiting, paginated synchronization, durable MongoDB-backed jobs, stable idempotency keys, atomic dispatch and read-back reconciliation.
- Operations console with a deadline-ordered queue, conversation inbox, human takeover, live synchronization, shipment/action timeline, verified-status indicators and pending-failure visibility.
- Public, incognito demo chat scoped to an isolated demo tenant, plus exact evaluator API endpoints for automated evaluation.
- Analytics and an evaluation harness for replaying the official 300-conversation dataset and measuring deterministic-only versus hybrid AI behavior.
- Safety and tenant isolation: durable opt-out suppression, prohibited-promise guards, credential/PII leak prevention and strict tenant boundaries.

All capabilities above are **planned**. None should be treated as implemented or verified until implementation evidence exists.

## Current Phase 1 Foundation

The npm workspaces contain an Express backend with validated configuration, sanitized logging and errors, a Mongoose connection lifecycle, health and readiness checks, and a React/Tailwind landing page served by Express in production. The repository includes offline tests, discovery and TMS notes, a hygiene audit and a Render Blueprint.

**Limitations:** Customer chat, operations console, TMS client, Gemini integration, evaluator APIs, durable jobs and authentication are not implemented. Validated configuration sets Express `trust proxy` for proxy awareness. There are no sessions, cookies or CSRF controls yet; secure-cookie verification belongs to Phase 4. Error handling is a foundation; coverage of later error sources remains Phase 3 work (REQ-ENG-06).

## Local setup and commands

Use Node.js **22.23.1** (pinned in `.node-version`; `engines.node` is `>=22.12 <23`) and npm. Run commands from the repository root.

1. Run `npm ci` for a clean lockfile install or `npm install` for development.
2. Run `npm test` to build the frontend via `pretest` and run backend Vitest/Supertest checks. After a build, `npm test --workspace backend` skips the rebuild. Tests run offline without Atlas, TMS, Gemini or private pilot data.
3. To start the server, copy `.env.example` to `.env` and replace `MONGODB_URI` with your own Atlas connection string. Never commit `.env`. No Gemini, TMS, session or evaluator credentials are needed.
4. Run `npm run dev` to start the backend and Vite concurrently. Open the URL printed by Vite. Its development proxy targets `http://127.0.0.1:5000`.
5. For a local same-origin smoke test, run `npm run build` to generate `frontend/dist`, set `NODE_ENV=production` in the environment or `.env`, then run `npm start`. Check `/` and `/health` on the backend port.

| Variable | Local default / example | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Production enables static serving |
| `PORT` | `5000` | Render supplies its own port |
| `HOST` | `0.0.0.0` | Listen address |
| `MONGODB_URI` | Required; no default | Private Atlas connection string |
| `MONGODB_MAX_POOL_SIZE` | `10` | Pool ceiling |
| `MONGODB_MIN_POOL_SIZE` | `0` | Pool floor |
| `MONGODB_SERVER_SELECTION_TIMEOUT_MS` | `5000` | Server selection deadline in ms |
| `MONGODB_CONNECT_TIMEOUT_MS` | `5000` | Connection timeout in ms |
| `LOG_LEVEL` | `info` | Log verbosity |
| `TRUST_PROXY_HOPS` | `1` | Trusted proxy hop count; match the deployment topology |

## Architecture and HTTP contracts

```text
package.json  package-lock.json  .node-version  .env.example  render.yaml
backend/
  src/  app.js  server.js  config/  db/  routes/  middleware/  utils/
  test/  fixtures/
frontend/
  src/  main.jsx  App.jsx  index.css
docs/  evidence/
```

`app.js` builds the Express app independently of `server.js`, which manages startup and shutdown. Configuration validation is pure. Logging uses allowlisted JSON fields; 404 and 500 responses use a sanitized `error` envelope with `code` and `message`, not stacks or secrets. Future backend boundaries `controllers/`, `services/`, `repositories/`, `integrations/` and `policies/` will appear with their first modules, not as empty placeholders.

| Request | Response |
|---|---|
| `GET /health` | 200 `{"status":"ok"}` without database access |
| `GET /ready` | 200 `{"status":"ready"}` or 503 `{"error":{"code":"NOT_READY","message":"Service is not ready"}}` after a failed or timed-out bounded check |
| Unknown `/api/*` | 404 `{"error":{"code":"NOT_FOUND","message":"Not found"}}` |
| `GET /` and eligible client routes | Production only: built HTML via guarded SPA fallback; static assets served same-origin |

## Render deployment

The owner provisions Atlas M0 separately with a least-privilege database user and TLS. Restrict network access where possible. Free Render has no dedicated fixed outbound IP; broader access may be required and leaves residual exposure. Never put secrets in chat, docs or Git.

Connect the repository as a Blueprint using [`render.yaml`](render.yaml). It defines one free Node web service in Singapore and prompts for `MONGODB_URI` (`sync: false`). If validation fails, use this **manual dashboard fallback** instead:

1. Connect the repository and create one Web Service named `reroute-ai` at the repository root. Choose Node, Free and Singapore if available.
2. Set the Linux build command to `npm ci --include=dev && npm run build` so Vite is installed, start command to `npm start` and health check path to `/health`.
3. Configure `NODE_VERSION=22.23.1`, `NODE_ENV=production`, `HOST=0.0.0.0`, `LOG_LEVEL=info` and `TRUST_PROXY_HOPS=1`. Enter `MONGODB_URI` only as a dashboard secret. Render injects these settings and supplies `PORT`; do not override it.
4. Confirm one free instance and one service. Verify the build log shows Node 22.x (expected 22.23.1), not Node 26. Check `/health`, `/ready` and the landing page in a private window.

## Deployment Evidence

On 2026-12-24, [the live foundation](https://reroute-ai-2jxn.onrender.com) ran on one free Render service in Singapore. The successful Blueprint build used Node.js 22.23.1. The owner restored Atlas M0 connectivity by allowing Render's outbound addresses.

The initial smoke checks returned `/health` 200 `ok`, `/ready` 200 `ready` with Atlas connected, and `/api/unknown` 404 with JSON `NOT_FOUND` even when requesting HTML. The incognito landing page rendered with HTML, CSS and JS all returning 200. Only the missing favicon returned 404 in Chrome. The owner confirmed sanitized JSON request logs.

[Provisioning](docs/evidence/phase1-provisioning.md) · [Smoke and recovery evidence](docs/evidence/phase1-deployment.md) · [Incognito screenshot](docs/evidence/phase1-landing.png)

### Cold-Start Observation

**GAP — cold-start latency was not measured.** After 960.070 seconds without requests from the measuring client, `/health` returned HTML 502 in 632.176 ms and a later check also returned 502. Render showed `npm start` around 13:35:11 UTC (19:05:11 IST). During recovery, `/ready` returned 200 after 23.436 s to headers, then `/health` returned 200.

Repeated health checks appeared internal, but their source, service sleep and the cause of the failures remain unknown. Neither timing measures a successful cold start. A future measurement should confirm more than 15 minutes of service inactivity and correlate the first timed request with Render sleep and wake events.

## Planned High-Level Architecture

The diagram below shows the intended high-level design; it is not a description of deployed infrastructure.

```mermaid
flowchart LR
    Customer["Customer web chat (/chat)"] --> Frontend["React + Vite frontend"]
    Operator["Operations console (/ops)"] --> Frontend
    Evaluator["Evaluator API (/api/eval/*)"] --> API["Node.js + Express API"]
    Frontend --> API
    API --> Engine["Conversation orchestrator & deterministic policies"]
    Engine --> AI["Replaceable Gemini NLU adapter (sanitized text only)"]
    Engine --> TMSAdapter["TMS adapter (rate limit, idempotency, reconciliation)"]
    API --> Jobs["MongoDB-backed durable jobs"]
    API --> DB[("MongoDB Atlas")]
    Jobs --> DB
    Jobs --> TMSAdapter
    TMSAdapter --> TMS["Sandbox TMS (verified endpoints only)"]
```

The detailed architecture will be documented in `ARCHITECTURE.md` as implementation progresses.

## Development Roadmap

The approved roadmap has five phases, each gated by discussion, planning, execution, independent verification and human review:

1. **Discovery Evidence, Foundation and Early Deployment** — repository foundation, validated configuration, MongoDB connectivity, health endpoint, testing framework, sanitized fixtures, discovery documentation and early Render deployment.
2. **Reliable TMS Integration and Durable Processing** — tenant-scoped credentials, TMS adapter, shared rate limiting, paginated sync, durable jobs with atomic leases, idempotent actions, reconciliation and timeline.
3. **AI Conversation Engine and Evaluator APIs** — conversation state machine, five recovery workflows, multilingual templates, configurable Gemini adapter with privacy/fallback, business policies, exact evaluator routes and initial replay evaluation.
4. **Customer Experience and Operations Platform** — authentication, public demo chat, demo shipment pool, operations dashboard, human takeover, live synchronization, analytics and lightweight evaluation reports.
5. **Reliability Hardening, Evaluation and Submission** — full official-conversation replay, deterministic-vs-hybrid comparison, adversarial testing, browser/failure-recovery checks, deployment verification, final documentation and walkthrough preparation.

See [`.gsd/ROADMAP.md`](.gsd/ROADMAP.md) for measurable acceptance criteria and phase gates, and [`.gsd/REQUIREMENTS.md`](.gsd/REQUIREMENTS.md) for requirement traceability.

## Documentation and evidence

- [Discovery](docs/discovery.md) and [TMS contract notes](docs/tms-contract-notes.md) — sanitized planning evidence, not implemented behavior.
- [Phase 1 repository hygiene audit](docs/evidence/phase1-hygiene-audit.md) — local checks and limitations.

- [`.gsd/SPEC.md`](.gsd/SPEC.md) — finalized product and engineering specification.
- [`.gsd/REQUIREMENTS.md`](.gsd/REQUIREMENTS.md) — testable requirements, priorities, phases and rubric traceability.
- [`.gsd/ROADMAP.md`](.gsd/ROADMAP.md) — five-phase roadmap and quality gates.
- [`.gsd/DECISIONS.md`](.gsd/DECISIONS.md) — approved architecture decision records D-001–D-011.
- [`docs/AI_USAGE_LOG.md`](docs/AI_USAGE_LOG.md) — disclosure of AI-assisted work, human reviews and future entry format.

## AI-Assisted Development Disclosure

AI tools including **OpenCode** assisted planning, implementation, testing and documentation. The author remains responsible for review and approval. AI-generated claims are not proof of implemented behavior.

See [`docs/AI_USAGE_LOG.md`](docs/AI_USAGE_LOG.md) for the work log and the structure for future phase entries. No private conversations, credentials, raw prompts containing sensitive information or customer PII are recorded in the log or repository.

## Privacy and Security Considerations

- **No real customer data in public demos or fixtures.** Test fixtures are synthetic. Raw pilot data stays local and ignored by Git.
- **Secrets stay out of Git.** Only the placeholder `.env.example` is tracked among environment files.
- **Sensitive fields stay local.** Customer addresses, PINs, landmarks, phone numbers and names are planned to be processed locally and excluded from third-party AI prompts and logs.
- **Free-tier AI privacy gate.** Because unpaid Gemini services may use content to improve products and allow human review, raw customer PII, raw pilot transcripts or confidential data must not be sent to the AI provider. Eligible sanitized text may be used for NLU only, with deterministic fallback when uncertain or unavailable.
- **Planned business controls.** The backend, not the AI model, will own state transitions, policy enforcement, confirmations, TMS writes and permissions and prohibit promises of refunds, discounts or free delivery.
- **Reliable external writes.** TMS actions are planned around pre-dispatch idempotency keys, immutable payloads, atomic claims, bounded retries, read-back reconciliation and explicit uncertain/failed states; the system must never claim success without sufficient evidence.
- **Tenant isolation.** Credentials, quotas, jobs, conversations, actions and evaluation data are designed to be tenant-scoped, with separate evaluator, demo and private access boundaries.
- **Malformed or sensitive output handling.** Logs and errors are designed to exclude stack traces, credentials, raw request bodies, raw TMS payloads and PII.

## Context

Built for **India AI Open, Round 2 — Forward Deployed Engineer Build**, with a focus on practical, reliable, privacy-conscious delivery recovery for Indian logistics operations. The project targets a zero-cost pilot deployment and remains under active development.

---

*This README will be updated as implementation, verification evidence and deployment progress.*
