# AI Usage Log — ReRoute AI

Batch 5E.1 — AI-assisted shared consent routing and isolated runtime checks. [Evidence](../.gsd/phases/7/5E/5E1-SUMMARY.md): seven independent approval misses remain.

Batch 5E — AI-assisted refusal scope and contextual return assent. [Evidence](../.gsd/phases/7/5E/1-SUMMARY.md): review gains, unresolved dispatch gap.

Batch 5D — AI-assisted component extraction redesign and isolated synthetic runtime checks. [Independent evidence](../.gsd/phases/7/5D/VERIFICATION.md): improved field recall, unchanged resolutions and an outstanding incorrect write.

Batch 5C.1 — AI-assisted bounded address recovery, offline numeric counters and paired synthetic verification. [Evidence and limitations](../.gsd/phases/7/5C/IMPLEMENTATION.md): independent recovery unchanged.

Batch 5B — AI-assisted synthetic address lifecycle tracing and field preservation. [Focused evidence](../.gsd/phases/7/5B/1-SUMMARY.md); candidate official replay remains owner-only.

Batch 5A — AI-assisted address parsing, evidence validation, withdrawal and routing checks. [Offline results](../.gsd/phases/7/5A/RESULTS.md) include independent address regression. No official inputs or gold inspected; owner replay pending.

Batch 4 — AI-assisted local grounding, restricted hybrid routing, encrypted retry receipts, transaction and restart tests with disposable MongoDB and synthetic carrier. [Independent assessment](../.gsd/phases/7/resolution/VERIFICATION.md) found poorer address field recovery, one incorrect simulated write on earlier data and four routing assertion failures. No live model or carrier measurements.

Batch 3 — AI-assisted synthetic conversation scoring, field provenance, correction and consent checks. [Focused review](../.gsd/phases/7/context/VERIFICATION.md) passed after repairs; simulated address errors remain a release blocker. No pilot replay or live writes.

Batch 2 — AI-assisted COD policy reconciliation, local multilingual address extraction, masked confirmation and synthetic carrier read-back checks. [Independent results](../.gsd/phases/7/address/VERIFICATION.md) include four incorrect simulated address writes. Release remains blocked.

Batch 1.1 — AI-assisted aggregate diagnosis, multilingual request and payment scope changes, independently authored synthetic cohort and offline verification. [Results](../.gsd/phases/7/acceptance/RESULTS.md) distinguish the three synthetic sets from the official 300-case baseline. Acceptance remains blocked.

Batch 1 closure — AI-assisted scope, language and context fixes; synthetic contrasts and serial backend checks. [Acceptance blocked](../.gsd/phases/7/VERIFICATION.md) at edb2654. Only aggregate holdout evidence was used.

2026-12-29 — Phase 7 Batch 1: AI-assisted deterministic multilingual routing, contrast tests, independent synthetic samples and regression analysis. See [results and remaining opt-out gaps](../.gsd/phases/7/1-RESULTS.md). No pilot data, paid inference, evaluator or deployment changes.

2026-12-28 — Phase 7 Batch 0: AI-assisted source review, submitted aggregate reconciliation, synthetic in-memory probes and [planning](../.gsd/phases/7/ROADMAP.md). No private inputs, labels, provider calls or application edits. [Diagnostic limits](../.gsd/phases/7/0-SUMMARY.md) include unavailable stage counts and field projection coverage.

Judge guide: AI helped diagnose failed badge requests, prepare repository-local SVGs, check public pages without signing in, and align synthetic examples and evaluation labels with the implementation.

Submission release: AI assisted with aggregate comparisons, README text, original SVG, Mermaid diagrams and selection of existing synthetic Playwright screenshots. The final official measurement was run by the owner with no model calls.

Phase 6 candidate: AI-assisted comparison of owner-supplied aggregates, independent synthetic tests, multilingual refusal scoping, ambiguous date handling, address retention and localized prompts. Debugger delegation hit a usage limit; diagnosis continued inline. Official inputs and labels stay owner-only.

Phase 6 preparation: aggregate diagnostics, source audit and synthetic state/projection probe. No private case inspection or measured accuracy change.

## Purpose and Privacy Boundary

This log records meaningful AI-assisted work on ReRoute AI, the tools used, human review and corrections. It is written for reviewers and future project sessions.

