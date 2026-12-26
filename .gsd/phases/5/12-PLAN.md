---
phase: 5
plan: 12
wave: 7
depends_on: [11]
gap_closure: false
autonomous: true
---
# Plan 5.12: GSD and public documentation status reconciliation
## Objective
Reconcile the GSD roadmap/requirements/state documents and public deployment documentation strictly from recorded evidence, fix stale Phase 3 Pending rows, document deployment truth constraints such as replenishment-off and disabled optional scheduler, and make static docs tests evidence-driven rather than dependent on permanent PENDING wording.
## Context
- `.gsd/DECISIONS.md` Phase 5 constraints (lines 605–626)
- `.gsd/phases/5/RESEARCH.md` §1.2, §2, §5
- `.gsd/ROADMAP.md` Phase 3/4/5 status and cross-phase summary; `.gsd/REQUIREMENTS.md` stale Phase 3 rows, Phase 4 carry-over, Phase 5 requirements and `REQ-BON-03`; `.gsd/STATE.md`
- `README.md`, `docs/runbook.md`, `docs/phase4-platform.md`, `docs/phase3-bonus-evidence.md`
- `docs/evidence/phase4-owner.md`, `docs/evidence/phase5-owner.md`, `docs/evidence/phase5-bonus.md`, `docs/evidence/phase5-evaluation.md`, `docs/evidence/phase4-index.md`
- `backend/test/docs.test.js`, `backend/test/deploymentDocs.test.js`, `backend/test/hygiene.test.js`
## Tasks
<task type="auto">
  <name>Refresh public deployment docs and make docs/deployment tests evidence-driven</name>
  <files>README.md, docs/runbook.md, docs/phase4-platform.md, docs/phase3-bonus-evidence.md, backend/test/docs.test.js, backend/test/deploymentDocs.test.js</files>
  <action>Refresh `README.md`, `docs/runbook.md`, `docs/phase4-platform.md` and `docs/phase3-bonus-evidence.md` using only recorded evidence: summarize sanitized owner Run A–D results by linking the evidence docs, remove stale status wording that contradicts recorded results, keep Phase 5 final verification status honestly pending until the plan 5.14 verdict (never claim final PASS before `VERIFICATION.md`), keep `REQ-BON-03` Deferred pending plan 5.15, and preserve existing setup/demo/auth-limitation/repo/Render URL information and links. State explicitly that replenishment is OFF by default and not env-configurable, the optional Cloudflare scheduler is not deployed/disabled and is never a correctness dependency or artificial keep-alive unless recorded compatibility evidence exists, `/fixture/reset` is loopback test-only, and Render free-tier/Atlas/secret boundaries remain unchanged. Update `backend/test/docs.test.js` and `backend/test/deploymentDocs.test.js` so assertions are post-owner/post-verdict safe: allow owner checklist rows to be `Pending`/`PENDING` or filled with sanitized recorded results; allow walkthrough/rehearsal/Phase 4 owner status to reflect recorded results; require proof that Phase 5 final PASS is not claimed unless `.gsd/phases/5/VERIFICATION.md` records PASS; add/maintain checks for Cloudflare scheduler wording, replenishment off/not env-exposed, loopback-only reset, relative-link resolution, secret/PII markers and `REQ-BON-03` non-implemented status without requiring volatile counts/dates. AVOID forcing permanent PENDING wording, dead links, fabricated numbers or secrets/PII.</action>
  <verify>npm test --workspace backend -- docs.test.js deploymentDocs.test.js hygiene.test.js</verify>
  <done>Public deployment docs reflect recorded evidence honestly with scheduler/replenishment/reset truth and valid links; docs/deployment tests pass before and after owner results/final verdict and reject overclaim, dead links, stale wording and secrets/PII.</done>
</task>
<task type="auto">
  <name>Reconcile GSD roadmap, requirements and state and add status-consistency checks</name>
  <files>.gsd/ROADMAP.md, .gsd/REQUIREMENTS.md, .gsd/STATE.md, backend/test/docs.test.js, backend/test/deploymentDocs.test.js</files>
  <action>Using only recorded evidence (never speculation or fabricated counts): fix stale Phase 3 `Pending` rows in `.gsd/REQUIREMENTS.md` (for example `REQ-CONV-01..06`, `REQ-AI-01..05`, `REQ-POLICY-01..05`, `REQ-WB-08`, `REQ-AUTH-05`, `REQ-SAFE-02..04`, `REQ-EVAL-03/04`, `REQ-ENG-06`, `REQ-GTH-02`, `REQ-BON-01/02`) to the status evidenced by ROADMAP Phase 3 PASS/verification records; update Phase 4 carry-over rows only as supported by Run A/Run B and `docs/evidence/phase4-owner.md` (close live/criterion-7 gates only with sufficient matching evidence, otherwise keep honest pending/failed with reason); update Phase 5 requirement rows from completed plan evidence and recorded owner Run A–D results, but do NOT mark Phase 5 final PASS or check final acceptance before the independent verdict in plan 5.14; keep `REQ-BON-03` Deferred pending plan 5.15 (never implemented/complete). Correct `.gsd/ROADMAP.md` frontmatter/header/date/progress summary and `.gsd/STATE.md` current position/blockers/next step to match recorded evidence, dates and phase counts without overclaiming. Extend the tests in `backend/test/docs.test.js` and `backend/test/deploymentDocs.test.js` to verify stale Phase 3 Pending rows are fixed for the evidenced requirements, Phase 4 closure matches owner evidence, Phase 5 final PASS is allowed only when `.gsd/phases/5/VERIFICATION.md` records PASS, and `REQ-BON-03` is Deferred unless the later owner decision record exists while never marked implemented; keep checks flexible for the plan 5.14 verdict update. AVOID marking Phase 5 complete early, inventing test counts, changing source/config/dependencies or editing `.gsd/SPEC.md`.</action>
  <verify>npm test --workspace backend -- docs.test.js deploymentDocs.test.js hygiene.test.js</verify>
  <done>ROADMAP/REQUIREMENTS/STATE are consistent with recorded evidence only; stale Phase 3 Pending rows fixed; Phase 4 closure honest; Phase 5 not final PASS before verdict; B1 Deferred; tests pass both before and after final verdict status updates.</done>
</task>
## Must-Haves
- [ ] GSD ROADMAP/REQUIREMENTS/STATE and public docs are reconciled strictly from recorded evidence, including stale Phase 3 Pending rows, honest Phase 4 closure and non-premature Phase 5/B1 status.
- [ ] Required deployment truth is preserved in docs/tests: replenishment off/not env-configurable, optional Cloudflare scheduler disabled/not a correctness dependency or keep-alive, loopback-only reset, Render/Atlas/repo/free-tier boundaries, no secrets/PII/raw data.
- [ ] Static docs/deployment tests validate evidence-consistent truth invariants without demanding permanent PENDING wording or volatile counts.
## Success Criteria
- [ ] All tasks verified passing; focused docs/deployment/hygiene tests green.
- [ ] No overclaim, dead links, fabricated results, secrets or PII introduced.
