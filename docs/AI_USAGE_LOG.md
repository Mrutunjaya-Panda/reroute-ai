# AI Usage Log — ReRoute AI

## Purpose and Privacy Boundary

This log records meaningful AI-assisted work on ReRoute AI, the tools used, human review and corrections. It is written for reviewers and future project sessions.

**Privacy rule:** This log contains summaries only. It must never contain private conversation transcripts, raw prompts with customer data, API keys, TMS credentials, database secrets, raw pilot records, customer PII or private competition data.

## Project Context

- **Project:** ReRoute AI — AI-assisted failed-delivery recovery for Indian last-mile logistics.
- **Author / human owner:** Mrutunjaya Panda.
- **Context:** Solo entry for India AI Open, Round 2 — Forward Deployed Engineer Build.
- **Development approach:** GSD (Get Shit Done) workflow adapted for OpenCode, with phase gates and human approval.
- **Status:** Planning and initial repository preparation complete; application implementation has not started.

## AI Tools and Roles Used So Far

| Tool / role | Use in this project | Limits / controls |
|---|---|---|
| **Human author — Mrutunjaya Panda** | Final decision-maker; reviewed and approved architecture decisions D-001–D-011, finalized specification, technical research findings, requirements, roadmap and repository preparation. | All consequential technical decisions and scope changes require explicit human approval. |
| **OpenCode AI coding-agent environment** | Assisted with requirements interpretation, architecture-planning discussion, local GSD/OpenCode workflow configuration, technical research drafting, specification/requirements/roadmap generation and initial public documentation preparation. | Treated as a drafting and analysis assistant. All outputs reviewed by the human author; implementation claims require real evidence. Current session runtime identified by the environment as DeepSeek V4.1 Flash 1214 Free via the OpenCode provider; model choice may vary by session. |
| **Web research / official documentation tools** | Used through the OpenCode environment to inspect official documentation and registry metadata for TMS sandbox behavior, Gemini API, Render, MongoDB Atlas, Cloudflare Workers and npm packages. | Sources and verification dates were recorded in local research notes. No raw customer data was sent. No packages were installed and no paid services were provisioned. |
| **Google Gemini API** | Planned runtime AI provider behind a replaceable adapter for sanitized NLU only. | No Gemini API call was made during planning/research. Account-specific availability, quota and privacy policy require Phase 3 verification. Raw PII/pilot transcripts must never be sent. |

## Work Performed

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

## Human Review, Corrections and Verification Log

| Date | Item | Human action | Outcome |
|---|---|---|---|
| 2026-12-24 | Architecture decisions D-001–D-011 | Reviewed options, refinements and trade-offs | Approved |
| 2026-12-24 | Project specification | Reviewed scope, rubric, contracts, privacy and assumptions | Approved; `Status: FINALIZED` |
| 2026-12-24 | Technical research findings | Reviewed sanitized research and outstanding verification items | Accepted as implementation guidance subject to pending verification |
| 2026-12-24 | Requirements and roadmap | Reviewed 78 requirements, phase mapping and quality gates | Approved as basis for development |
| 2026-12-24 | Initial repository preparation | Authorized `.gitignore`/README/AI usage log and one initial local commit only | Approved; no remote/push or Phase 1 start |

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