**Privacy rule:** This log contains summaries only. It must never contain private conversation transcripts, raw prompts with customer data, API keys, TMS credentials, database secrets, raw pilot records, customer PII or private competition data.

## Project Context

- **Project:** ReRoute AI — AI-assisted failed-delivery recovery for Indian last-mile logistics.
- **Author / human owner:** Mrutunjaya Panda.
- **Context:** Solo entry for India AI Open, Round 2 — Forward Deployed Engineer Build.
- **Development approach:** GSD (Get Shit Done) workflow adapted for OpenCode, with phase gates and human approval.
- **Status:** Phases 1–3 implemented and independently verified in their recorded phase evidence. Phase 4 (customer chat, operations console, auth/isolation, demo pool, metrics and evaluation view) has passing offline build/backend/browser gates; verification is recorded as inline-degraded **PARTIAL** because the mandatory owner-only live sandbox smoke remains pending (carried to Phase 5). See [Phase 4 evidence index](evidence/phase4-index.md).

## AI Tools and Roles Used So Far

| Tool / role | Use in this project | Limits / controls |
|---|---|---|
| **Human author — Mrutunjaya Panda** | Final decision-maker; reviewed and approved architecture decisions D-001–D-011, finalized specification, technical research findings, requirements, roadmap and repository preparation. | All consequential technical decisions and scope changes require explicit human approval. |
| **OpenCode AI coding-agent environment** | Assisted with requirements interpretation, architecture-planning discussion, local GSD/OpenCode workflow configuration, technical research drafting, specification/requirements/roadmap generation and initial public documentation preparation. | Treated as a drafting and analysis assistant. All outputs reviewed by the human author; implementation claims require real evidence. Current session runtime identified by the environment as DeepSeek V4.1 Flash 1214 Free via the OpenCode provider; model choice may vary by session. |
| **ChatGPT (OpenAI)** | Assisted the human owner with problem interpretation, product strategy, architecture review, implementation-planning prompts, documentation review and metric-definition corrections. | Advisory support reviewed by the human owner; adopted wording and corrections were applied through the human owner or the project workflow. No customer/pilot data, raw records, secrets or credentials were supplied in this recorded work. It did not run project commands/tests or approve the checkpoint. |
| **Web research / official documentation tools** | Used through the OpenCode environment to inspect official documentation and registry metadata for TMS sandbox behavior, Gemini API, Render, MongoDB Atlas, Cloudflare Workers and npm packages. | Sources and verification dates were recorded in local research notes. No raw customer data was sent. No packages were installed and no paid services were provisioned. |
| **Google Gemini API** | Planned runtime AI provider behind a replaceable adapter for sanitized NLU only. | No Gemini API call was made during planning/research. Account-specific availability, quota and privacy policy require Phase 3 verification. Raw PII/pilot transcripts must never be sent. |

## Work Performed

### 2026-12-25 — Phase 4 — Platform closure, corrective harness fixes and evidence consolidation

