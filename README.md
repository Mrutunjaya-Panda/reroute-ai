# ReRoute AI

**AI-assisted failed-delivery recovery for Indian last-mile logistics**

> **Status: under active development — pre-implementation.** Planning, specification and initial repository preparation are complete. Application features, tests and deployment are not implemented yet.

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

## Planned Technology Stack

| Layer | Planned choice |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js (JavaScript) |
| Database | MongoDB Atlas with Mongoose |
| Durable jobs | MongoDB-backed job runner with atomic leases and recovery |
| AI adapter | Replaceable Google Gemini adapter via official `@google/genai`, env-configurable model, deterministic fallback |
| Evaluation / testing | Vitest, Supertest, browser end-to-end testing, replay harness |
| Hosting target | One Render free-tier web service serving API and built frontend same-origin |
| Optional scheduling | Cloudflare Workers Cron Trigger, only if free-tier and acceptable-use requirements are verified; never a correctness dependency |
| Cost target | ₹0 free-tier pilot stack |

## Current Development Status

**Completed planning work (not application implementation):**

- Discovery findings and finalized project specification in `.gsd/SPEC.md`.
- Approved architecture decisions D-001–D-011 in `.gsd/DECISIONS.md`.
- Sanitized technical research and evaluation methodology (kept in local planning notes; not part of the public application repository).
- Formal requirements in `.gsd/REQUIREMENTS.md` — 78 requirements across 15 categories, mapped to phases, verification methods and the competition rubric.
- Five-phase implementation roadmap in `.gsd/ROADMAP.md`.
- Initial repository hygiene, public README and AI usage log.

**Not yet started:**

- Application source code and tests.
- Dependency installation and runtime verification.
- Infrastructure provisioning or deployment.
- Live evaluation, accuracy, latency or cost measurements.

No performance numbers, production usage, accuracy results, deployment URL or completed feature claims are made at this stage.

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

## Planning Documentation

- [`.gsd/SPEC.md`](.gsd/SPEC.md) — finalized product and engineering specification.
- [`.gsd/REQUIREMENTS.md`](.gsd/REQUIREMENTS.md) — testable requirements, priorities, phases and rubric traceability.
- [`.gsd/ROADMAP.md`](.gsd/ROADMAP.md) — five-phase roadmap and quality gates.
- [`.gsd/DECISIONS.md`](.gsd/DECISIONS.md) — approved architecture decision records D-001–D-011.
- [`docs/AI_USAGE_LOG.md`](docs/AI_USAGE_LOG.md) — disclosure of AI-assisted work, human reviews and future entry format.

## AI-Assisted Development Disclosure

AI tools have been used during planning and documentation, including the **OpenCode** AI coding-agent environment for requirements interpretation, architecture planning discussion, workflow configuration, technical research drafting and documentation preparation. All architectural decisions, scope boundaries, requirements, roadmap gates and repository contents are reviewed and approved by the human author. AI-generated suggestions are treated as draft engineering input requiring verification; no AI-generated claim is accepted as proof of implemented behavior.

See [`docs/AI_USAGE_LOG.md`](docs/AI_USAGE_LOG.md) for the work log and the structure for future phase entries. No private conversations, credentials, raw prompts containing sensitive information or customer PII are recorded in the log or repository.

## Privacy and Security Considerations

- **No real customer data in public demos or fixtures.** Demo and test data will be synthetic or independently sanitized. Raw pilot data remains local, ignored by Git and never committed.
- **Secrets stay out of Git.** Environment files, API keys, TMS credentials, database connection strings and private keys are ignored; only a sanitized `.env.example` with placeholders will be tracked when application setup is added.
- **Sensitive fields stay local.** Customer addresses, PINs, landmarks, phone numbers and names are planned to be processed locally and excluded from third-party AI prompts and logs.
- **Free-tier AI privacy gate.** Because unpaid Gemini services may use content to improve products and allow human review, raw customer PII, raw pilot transcripts or confidential data must not be sent to the AI provider. Eligible sanitized text may be used for NLU only, with deterministic fallback when uncertain or unavailable.
- **Deterministic business controls.** The backend, not the AI model, owns state transitions, policy enforcement, confirmations, TMS writes and permissions. Customer-facing promises such as refunds, discounts or free delivery are deterministically prohibited.
- **Reliable external writes.** TMS actions are planned around pre-dispatch idempotency keys, immutable payloads, atomic claims, bounded retries, read-back reconciliation and explicit uncertain/failed states; the system must never claim success without sufficient evidence.
- **Tenant isolation.** Credentials, quotas, jobs, conversations, actions and evaluation data are designed to be tenant-scoped, with separate evaluator, demo and private access boundaries.
- **Malformed or sensitive output handling.** Logs and errors are designed to exclude stack traces, credentials, raw request bodies, raw TMS payloads and PII.

## Context

Built for **India AI Open, Round 2 — Forward Deployed Engineer Build**, with a focus on practical, reliable, privacy-conscious delivery recovery for Indian logistics operations. The project targets a zero-cost pilot deployment and remains under active development.

---

*This README will be updated as implementation, verification evidence and deployment progress.*
