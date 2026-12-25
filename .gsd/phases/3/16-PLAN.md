---
phase: 3
plan: 16
wave: 11
depends_on: [15]
gap_closure: false
autonomous: false
user_setup: [Owner manual review of sanitized four-language/B3 output, replay report denominators and privacy gate, redacted evaluator request-response evidence, and Gemini smoke/privacy confirmation]
files_modified: [docs/phase3-evidence.md, docs/AI_USAGE_LOG.md]
must_haves:
  truths:
    - Full regression output and a sanitized evidence map cover all 27 Phase 3 requirements and ROADMAP acceptance criteria AC1-AC14 with real commands, reports and explicit limitations.
    - The AI usage log records the actual sanitized Phase 3 tools/models, artifacts, human confirmations, verification evidence and unverified items without secrets, PII or raw pilot/prompt content.
    - Owner review covers four-language native-script outputs, replay denominators/gold isolation/privacy gate, redacted session-free evaluator evidence, strict privacy policy and Gemini smoke; approval or gaps are recorded only after the owner actually responds.
  artifacts: [docs/phase3-evidence.md, docs/AI_USAGE_LOG.md]
  key_links:
    - Evidence cites plan 13 docs/phase3-eval-report.json/.md, plan 14 docs/phase3-bonus-evidence.md, plan 12 docs/evaluator-contract.md, docs/gemini-smoke.md and actual test-runner output.
    - Plan stops at the owner checkpoint and leaves independent /verify 3 and commit/review gate to the workflow; no source code is changed here.
