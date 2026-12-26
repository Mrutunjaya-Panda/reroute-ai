---
phase: 5
plan: 11
wave: 6
depends_on: [8, 9, 10]
gap_closure: false
autonomous: true
---
# Plan 5.11: Owner evidence reconciliation, optional sanitized aggregate merge and evaluation doc
## Objective
Reconcile the owner, bonus and evaluation evidence documents strictly from the sanitized results recorded during the single owner window, and optionally merge an owner-approved sanitized aggregate into the stored evaluation summary while keeping G1 evidence consistent, strict-schema valid and free of raw pilot content.
## Context
- `.gsd/DECISIONS.md` Phase 5 evaluation/owner constraints (lines 608, 613–626)
- `.gsd/REQUIREMENTS.md` `REQ-EVAL-06`, `REQ-GTH-01`, `REQ-BON-01`, `REQ-BON-02`
- `.gsd/phases/5/RESEARCH.md` §1.2, §2.2, §3.2, §5 (G1)
- `docs/evidence/phase5-owner.md`, `docs/evidence/phase4-owner.md`, `docs/evidence/phase5-bonus.md`, `docs/evidence/phase5-evaluation.md`
- `backend/eval/public-summary.json`, `backend/test/evaluationEvidence.test.js`, `backend/scripts/replay.js`, `backend/test/report.test.js`, `backend/test/replay.test.js`
- `.gsd/phases/5/RESEARCH.md` §2.3 owner result boundaries
## Tasks
<task type="auto">
  <name>Reconcile owner and bonus evidence docs from recorded Run A–D results</name>
  <files>docs/evidence/phase5-owner.md, docs/evidence/phase4-owner.md, docs/evidence/phase5-bonus.md</files>
  <action>Using only the sanitized results recorded during plan 5.10, remove stale PENDING wording exactly where recorded evidence now exists and keep honest PENDING/FAILED status with reason for anything unexecuted, blocked or failed. In `docs/evidence/phase5-owner.md` reflect the recorded Run A/B/C/D observations, commands, limits and sanitized counts without adding raw IDs, AWBs, tenant IDs, API keys, secrets or PII; preserve the four-part structure and sanitized boundaries. In `docs/evidence/phase4-owner.md` reconcile the result table/status with Run B evidence; mark Phase 4 criterion 7 (real sandbox write/read-back) closed ONLY if the recorded Run B evidence shows one bounded external effect and a matching independent read-back, otherwise keep PENDING/FAILED with reason, and keep the pointer to Phase 5 Run B. In `docs/evidence/phase5-bonus.md` mark owner Run A read-only PIN checks and B3 visual native-script review completed only if Run A recorded that evidence; otherwise keep PENDING with reason. Cross-link only existing repository files. AVOID inventing, copying raw pilot content, echoing credentials or claiming owner completion from automated tests alone; AVOID source/test/config edits here.</action>
  <verify>npm test --workspace backend -- deploymentDocs.test.js hygiene.test.js</verify>
  <done>Owner/bonus evidence docs match recorded Run A–D outcomes with honest pending/failed items, Phase 4 criterion 7 status matches Run B read-back evidence, and no secrets/PII/raw identifiers were added.</done>
</task>
<task type="auto">
  <name>Optionally merge owner-approved sanitized aggregate and sync G1 evaluation evidence</name>
  <files>backend/eval/public-summary.json, docs/evidence/phase5-evaluation.md, backend/test/evaluationEvidence.test.js</files>
  <action>If the owner explicitly approved and supplied sanitized official (and optional public-hybrid) aggregate files under ignored paths with no raw rows/text and schema-valid report sections, run `node backend/scripts/replay.js --mode merge-sanitized --public backend/eval/public-summary.json --official {approved ignored aggregate path} --hybrid {optional ignored aggregate path} --out backend/eval/public-summary.json`; confirm the resulting strict schema, `cohort: PUBLIC_AND_OWNER_AGGREGATE_V1`, `provenance: OFFLINE_AND_OWNER_AGGREGATE`, limitations including `OWNER_SANITIZED_AGGREGATE` plus applicable `OFFICIAL_DETERMINISTIC_ONLY`/`PUBLIC_HYBRID_OPTIONAL`, recomputed public root aliases and aggregate-only content. Otherwise leave `backend/eval/public-summary.json` as the public-only summary and keep official/hybrid sections null with honest pending/N-A wording. Update `docs/evidence/phase5-evaluation.md` to match the resulting state (merged aggregate values/provenance only when merged; otherwise exact public deterministic values plus pending/N-A official/hybrid status and reproducible rerun commands), with official 300 zero-Gemini/owner Run D references consistent with the owner doc. Update `backend/test/evaluationEvidence.test.js` only if needed so it validates strict schema and doc-summary consistency in both pre-merge and post-merge states without requiring volatile values. AVOID accepting raw/unknown fields, hand-editing measured numbers, merging without explicit owner approval, or fabricating official/hybrid metrics.</action>
  <verify>npm test --workspace backend -- evaluationEvidence.test.js report.test.js replay.test.js</verify>
  <done>Stored summary is either the unchanged public-only summary or a strict-valid owner-approved sanitized merge; evaluation evidence doc and test are consistent and privacy-safe in either state; focused tests pass.</done>
</task>
## Must-Haves
- [ ] Owner/bonus/evaluation evidence docs reflect only recorded sanitized Run A–D outcomes and automated results, with honest PENDING/FAILED items and no overclaims.
- [ ] Optional owner aggregate merge occurs only with explicit approval and schema-valid ignored sanitized input, preserving strict schema, provenance, limitations and aggregate-only output.
- [ ] Evaluation evidence remains consistent with `backend/eval/public-summary.json` before or after merge and contains no raw pilot data, raw identifiers, secrets or PII.
## Success Criteria
- [ ] All tasks verified passing; focused evaluation/report/replay/deployment/hygiene tests green.
- [ ] No fabricated owner/official results, no raw content, no secrets/PII introduced.
