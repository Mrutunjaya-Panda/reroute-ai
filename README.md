<div align="center">

<img src="docs/evidence/reroute.svg" width="100%" alt="ReRoute AI — A second chance for failed deliveries" />

[**Live application ↗**](https://reroute-ai-2jxn.onrender.com) · [**Customer chat**](https://reroute-ai-2jxn.onrender.com/chat) · [**Operations console**](https://reroute-ai-2jxn.onrender.com/ops)

![Node.js 22 and React 19](docs/evidence/stack.svg) ![Render web service and four languages](docs/evidence/platform.svg) [![671 backend tests passed](docs/evidence/regression.svg)](docs/evidence/phase6-rc.md)

**India AI Open · Round 2 · Forward Deployed Engineer Build**<br/>Solo submission by **Mrutunjaya Panda**

[Quick demo](#quick-demo) · [Scenarios](#implemented-capabilities) · [Results](#evaluation) · [Architecture](#architecture) · [Requirements](#requirements-coverage) · [Setup](#local-setup-and-tests) · [API](#evaluator-api)

</div>

## What happens after a missed delivery?

A failed delivery creates a non-delivery report (NDR). Someone must reach the customer, understand what changed and update the transport management system (TMS). **ReRoute AI** lets the customer resolve the issue by chat and gives an operator the conversation, shipment history and next action when a person needs to step in.

For example, a customer can say **“Kal subah”**, change the slot to **“शाम”**, then confirm the revised date and time. The first proposal expires on correction. The customer sees a verified result only after the carrier state matches the request.

## Quick demo

### Demo access

| Open | Login |
|---|---|
| [Live application](https://reroute-ai-2jxn.onrender.com) · [Customer chat](https://reroute-ai-2jxn.onrender.com/chat) | No account required. Use synthetic details only. |
| [Operations console](https://reroute-ai-2jxn.onrender.com/ops) | Enter your assigned demo credentials and select **Sign in**. |
| [Automated evaluator](#evaluator-api) | Independent of operator login. The evaluator supplies its own tenant key. |

<details>
<summary>Demo operator sign-in · placeholders only</summary>

| Field | Placeholder |
|---|---|
| Username | `<DEMO_OPERATOR_USERNAME>` |
| Password | `<DEMO_OPERATOR_PASSWORD>` |

Username: demo_026qNcAEz9QvOg
Password: U4sLZ0qurKc2johzI-VtlFz9e_LI3i9RXcL9GZnS45s

Use the demo credentials above to explore the operations console. This account is restricted to the isolated demonstration environment. Please use synthetic customer details only. Customer chat does not require an account.

These placeholders won’t sign you in. You can explore [customer chat](https://reroute-ai-2jxn.onrender.com/chat) without an account.

</details>

**Two-minute walkthrough** · Allow about a minute extra if the free Render service is waking up. If a page returns 502 or 503, check [readiness](https://reroute-ai-2jxn.onrender.com/ready) and refresh the same tab.

1. **Chat · 45 seconds.** Choose **Missed the call** and send `Kal subah` or `நாளை காலை` (tomorrow morning). If tomorrow is Sunday, choose another eligible day. Change the slot to `Evening` and check the revised summary.
2. **Verify · 45 seconds.** Confirm once to request the sandbox TMS update. Only **Verified** indicates matching carrier read-back. In Operations, inspect the case’s **Action timeline** and open **Metrics** to see the reporting window and recovery counts.
3. **Take over · 30–60 seconds.** Use a separate open, unconfirmed sample case you started. Match its Case label in the inbox, select **Take over**, and send `Checking now`. In chat, verify the reply and automation pause. Try **STOP** last to suppress further automated contact.

## Try the demo

> Demo inventory is finite. To explore without making a carrier change, stop at the summary and use the same open case for takeover.

### 01 · Customer chat

1. Select **Missed the call**. Use sample details only. Note the **Case** label to find this conversation in Operations.
2. Choose a language and send one version of “tomorrow morning”: `Tomorrow morning` · `Kal subah` · `कल सुबह` · `நாளை காலை`. If tomorrow is Sunday, use another eligible date within the next three days.
3. To try a correction, send `Evening` instead of confirming. Check the revised date and slot. For a read-only preview of the proposal, stop before confirmation.
4. **Write-back:** Confirm the current summary once to request a sandbox TMS change. Check the chat status and, if signed in, the **Action timeline** in Operations. Only **Verified** means the carrier read-back matched. If the result is pending or uncertain, avoid resubmitting.

<p align="center">
  <a href="docs/evidence/chat-mobile.png"><img src="docs/evidence/chat-mobile.png" width="270" alt="Mobile chat showing the customer’s request for help, a human handoff notice and STOP control" /></a>
  <br/><sub>Customer view · The handoff notice tells the customer that automation has paused.</sub>
</p>

### 02 · Operations console

Open [Operations](https://reroute-ai-2jxn.onrender.com/ops) in a second tab. The demo login is shared out of band because operators can view and reply to conversations across the demo tenant. Use only your own sample case.

- **Human takeover:** Use an open case **before** confirmation. Match the Case label in the inbox, select **Take over**, and send `Checking now`. Return to chat to see the operator reply and the automation-paused notice.
- **STOP suppression:** Try this last. Select **STOP** in chat and check that the composer disappears. This opts the case out of further automated contact. It does not undo earlier carrier changes.

<p align="center">
  <a href="docs/evidence/ops-inbox.png"><img src="docs/evidence/ops-inbox.png" width="100%" alt="Operator inbox showing a refusal case, an operator reply and the shipment action timeline" /></a>
  <br/><sub>Operator view · Queue on the left, conversation in the center, next action and timeline on the right.</sub>
</p>

Both images are Playwright captures from the local synthetic demo. Select an image for full resolution. [Full demo script →](docs/walkthrough.md)

### Implemented capabilities

| Choose a scenario | Sample input → expected behavior |
|---|---|
| Missed the call | Send `Kal` then `subah` → combines the date and slot across turns for a reattempt. |
| Address needs a check | Select **Same area** → checks the shipment PIN using a synthetic house, street and landmark. Review serviceability before confirming. |
| Need a later delivery | `परसों शाम` → proposes the day after tomorrow in the evening if eligible. Dates use IST, today through day three, excluding Sundays. |
| Refused the parcel | `திருப்பி அனுப்பவும்` → requests a return to origin. A firm request still needs separate confirmation. |
| Cash not ready | `Send me a link to pay` → offers prepaid conversion if eligible. A payment link does not prove payment. |

## Evaluation

**Official deterministic replay · 300 conversations · 499 turns · 461 scored fields**

| Revision | Outcome / action | Fields | Recovery proxies |
|:---|---:|---:|---:|
| Historical v3 | 18.33% | 3.04% | 0 |
| Batch 1 | 54.67% | 60.30% | 98 |
| Batch 2 | 52.33% | 60.30% | 98 |
| **Submission** | **54.00%** | **59.87%** | **98** |

**Zero recorded safety violations** in each of the four runs. The submission scored **162/300 outcomes** and **276/461 fields**.

The submission resolved **107 more outcomes correctly** than v3 (162 vs 55). It finished two outcomes below Batch 1 while retaining the later safeguards for negated and conditional returns. The offline TMS verified 98 recovery actions. Actual deliveries and cost per delivered rescue remain unmeasured.

- **[Official dataset](docs/evidence/phase6-rc.md):** Owner-run offline replay with a local TMS and zero model calls. The table above reports this cohort only.
- **[Synthetic hybrid](docs/evidence/phase5-evaluation.md):** An earlier Gemini-assisted run scored 15/16 outcomes and 21/23 fields on independent examples. The cases and inference settings differ. The console’s Evaluation tab shows offline evidence; use the release report for the final 300-case results.
- **[Live integration](docs/evidence/phase5-owner.md):** The owner previously demonstrated all five sandbox paths and operator takeover. These checks establish that the flows worked in those demonstrations, not an accuracy rate or a delivery count.

## Architecture

```mermaid
flowchart TD
  A[Customer chat] --> D[Express · tenant boundary]
  B[Operator console] --> D
  C[Evaluator API] --> D
  D --> E[Conversation orchestrator]
  E --> F[Local interpretation]
  F -->|Needs help| G[Privacy gate]
  G -->|Sanitized text| L[Gemini]
  F -->|Local proposal| H[Policy and confirmation]
  L -->|Model proposal| H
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
  class G,L model
  class I,J,K data
```

Local interpretation runs first. Gemini can assist on eligible sanitized text; private address capture stays local. If inference is unavailable, the agent asks for clarification. Deterministic policy controls allowed actions, validation and consent. Operators can pause automation; STOP suppresses further automated contact.

### Conversation lifecycle

```mermaid
flowchart TD
    C[Capture details] -->|Ambiguous| Q[Ask for clarification]
    Q --> C
    C -->|Valid proposal| R[Review summary]
    R -->|Correction| C
    C -->|Takeover or escalation| H[Human support]
    R -->|Takeover| H
    C -->|STOP| S[Suppress contact]
    R -->|STOP| S
    R -->|Explicit consent| D[Dispatch action]
    D --> V[Reconcile with TMS]
    classDef input fill:#dff6ff,stroke:#0284c7,color:#082f49
    classDef action fill:#ccfbf1,stroke:#0d9488,color:#134e4a
    classDef pause fill:#fef3c7,stroke:#d97706,color:#78350f
    class C,Q,R input
    class D,V action
    class S,H pause
```

### TMS write-back

```mermaid
sequenceDiagram
    participant A as Agent
    participant W as Action ledger
    participant T as TMS
    A->>W: Claim by idempotency key
    W->>T: Submit confirmed change
    W->>T: Read shipment state
    T-->>W: Current shipment state
    alt Matches request
        W-->>A: Verified · update timeline
    else Missing or conflicting evidence
        W-->>A: Pending, uncertain or failed
        Note over W,T: Reconcile before retrying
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

Use **Node.js 22.23.1** and npm. Copy [`.env.example`](.env.example) to `.env` locally, supply a private development MongoDB URI and configure only the integrations you need. Browser access, TMS and evaluator routes require their own configuration. [Configuration guide](docs/phase4-platform.md)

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