---
# Plan 3.16: Phase 3 consolidated evidence, AI usage log and owner manual-review checkpoint
## Objective
REQ-EVAL-04, REQ-ENG-06, REQ-GTH-02, REQ-BON-01, REQ-BON-02 and all Phase 3 requirements. Consolidate truthful evidence, document limitations and AI assistance, then stop for owner manual review before independent phase verification.
## Context
.gsd/SPEC.md §5, §7.2, §9.10–9.11; .gsd/ROADMAP.md Phase 3 lines 165–228; .gsd/DECISIONS.md Phase 3; docs/AI_USAGE_LOG.md Future Phase Entry Format; docs/{phase3-eval-report.json,phase3-eval-report.md,phase3-bonus-evidence.md,evaluator-contract.md,gemini-smoke.md}; plans 1–15. No source/test/plan code edits in this plan; no deployment, live TMS or Gemini calls unless already recorded by owner checkpoint/plan 13.
## Tasks
<task type="auto">
<name>Run full regression, write consolidated sanitized evidence map and Phase 3 AI usage log entry</name>
<files>docs/phase3-evidence.md, docs/AI_USAGE_LOG.md</files>
<action>From repository root run the full regression command `npm test` once (pretest builds frontend and backend Vitest runs; do not mask failures). Record the real Node/OS runtime, actual test file/test pass counts and duration summary; if any test fails, stop this task as incomplete and report the failure without writing success claims. Verify plan 13 report files, plan 14 bonus evidence, docs/evaluator-contract.md and docs/gemini-smoke.md exist and are consistent with recorded results. Write docs/phase3-evidence.md in sanitized form containing: (1) an explicit requirement traceability table covering all 27 Phase 3 requirement IDs (REQ-CONV-01..06, REQ-AI-01..05, REQ-POLICY-01..05, REQ-WB-08, REQ-AUTH-05, REQ-SAFE-02..04, REQ-EVAL-03..04, REQ-ENG-06, REQ-GTH-02, REQ-BON-01..02) mapped to plans, named test suites and real evidence/report links; (2) an AC1–AC14 checklist against ROADMAP lines 185–198 with concise status and evidence links; (3) actual full-regression and focused-suite summaries; (4) replay report summary with exact denominators (300/499/21/11/799 and slices), strict privacy-gate separation, public hybrid result or N/A, cost/latency honesty and gold-isolation reference; (5) bonus B2/B3 summary and citations to plans 13/14 and Phase 2 smoke; (6) evaluator contract and redacted local HTTP/no-session evidence summary (real test or harness capture, no keys/cookies/body raw); (7) Gemini smoke/privacy-policy confirmation status from docs/gemini-smoke.md and DECISIONS; (8) explicit limitations: no live unserviceable-PIN write test, Phase 2 live read only valid PIN, public hybrid may be N/A if key unavailable, deterministic TMS network latency gap N/A, paid-equivalent cost N/A without pricing assumptions, Phase 4 UI/console/browser review not built, owner review pending and independent `/verify 3` pending. Append a dated Phase 3 entry to docs/AI_USAGE_LOG.md using the existing Future Phase Entry Format: record actual AI tools/models used in this repository (sanitized, no private conversation text), scope, sanitized references, artifacts, human confirmations already recorded (privacy gate, Gemini smoke), corrections if any, privacy/security checks, real test/evidence links and limitations/unverified items. Never include raw pilot turns, gold, keys, credentials, connection strings, private prompts or fake results.
Steps: 1. Run full regression and capture sanitized output. 2. Write traceability/evidence/limitations document. 3. Append sanitized AI usage log entry and cross-check links.
AVOID: copying raw test stdout containing sensitive values, claiming pass before seeing runner output, overstating live unserviceable PIN/hybrid/UI coverage, or inventing evidence.
USE: actual command output and existing report/evidence files because independent verification and owner review depend on truthful, linked records.</action>
<verify>npm test</verify>
<done>Full regression passes with real captured output; docs/phase3-evidence.md maps all 27 requirements and AC1–AC14 with accurate limitations; docs/AI_USAGE_LOG.md has a dated sanitized Phase 3 entry.</done>
</task>
<task type="checkpoint:human-verify">
<name>Owner manual review of multilingual, replay, privacy and evaluator evidence</name>
<files>docs/phase3-evidence.md, docs/AI_USAGE_LOG.md</files>
<action>STOP for owner review. Present only sanitized artifacts/links and the checklist below; do not mark approved or complete before the owner responds. Owner reviews: (a) docs/phase3-bonus-evidence.md and recorded native Devanagari/Tamil transcript/test outputs across greetings, capture/confirmation, corrections, safety/STOP and exits for legible native script rendering, correct language switching, tone and truthful wording (B3; manual review and any screenshots/notes recorded honestly); (b) docs/phase3-eval-report.md/.json for exact 300/499/21/11/799 denominators, language/reason/outcome/field/day-offset counts, zero safety violations, gold isolation, zero official Gemini attempts, separate public deterministic/hybrid coverage with gemini_attempt_rate/privacy_bypass_rate/fallback metrics, N/A or live hybrid result, actual zero charge versus N/A paid equivalent and deterministic network-latency gap; (c) docs/evaluator-contract.md plus redacted evaluator request/response evidence for exact paths/shapes, turn-scoped arrays, session/cookie independence, truthful error statuses and no secret/body logging; label local-harness evidence if no deployed URL curl was performed; (d) docs/gemini-smoke.md and DECISIONS recording strict privacy-gate confirmation, sanitized synthetic smoke result or provider limitation, and no official pilot turns sent to Gemini; (e) docs/phase3-evidence.md limitations and AI log entry. After the owner actually responds, append only the observed review date, reviewer designation (no secrets/PII), checklist pass/gap outcomes, requested fixes or explicit approval, and remaining limitations to docs/phase3-evidence.md and the Human review/approvals field of docs/AI_USAGE_LOG.md. If the owner finds gaps, record them and leave status pending; do not fabricate approval or start `/verify 3`. Do not edit source, tests or plans. This checkpoint ends the plan; the next authorized command is `/verify 3`.
Steps: 1. Pause and hand the sanitized checklist/artifacts to the owner. 2. Record the owner's actual outcome or pending gaps. 3. Leave phase review/verification pending for the next gate.
AVOID: self-approving, inventing screenshots/manual review, claiming deployed evaluator curl if not run, or modifying implementation to hide limitations.
USE: the owner's actual checklist response and the records written, because Phase 3 closes only through honest human review plus later independent verification.</action>
<verify>node -e "const fs=require('fs'); const files=['docs/phase3-evidence.md','docs/phase3-bonus-evidence.md','docs/phase3-eval-report.md','docs/phase3-eval-report.json','docs/gemini-smoke.md','docs/evaluator-contract.md','docs/AI_USAGE_LOG.md']; for (const f of files) console.log(f, fs.statSync(f).size); console.log('report keys', Object.keys(JSON.parse(fs.readFileSync('docs/phase3-eval-report.json','utf8'))).join(','));"</verify>
<done>Owner checklist outcome (approval or explicit gaps) is recorded truthfully in docs/phase3-evidence.md and docs/AI_USAGE_LOG.md; no fabricated approval, no source changes, and phase remains pending independent `/verify 3`.</done>
</task>
## Must-Haves
- [ ] All 27 requirements and AC1–AC14 are mapped to real tests/reports in docs/phase3-evidence.md with honest limitations.
- [ ] docs/AI_USAGE_LOG.md contains a sanitized dated Phase 3 entry with actual tools/models and evidence.
- [ ] Owner manual review recorded only after real response; gaps remain pending; no secrets/PII/raw pilot/gold content.
- [ ] Plan ends at checkpoint; next command `/verify 3`, no automatic phase completion.
## Success Criteria
- [ ] Full regression passes with real output; evidence and AI log are sanitized and consistent; owner-review outcome is accurately recorded or explicitly pending.