- **AI tools / model used:** OpenCode coding-agent environment; session runtime identified by the environment as DeepSeek V4.1 Flash 1214 Free via the OpenCode provider (model may vary by session). Assisted with closure corrections, verification runs and documentation consolidation; the human owner made the pending-gate decision.
- **Task and scope:** Phase 4 customer experience and operations platform — public demo chat, authenticated `/ops` console, server-side auth/roles, CSRF/rate limits, atomic demo shipment pool, durable shared-engine jobs, metrics/evaluation report view, browser coverage and owner-smoke fencing.
- **Inputs and references (sanitized only):** Approved Phase 4 plans/spec/requirements, UI spec, synthetic test fixtures and local disposable replica-set results; no `.env`, credentials, raw pilot data or production data were read or supplied to AI.
- **Artifacts or changes produced:** Phase 4 implementation and tests in `backend/src/`, `frontend/src/`, `backend/test/`; corrective updates to `backend/test/boundaries.test.js`, `e2e/server.js`, `e2e/fixture.js`, `e2e/isolation.spec.js`, `backend/test/hygiene.test.js`; sanitized docs [`README.md`](../README.md), [`docs/phase4-platform.md`](phase4-platform.md), [`docs/runbook.md`](runbook.md), [`.env.example`](../.env.example), [`docs/evidence/phase4-regression.md`](evidence/phase4-regression.md), [`docs/evidence/phase4-browser.md`](evidence/phase4-browser.md), [`docs/evidence/phase4-owner.md`](evidence/phase4-owner.md) and [`docs/evidence/phase4-index.md`](evidence/phase4-index.md).
- **Human review and approvals:** The human owner authorized Phase 4 closure work, declined to fabricate or self-certify the live owner smoke, directed that the successful 399/399 backend, 13/13 browser and production build evidence be preserved without rerunning, and directed that the owner live sandbox gate be recorded as pending and carried into Phase 5 final end-to-end deployment verification. Commit/push of validated closure changes was authorized; owner live smoke approval is outstanding.
- **Human corrections or rejected AI suggestions:** Earlier failures were addressed with targeted fixes rather than weakened assertions: the boundary audit was given exact reviewed exceptions while retaining negative controls, browser isolation scans response bodies before fulfill, and loopback state resets per test. The owner rejected any claim of full Phase 4 PASS while live verification is pending.
- **Privacy and security checks performed:** Confirmed `/fixture/reset` appears only in `e2e/` loopback harness files and is absent from production `createApp`; no secrets or customer PII in docs/examples; `.env.example` holds only placeholders and blank flags; sanitized screenshots stayed under gitignored `.local-verification/`. API/log isolation and privacy tests plus boundary negative controls passed.
- **Verification evidence (commands/tests/screenshots/API output):** `npm run build` → Vite 8.4.5 built in 235 ms; `npm test --workspace backend` → 67/67 files, 399/399 tests passed; Playwright → 13/13 passed in 1.2 m (polling samples active ~2387–2428 ms, queue 8592 ms, metrics 8745 ms); 21 synthetic screenshots captured, representative four visually inspected. Details and links in [Phase 4 evidence index](evidence/phase4-index.md). Focused Plan 18 config/browserAuth/hygiene checks and `git diff --check` results are recorded in the regression evidence.
- **Limitations or unverified items:** Owner-only live sandbox smoke (including live HTTPS proxy cookies, incognito live matrix, one real synthetic reattempt and independent read-back) is pending and not replaced by loopback evidence; offline timed polling is not a worst-case latency claim; visual review of screenshots was representative rather than every image; the independent `gsd-verifier` subagent failed with a free-usage-limit refusal, so `.gsd/phases/4/VERIFICATION.md` records an inline-degraded **PARTIAL** verdict and the independence gap is explicitly retained.

### 2026-12-26 — Phase 5 — Planning and offline implementation through Wave 4

