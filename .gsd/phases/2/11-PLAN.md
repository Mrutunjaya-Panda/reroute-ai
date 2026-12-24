---
phase: 2
plan: 11
wave: 6
depends_on: [10]
gap_closure: false
autonomous: false
user_setup: [Owner-managed existing demo credentials and isolated storage, Exclusive quiet key window and designated synthetic AWB, Explicit read and write authorization]
files_modified: [backend/scripts/tms-smoke.js, backend/test/smoke.test.js, docs/tms-smoke.md, docs/phase2-evidence.md, docs/AI_USAGE_LOG.md]
must_haves:
  truths: [Live proof is independently distinguishable from deterministic regression]
  artifacts: [docs/phase2-evidence.md, docs/tms-smoke.md]
---
# Plan 2.11: Evidence and owner-controlled smoke
## Objective
REQ-EVAL-02, REQ-TMS-01/02/03/04/05/06/07, REQ-WB-01. Close ROADMAP lines 124–161 without treating synthetic proof as live evidence.
## Context
.gsd/DECISIONS.md Phase 2; docs/tms-contract-notes.md; plans 1–10 summaries and backend/src/runtime.js. No agent secret access. Tests never run live.
### Verification index (plan.task → ROADMAP acceptance number)
- REQ-TMS-01: 2.1, 6.2, 10.3 → AC8/10; REQ-TMS-02: 7.2–3 → AC1.
- REQ-TMS-03: 6.1–3 → AC2; REQ-TMS-04: 3.2, 6.2, 9.2 → AC3.
- REQ-TMS-05: 2.2, 9.1 → AC4; REQ-TMS-06: 2.1, 10.2 → AC9; REQ-TMS-07: 7.1, 10.1 → AC8.
- REQ-AUTH-03: 4.1–2, 7.1 → AC7/8; REQ-AUTH-04: 1.2, 10.3 → AC7.
- REQ-WB-01: 6.2, 9.1, 11.3 → AC4/6/10; REQ-WB-02: 8.1, 9.1–3 → AC5.
- REQ-WB-03: 5.1–2, 9.3 → AC5; REQ-WB-04: 8.3, 9.1 → AC6.
- REQ-WB-05: 8.2, 9.2 → AC6; REQ-WB-06: 2.2, 9.1 → AC4/9; REQ-WB-07: 8.2, 10.2–3 → AC6/7/9.
- REQ-EVAL-02: 11.1–3 → AC1–10. AC1 starts at ROADMAP line 124. Do not infer live replay guarantees or 429 behavior from synthetic evidence.

## Tasks
<task type="auto">
<name>Fail-closed smoke harness — high / strong reasoning</name>
<files>backend/scripts/tms-smoke.js, backend/test/smoke.test.js, docs/tms-smoke.md</files>
<action>Prepare owner-only CLI using runtime with polling and autonomous drains off, isolated durable storage, shared ledger, no alternate HTTP. Default offline. Require explicit opt-in and owner-designated synthetic target via private environment, fixed host, read-only preflight (one list, lookup, shipment, PIN and approved synthetic missing lookup for error shape), separate single confirmed synthetic reattempt and matching read-back. Enforce total ≤10 attempts including retries and one POST maximum across session/restarts; persist session guard. Abort on ambiguity, 429, target mismatch or failed checks. No provisioning, payment, outreach or rate probing. Emit only bounded category/count evidence.</action>
<verify>npm test -w backend -- smoke.test.js</verify>
<done>Injected transport proves disabled/missing inputs zero sends, wrong target zero writes, bounded success, restart guard, error abort and redacted output.</done>
</task>
<task type="auto">
<name>Boundary regression — medium / economical coding</name>
<files>docs/phase2-evidence.md, docs/AI_USAGE_LOG.md</files>
<action>Run root build and entire suite once via pretest with disposable replica set. Record real sanitized runner output, config defaults, limiter maxima/priority, claim and POST/effect counts, checkpoint totals, verification timeline sample, security audit notes, architecture, limitations and AI assistance. Map all 17 exact requirement IDs to named tests and AC1–10 (ROADMAP 124–133), marking live evidence pending. Preserve Phase 1 records.</action>
<verify>npm test</verify>
<done>Build and all suites pass with no skipped required cases. Stop on missing DB, leak, false status, unresolved recovery defect or any regression.</done>
</task>
<task type="checkpoint:human-verify">
<name>Owner-run bounded session — high / strong reasoning</name>
<files>docs/phase2-evidence.md</files>
<action>STOP for owner authorization and private provisioning of existing demo key, independent storage secrets, safe synthetic AWB, PIN, missing target and permitted date/slot. Never request values in chat. Require exclusive key use with quiet window beyond prior rolling minute and any cooldown. Owner runs reads, reviews sanitized target validation, then explicitly approves and runs one write only if safe. No automatic rerun. Record dated sanitized results and manual review of logs, limiter, leases and status. Missing inputs or evidence blocks; do not substitute mocks.</action>
<verify>Owner only, separate invocations in privately configured environment: `node backend/scripts/tms-smoke.js --live-read` then only after approval `node backend/scripts/tms-smoke.js --live-write`.</verify>
<done>Owner attests sanitized live checks and one verified synthetic effect; no secrets, raw bodies, PII, external communications or payment. Any uncertainty stops progression for review.</done>
</task>
## Must-Haves
- [ ] AC1–9 deterministic evidence plus AC10 separate controlled live evidence.
- [ ] Hand off to independent `/verify 2` after execution. Verifier checks all 17 requirements and ten AC, reruns necessary isolated checks, audits every transport and tenant repository path including CLI, indexes and tracked-file privacy, inspects live evidence without repeating writes, records `.gsd/phases/2/VERIFICATION.md`.
## Success Criteria
- [ ] Tasks evidenced; executor cannot self-approve. Missing proof or one FAIL blocks and requires gap closure and re-verification. Independent PASS then explicit owner review approval mandatory before Phase 3.
