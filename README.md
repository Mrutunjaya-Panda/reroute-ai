<div align="center">

<img src="docs/evidence/reroute.svg" width="100%" alt="ReRoute AI — A second chance for failed deliveries" />

[**Live application ↗**](https://reroute-ai-2jxn.onrender.com) · [**Customer chat**](https://reroute-ai-2jxn.onrender.com/chat) · [**Operations console**](https://reroute-ai-2jxn.onrender.com/ops)

![Node](https://img.shields.io/badge/Node.js-22-23744a?logo=nodedotjs&logoColor=white) ![React](https://img.shields.io/badge/React-19-123757?logo=react) ![Render](https://img.shields.io/badge/Render-web_service-503aa8?logo=render) ![Languages](https://img.shields.io/badge/languages-4-087f82) ![Regression](https://img.shields.io/badge/backend_tests-671_passed-127355)

**India AI Open · Round 2 · Forward Deployed Engineer Build**<br/>Solo submission by **Mrutunjaya Panda**

[Demo](#try-the-demo) · [Results](#evaluation) · [Architecture](#architecture) · [Requirements](#requirements-coverage) · [Setup](#local-setup-and-tests)

</div>

## What happens after a missed delivery?

A failed delivery creates a non-delivery report (NDR). Someone must reach the customer, understand what changed and update the transport management system (TMS). **ReRoute AI** lets the customer resolve the issue by chat and gives an operator the conversation, shipment history and next action when a person needs to step in.

For example, a customer can say **“Kal subah”**, change the slot to **“शाम”**, then confirm the revised date and time. The first proposal expires on correction. The customer sees a verified result only after the carrier state matches the request.

## Try the demo

**Customer ·** Open [chat](https://reroute-ai-2jxn.onrender.com/chat), select a sample case and reply in **English**, **Hinglish**, **हिन्दी** or **தமிழ்**. Use synthetic details only. Review the summary, correct one field, then confirm. The free service may take a moment to wake.

**Operator ·** Open [operations](https://reroute-ai-2jxn.onrender.com/ops) in a second tab. Demo access is shared out of band. Find the case in the queue, inspect its timeline, take over and reply. Check the automation pause in chat, then explore metrics. [Full demo script →](docs/walkthrough.md)

<p align="center">
  <img src="docs/evidence/chat-mobile.png" width="19%" alt="Mobile chat with automation paused after handoff" />
  <img src="docs/evidence/ops-inbox.png" width="78%" alt="Operator inbox with a synthetic refusal case, human reply and action timeline" />
</p>

*Actual Playwright captures from the local synthetic demo: mobile handoff and desktop operator inbox.*

### Implemented capabilities

| Delivery exception | What the agent does |
|---|---|
| Customer unreachable | Collects a date and slot across turns; schedules a confirmed reattempt. |
| Address issue | Collects house, street, landmark and PIN; checks city consistency and serviceability. |
| Future delivery | Resolves relative dates in IST; accepts today through day three, excluding Sundays. |
| Customer refused | Clarifies ambiguous intent and requires explicit confirmation before return to origin. |
| COD not ready | Offers prepaid conversion when eligible. A payment link does not prove payment. |

## Evaluation

**Official deterministic replay · 300 conversations · 499 turns · 461 scored fields**

| Revision | Outcome / action | Fields | Recovery proxies | Recorded safety violations |
|---|---:|---:|---:|---:|
| Historical v3 | 18.33% | 3.04% | 0 | 0 |
| Batch 1 | 54.67% | 60.30% | 98 | 0 |
| Batch 2 | 52.33% | 60.30% | 98 | 0 |
| **Submission** | **54.00%** | **59.87%** | **98** | **0** |

The submission resolved **107 more outcomes correctly** than v3 (162 vs 55). It finished two outcomes below Batch 1 while retaining the later safeguards for negated and conditional returns. The offline TMS verified 98 recovery actions. Actual deliveries and cost per delivered rescue remain unmeasured.

**Hybrid evidence is separate.** An earlier synthetic run with Gemini assistance scored 15/16 outcomes and 21/23 fields. Different cases and inference settings prevent a direct comparison. The final official run made zero model calls. [Release evidence](docs/evidence/phase6-rc.md) · [Hybrid methodology](docs/evidence/phase5-evaluation.md)

## Architecture

```mermaid
flowchart TD
  A[Customer chat] & B[Operator console] & C[Evaluator API] --> D[Express · tenant boundary]
  D --> E[Conversation orchestrator]
  E --> F[Local interpretation]
  F -->|Unresolved and safe| G[Privacy gate → Gemini]
  F --> H[Policy and confirmation]
  G -->|Structured proposal| H
  H --> I[Durable jobs and TMS adapter]
  I <--> J[Carrier TMS]
  E <--> K[(MongoDB · state and timeline)]
  I <--> K
  classDef ui fill:#dff6ff,stroke:#0284c7,color:#082f49
  classDef core fill:#ccfbf1,stroke:#0d9488,color:#134e4a
  classDef model fill:#ede9fe,stroke:#7c3aed,color:#3b0764
  classDef data fill:#fef3c7,stroke:#d97706,color:#78350f
  class A,B,C ui
  class D,E,F,H core
  class G model
  class I,J,K data
```

Local interpretation runs first. Gemini can assist on eligible sanitized text; private address capture stays local. If inference is unavailable, the agent asks for clarification. Deterministic policy controls allowed actions, validation and consent. Operators can pause automation; STOP suppresses further automated contact.

### Conversation lifecycle

```mermaid
stateDiagram-v2
    [*] --> Capture
    Capture --> Capture: Missing or ambiguous detail
    Capture --> Review: Valid proposal
    Review --> Capture: Correction invalidates proposal
    Review --> Dispatch: Explicit consent
    Capture --> Human: Takeover or escalation
    Review --> Human: Takeover
    Capture --> Suppressed: STOP
    Review --> Suppressed: STOP
    Dispatch --> Reconcile
```

### TMS write-back

```mermaid
sequenceDiagram
    participant A as Agent
    participant W as Action ledger
    participant T as TMS
    A->>W: Claim confirmed operation by idempotency key
    W->>T: Submit change
    W->>T: Read shipment state
    alt Expected change found
        W-->>A: Verified · record timeline
    else Incomplete or conflicting evidence
        W-->>A: Pending, uncertain or failed
        Note over W,T: Reconcile before repeating a write
    end
```

Persisted claims and leases protect retries. Tenant-scoped sessions and role checks isolate cases. Background jobs handle reminders, handoff and reconciliation. [Architecture details →](ARCHITECTURE.md)

## Requirements coverage

| ID | Implementation and evidence |
|---|---|
| M1 | [Discovery](docs/discovery.md): people, workflow, business metrics and assumptions |
| M2 | [TMS integration](docs/tms-contract-notes.md): paginated ingestion, rate limits, retries and deduplication |
| M3 | [Conversation engine](backend/src/conversation): five reasons, four language modes and structured outcomes |
| M4 | [Write-back](docs/tms-smoke.md): confirmation, action timeline and read-back |
| M5 | [Operations](docs/evidence/phase5-owner.md): queue, metrics, manual takeover and reply |
| M6 | [Safety controls](backend/src/policies): STOP, PII filtering, prohibited promises and consent |
| G1 | [Replay harness](backend/eval): accuracy, recovery proxies and cost reporting; actual delivery economics **PARTIAL** |
| G2 | [Brand profiles](backend/src/config/brand.js): tone, languages, fallback and allowed actions |
| B2 / B3 | [PIN checks and native scripts](docs/phase3-bonus-evidence.md): Hindi and Tamil. Voice calling (B1) is outside this build. |

## Local setup and tests

Use **Node.js 22.23.1** and npm. Copy `.env.example` to `.env` locally, supply a private development MongoDB URI and configure only the integrations you need. Browser access, TMS and evaluator routes require their own configuration. [Configuration guide](docs/phase4-platform.md)

```sh
npm ci
npm run build
npm start
```

The default local port is `5000`. Use `npm run dev` for Vite and Express. For tests, provision the [disposable loopback replica set](docs/test-storage.md), then run `npm test --workspace backend` or `npm run test:e2e`.

| Location | Stack and responsibility |
|---|---|
| `frontend/` | React 19, Vite 8, Tailwind CSS 4 · customer and operator views |
| `backend/src/` | Node.js, Express, Mongoose, MongoDB Atlas · policies, sessions, Gemini adapter, jobs and TMS |
| `backend/eval/` · `backend/test/` · `e2e/` | Replay, Vitest regression and Playwright browser checks |

### Evaluator API

When enabled, send JSON. Both calls support an optional `idempotency_key`. Supply credentials privately at runtime.

| POST endpoint | Input → successful response |
|---|---|
| `/api/eval/conversations` | `awb`, `tms_api_key` → `conversation_id`, `messages` |
| `/api/eval/conversations/:id/messages` | `text` → `messages` |

Messages are objects with a `text` field. An unresolved write can return `503 EVAL_WRITE_UNRESOLVED`. [Full HTTP contract](docs/evaluator-contract.md)

### Render deployment

One Render web service serves the built SPA and API, using `npm ci --include=dev && npm run build`, then `npm start`. Check `/health` and `/ready`. Demo pool replenishment is off by default and not env-configurable. Cloudflare scheduler is disabled, never a correctness dependency, and not used for keep-alive. [Runbook](docs/runbook.md)

### Roadmap and current limitation

Address resolution remains the largest gap: 15/70 correct outcomes and zero address writes in the final replay. Next steps are broader address composition and PIN evidence checks, better handling of mixed-language refusals, and follow-up against delivered shipment events. The demo inventory is finite; reuse your existing session at capacity.

### Documentation, evidence and AI disclosure

[Submission summary](docs/submission-summary.md) · [Live demo evidence](docs/evidence/phase5-owner.md) · [AI usage log](docs/AI_USAGE_LOG.md) · [License](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