- **AI tools / model used:** OpenCode coding-agent environment; session runtime identified by the environment as DeepSeek V4.1 Flash 1214 Free, with OpenCode `gsd-researcher`/`gsd-planner` during planning and `gsd-executor` subagents for early implementation waves. When the executor service hit its usage limit, work continued under the documented degraded inline fallback with the same per-task verification and commit gates.
- **Task and scope:** Phase 5 research/planning and offline implementation for evaluation scoring/reporting, validated brand policy, deployment/truth documentation, synthetic public/adversarial fixtures, privacy-gated replay CLI, B2 PIN/native-script evidence, Evaluation Lab and responsive UX polish, plus submission documentation, license and notices.
- **Inputs and references (sanitized only):** Approved `.gsd/SPEC.md`, decisions, Phase 5 research/plans, existing tests/docs and synthetic fixtures. No `.env`, raw pilot data, customer PII or private credentials were read or supplied to AI.
- **Artifacts or changes produced:** `.gsd/phases/5/` plans and summaries; evaluation/scoring and report code; brand policy and UI wiring; deployment and owner checklist documentation; public fixtures/replay CLI; bonus PIN correction and native-script tests; Ops Evaluation Lab and responsive UI updates; `ARCHITECTURE.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, refreshed `docs/discovery.md`, `docs/submission-summary.md` and `docs/walkthrough.md`; static documentation tests.
- **Human review and approvals:** The owner approved Phase 5 execution and authorized targeted bounded application fixes discovered by tests, including preserving PIN rejection feedback while retaining masking. The owner must still perform private live configuration and Run A–D checks; B1 voice implementation was not started.
- **Human corrections or rejected AI suggestions:** No assertions were weakened. The PIN blocker fix was restricted to the history projection and synthetic test carrier after confirming the masking behavior itself was correct.
- **Privacy and security checks performed:** Official 300 replay and documented policy remain deterministic-only with zero official Gemini turns; hybrid comparison is restricted to independently authored sanitized public fixtures. Tests use synthetic data and disposable local storage; real deployment, secrets and pilot records remain outside AI access.
- **Verification evidence (commands/tests/screenshots/API output):** Focused executor/task runs recorded passing results for scoring/report, brand policy (4/4 and 10/10), deployment documentation, public fixtures/replay, replay CLI/harness (22/22, 28/28, 11/11), bonus tests (Playwright 2/2, projection 4/4, bonus 28/28) and UI build/browser tests (build passed; Playwright 6/6). Documentation tests passed as added (Plan 5.8 docs tests 4/4). Exact commands and commit hashes are in the repository history and phase summaries.
- **Limitations or unverified items:** Owner live/deployed Runs A–D and real cold-start measurement remain pending; official 300 local aggregate replay and optional sanitized public hybrid evidence remain pending; the final consolidated regression and evidence index are scheduled for Plan 5.13; independent clean-context verification is pending for Plan 5.14. No live sandbox, deployment or B1 voice work is claimed.

### 2026-12-25 — Phase 2 — Owner checkpoint

The owner supplied diagnostic observations and ran the live checks. AI assisted with object-item handling, one-time guard recovery (55/55 affected tests), and [sanitized evidence review](phase2-evidence.md). The earlier failed list status remains unknown. No AI access to private logs or credentials.

### 2026-12-25 — Phase 2 — Deterministic boundary regression

OpenCode AI assistance covered the guarded TMS adapter, tenant isolation, durable jobs, write reconciliation, synthetic tests and owner smoke runbook. After the first regression failed, the owner authorized test fixes. The executor serialized test files sharing one disposable replica set and extended the exact environment-example allowlist to require blank TMS settings. No test deadlines or concurrent race assertions were relaxed. [Build and regression evidence](phase2-evidence.md): 326/326 passed. Live checks and independent verification remain pending.

### 2026-12-24 — Phase 1 — Live Render deployment smoke and cold-start evidence

- **Tools and scope:** OpenCode coding-agent environment (model may vary by session). Assisted with authorized HTTPS checks, idle timing, screenshot preparation and documentation using Plan 1.8, `render.yaml`, sanitized observations and the owner's review.
- **Artifacts:** [README](../README.md), [provisioning](evidence/phase1-provisioning.md), [deployment evidence](evidence/phase1-deployment.md), [incognito PNG](evidence/phase1-landing.png) and this log.
- **Verification:** At https://reroute-ai-2jxn.onrender.com, initial `/health` and `/ready` returned 200 `ok` and `ready`; the landing rendered in incognito and `/api/unknown` returned JSON 404 `NOT_FOUND` with HTML Accept. The successful build used Node.js 22.23.1 on one free Render service.
- **Human review and privacy:** The owner confirmed provisioning, reviewed the landing and Render logs, and approved the deployment evidence including the missing favicon and cold-start GAP. The owner found structured JSON without credentials, URIs, query strings, bodies, PII or stacks. The screenshot shows public content only.
- **Corrections and limitations:** After 960.070 s of client inactivity, `/health` returned 502 in 632.176 ms and again returned 502 on follow-up. Startup activity around 13:35:11 UTC preceded a `/ready` 200 response (23.436 s to headers) and `/health` 200. These are failure and recovery observations, not cold-start latency. Probe source, free-tier sleep and failure cause remain unconfirmed. Phase 4 cookies and sessions are not implemented; `REQ-ENG-06` is incomplete. Independent verification remains pending.

### 2026-12-24 — Discovery, architecture and specification

- **AI-assisted work:** Interpreted the project brief and aggregate pilot findings; compared architecture options; drafted the finalized specification and decision records covering the modular monolith, single Render service, MongoDB Atlas M0, durable jobs, deterministic-first conversation engine, replaceable Gemini adapter, tenant isolation, scoped public demo, exact evaluator contract and five-phase roadmap.
- **Human review and approval:** The human author answered decision questions, approved all architecture decisions **D-001 through D-011**, and authorized finalization of `.gsd/SPEC.md` with `Status: FINALIZED`.
- **Corrections / guardrails:** Preserved zero-cost target, no real payments or outbound messaging, strict privacy/redaction boundary for AI, transparent proxy labels for business metrics, and no claims of unverified implementation or results.

### 2026-12-24 — GSD workflow configuration

- **AI-assisted work:** Configured project-local OpenCode wrappers and subagent definitions, with sequential subagent execution and fallback protocol documented for the OpenCode environment.
- **Human review:** Preserved existing local workflow functionality and kept development tooling local-only for the public repository.
- **Privacy/security:** No credentials, secrets or raw pilot data were placed in workflow files.

### 2026-12-24 — Technical research

- **AI-assisted work:** Drafted sanitized implementation research covering controlled TMS sandbox checks, idempotency/reconciliation behavior, Gemini/free-tier terms, Render/Atlas/Cloudflare feasibility, dependency compatibility metadata and an evaluation methodology.
- **Human review and approval:** The human author accepted the research findings as implementation guidance, subject to outstanding verification items tracked in local research notes and requirements.
- **Research credentials:** No raw credentials or unused research credentials were saved to project files, copied into artifacts or reused; no additional research tenants are to be created.
- **Privacy/security:** No raw API keys, tenant IDs, customer PII, raw AWBs or full sensitive payloads were included in project documentation. Raw pilot data remained local and ignored by Git. Research notes are kept local rather than published.

### 2026-12-24 — Requirements and roadmap generation

- **AI-assisted work:** Converted the approved specification and research refinements into 78 testable requirements across 15 categories, with priority, phase, measurable acceptance criteria, verification method and initial status; produced the five-phase roadmap with quality gates, rubric traceability, risks and conditions preventing progression; initialized session-local project state.
- **Human review and approval:** The human author reviewed and approved the completed requirements and five-phase roadmap as the basis for development.
- **Corrections / guardrails:** Every requirement was marked `Pending` except the conditional voice-calling requirement, which was marked `Deferred`. No requirement was marked complete merely because it was documented.

### 2026-12-24 — Initial public repository preparation

- **AI-assisted work:** Audited repository state; updated `.gitignore` for local-only AI/GSD tooling and private resources; drafted the public `README.md` and this AI usage log; prepared explicit file staging for security and content review before the initial local commit.
- **Human review and approval:** The human author explicitly authorized repository preparation and one initial local commit, while excluding application implementation, dependency installation, infrastructure provisioning and remote Git operations.
- **Privacy/security:** No raw pilot records, secrets, credentials, customer PII or internal framework clutter are included in the initial commit. Research notes and local tooling remain local and ignored.

### 2026-12-24 — Phase 1 — Discovery evidence and sanitized TMS contract notes

- **AI tools / model used:** OpenCode AI coding-agent environment; session runtime identified by the environment as DeepSeek V4.1 Flash 1214 Free via the OpenCode provider (model may vary by session). Executed as the `gsd-executor` role for Plan 1.4 only. ChatGPT (OpenAI) also assisted the human owner with problem interpretation, product strategy, architecture review, implementation-planning prompts, documentation review and metric-definition corrections, as acknowledged above.
- **Task and scope:** Created the Phase 1 discovery evidence document, separate sanitized TMS contract notes and this Phase 1 log entry under Plan 1.4 Tasks 1–2, then completed a pre-checkpoint documentation correction pass requested by the human owner. That pass re-ran the Task 1 and Task 2 checks against the revised discovery document, reviewed its required sections, aggregate facts, metric definitions, scope boundaries, exclusions, risks and assumptions against the approved specification and decisions, applied only necessary gap corrections, reviewed the TMS notes for accuracy and privacy, and updated this entry to acknowledge ChatGPT (OpenAI) assistance and human corrections. Documentation only; Task 3 was not executed and no application source, tests, dependencies, deployment configs, live external calls or cloud provisioning were touched.
- **Inputs and references (sanitized only):** Approved planning artifacts — `.gsd/SPEC.md` (§4.3, §7.1, §7.3, §8.1, §8.2, §9.10, §10.1, §10.2, §12, §13), `.gsd/DECISIONS.md` (D-003, D-007, D-011 and Phase 1 Decisions), `.gsd/REQUIREMENTS.md` (`REQ-DISC-01`, `REQ-DISC-02`, `REQ-SAFE-01`, `REQ-ENG-04`), `.gsd/ROADMAP.md` (Phase 1), `.gsd/phases/1/RESEARCH.md` and `.gsd/RESEARCH.md` §§2, 3 and 10.3 (already-sanitized TMS findings only), plus the human owner's revised `docs/discovery.md` (835 words before necessary gap corrections).
- **Artifacts or changes produced:** Created `docs/discovery.md` (sanitized baseline with People, Workflow, Metrics, Scope, Exclusions, Risks and Assumptions; professional roles only; targets labelled goals) and `docs/tms-contract-notes.md` (fixed host, research date, endpoint/error/idempotency/reconciliation notes, `Unverified` items and the Phase 1 tenant-provisioning scope statement); appended this entry to `docs/AI_USAGE_LOG.md`. The human owner then supplied a revised 835-word `docs/discovery.md` with clearer business-oriented writing, the contact-SLA denominator including missed contacts, explicit separation of resolved cases from accepted recovery actions and confirmed rescues, measurement windows/denominators, unavailable downstream outcome handling, and clearer risk and scope boundaries. The executor preserved that revision and made only targeted gap corrections: STOP now explicitly cancels pending automation with honest reconciliation of already-dispatched actions; the exclusion of new research tenants is explicit; Risks now cover flaky TMS errors, free-tier Atlas connectivity/quotas/cold starts and overclaiming; Assumptions now state that public, demo and evaluation data is synthetic or sanitized. Final `docs/discovery.md` is 888 words and keeps all seven required sections. `docs/tms-contract-notes.md` was reviewed for accuracy and privacy and retained unchanged. The human review evidence file `docs/evidence/phase1-docs-review.md` is pending the Task 3 checkpoint and was not created or filled here.
- **Human review and approvals:** Pending — Plan 1.4 Task 3 is a human-verify checkpoint reviewing discovery page count, required sections and documentation sanitization. The human owner's revised discovery document and correction request were received, but no human approval has been recorded and no rendered or printed page count has been observed yet.
- **Human corrections or rejected AI suggestions:** The human owner supplied the revised `docs/discovery.md` and requested documentation corrections covering business-oriented wording, the contact-SLA denominator including missed contacts, separation of resolved cases versus accepted recovery actions versus confirmed rescues, measurement windows/denominators, unavailable downstream outcomes, and clearer risk mitigations and scope boundaries. ChatGPT (OpenAI) assistance is acknowledged for documentation review and metric-definition corrections among the areas listed above. No human rejection of the pre-checkpoint corrections has been recorded yet.
- **Privacy and security checks performed:** Sources were limited to approved sanitized planning artifacts and the human owner's revised documentation; `.env`/credentials and `pilot-data/` were not read. Placeholder-only shapes and professional roles were used; no API keys, tenant IDs, raw AWBs, customer names, phone numbers, addresses, PINs, payment URLs, raw payloads, timeline detail or private research details were included in the created or revised files. A sensitive-data scan of `docs/discovery.md`, `docs/tms-contract-notes.md` and `docs/AI_USAGE_LOG.md` found no secret-like values, PII or private research incident details. No Gemini, TMS, Atlas or Render calls were made.
- **Verification evidence (commands/tests/screenshots/API output):** Repository-root `node -e` checks for Task 1 and Task 2 exited 0. After the human revision and necessary gap corrections, Task 1 output: `discovery words 888` and `required sections present 7` (the human-supplied revision alone printed `discovery words 835` and `required sections present 7`). Task 2 output: `TMS notes sanitized anchors and scope statement present; AI log Phase 1 entry present`. The Task 3 human review verify was not run because `docs/evidence/phase1-docs-review.md` is intentionally not created before the human checkpoint.
- **Limitations or unverified items:** Human page-count, content and sanitization review is pending at the Task 3 checkpoint; rendered page count has not been confirmed. TMS notes rest on already-sanitized research findings; no live TMS calls, tenant provisioning, deployment, Atlas, Render or Gemini checks were performed by this plan. Items marked `Unverified` in the notes remain unverified.

### 2026-12-24 — Phase 1 — Render blueprint, README and repository hygiene audit

- **AI tools/model:** OpenCode environment; session runtime may vary.
- **Task and scope:** Document the implemented local foundation and prepare a single free Render service without provisioning it.
- **Sanitized inputs:** Phase 1 plan and decisions, npm scripts, Node pin, placeholder configuration, tracked paths, synthetic fixtures and offline test results.
- **Artifacts:** `render.yaml`, `README.md`, [hygiene evidence](evidence/phase1-hygiene-audit.md) and this log.
- **Human review:** Pending for these changes.
- **Corrections:** Replaced outdated status text and distinguished local checks from live deployment and future session security.
- **Privacy/security:** Checked Git ignores and tracked paths, screened for credentials and contact patterns, classified database scheme matches and reviewed synthetic fixtures. No real secrets or customer PII identified.
- **Verification:** Blueprint structure and README checks passed. `npm test` built the frontend and passed 114/114 tests across nine files.
- **Limitations:** Current tree only, not exhaustive PII detection or history review. Render schema, region, live deployment and cold-start evidence remain pending.

## Human Review, Corrections and Verification Log

| Date | Item | Human action | Outcome |
|---|---|---|---|
| 2026-12-24 | Architecture decisions D-001–D-011 | Reviewed options, refinements and trade-offs | Approved |
| 2026-12-24 | Project specification | Reviewed scope, rubric, contracts, privacy and assumptions | Approved; `Status: FINALIZED` |
| 2026-12-24 | Technical research findings | Reviewed sanitized research and outstanding verification items | Accepted as implementation guidance subject to pending verification |
| 2026-12-24 | Requirements and roadmap | Reviewed 78 requirements, phase mapping and quality gates | Approved as basis for development |
| 2026-12-24 | Initial repository preparation | Authorized `.gitignore`/README/AI usage log and one initial local commit only | Approved; no remote/push or Phase 1 start |
| 2026-12-24 | Phase 1 discovery baseline and Phase 1 documentation | Supplied a revised `docs/discovery.md` and requested documentation and metric-definition corrections before the Task 3 human checkpoint | Revision received and incorporated; checkpoint approval and page count still pending |

> Pending technical verification items remain tracked in the local research notes and requirements. AI assistance has not validated runtime behavior, quotas, deployment performance or evaluation results; those require real tests and recorded evidence.

## Future Phase Entry Format

Add one entry per phase or meaningful work block using this structure:

```markdown
### YYYY-MM-DD — Phase N — Short work title

- **AI tools / model used:**
- **Task and scope:**
- **Inputs and references (sanitized only):**
- **Artifacts or changes produced:**
- **Human review and approvals:**
- **Human corrections or rejected AI suggestions:**
- **Privacy and security checks performed:**
- **Verification evidence (commands/tests/screenshots/API output):**
- **Limitations or unverified items:**
```

### Entry Rules

- Record what actually happened; do not claim features, tests, results or deployment before evidence exists.
- Summarize AI assistance; do not paste private conversation transcripts or raw sensitive prompts.
- Never record API keys, TMS credentials, database connection secrets, tokens, raw pilot data or customer PII.
- Note any human corrections that changed AI-generated output materially.
- Link to real verification evidence stored in the repository where appropriate.
- Keep this log updated at meaningful milestones and phase boundaries.
2026-12-27: AI ran authorized synthetic Chrome confirmations and authenticated operator checks after owner login. Four additional outcomes verified, queue and metrics restored, takeover and reply observed. Provider evidence uses aggregate call and token coverage deltas. No evaluation rerun.

2026-12-27: AI verified live address read-back status, STOP state and capacity; reproduced a queue limit failure locally at 2,000 events and corrected metadata limits and pagination. Live operator retest pending.

2026-12-27: AI added same-area synthetic address selection and scoped inventory counters. Local browser address confirmation, STOP and takeover tested. Production verification pending.

2026-12-27: AI exercised live synthetic browser proposals, correction, PIN rejection and negative access checks. Operator login owner-reported. No demo action confirmed.

2026-12-27: AI checked public links in isolated Chrome contexts and tested deployed chat starts for all five reasons and four language settings. Sixth session hit capacity. No browser-resolution claim or new evaluation run.

2026-12-27: AI investigated Render timeout at f8f1518. Local npm start bound in 3.86s before and 2.41s after stage timing and a 90s CLI watchdog. Health/readiness and browser sessions returned 200; disposable Mongo cleanup timed out after requests. 58 targeted tests passed. Render cause unconfirmed.

2026-12-27: AI provisioned one authorized isolated demo tenant, checked first-page inventory, prepared private Render settings and ran focused backend and loopback browser tests. No demo shipment mutation performed.

2026-12-27 07:55 UTC: AI executed the single owner-approved evaluator reattempt. Independent GET confirmed one new scheduling event. Authorization consumed.

# 2026-12-27 — Owner deployment support

AI assisted with transactional key rotation, synthetic MongoDB tests and a controlled evaluator smoke client. Owner reported restricted deployment probes. Live credential migration and live write remain unverified.
