---
phase: 7
plan: fix-1-withdrawal-policy
wave: 5
depends_on: [fix-1-withdrawal]
gap_closure: true
autonomous: true
plan_checker: PASSED
type: tdd
files_modified:
  - backend/src/policies/stop.js
  - backend/src/policies/utterance.js
  - .gsd/phases/7/fix-1-withdrawal-policy-SUMMARY.md
must_haves:
  truths: [All confirmed STOP defects corrected without false suppression or unsafe writes]
  artifacts: [backend/src/policies/stop.js, .gsd/phases/7/fix-1-withdrawal-policy-SUMMARY.md]
---

# Batch 1: correct confirmed withdrawal defects

## Objective
Autonomously fix all confirmed Batch 1 STOP recognition defects, including false positives. No Batch 2 or release.

## Context
Read SPEC §7 and `.gsd/phases/7/fix-1-withdrawal-SUMMARY.md`. Start with `git status -sb` on `feat/accuracy-v2` only. Use process TEMP/TMP `D:\DevCache\temp`, npm cache `D:\DevCache\npm`. Offline development only. No research, holdout access, private data, installs, live services, test/fixture edits, evaluator, state, dispatch or provider changes. Route confirmed out-of-file STOP defects to parent for a separate scoped Batch 1 plan; keep gate open.

## Tasks

<task type="auto">
  <name>Repair all reproduced recognition failures</name>
  <files>backend/src/policies/stop.js, backend/src/policies/utterance.js</files>
  <action>Before editing compare the test blob to the recorded freeze and reproduce RED. Stop on drift. Fix each demonstrated boundary in stop.js and only where needed utterance.js. Bind explicit withdrawal meaning to contact, direction, speaker and recipient across channel modifiers and word orders. Preserve Unicode, clauses, negation, quotes and STOP precedence. No fuzzy, similarity or model authority, fixture literals or broad keyword triggers: these can suppress legitimate requests.</action>
  <verify>
    git hash-object backend/test/withdrawal7.test.js
    npm.cmd test --workspace backend -- withdrawal7.test.js --maxWorkers=1
  </verify>
  <done>Frozen blob unchanged. All direct and orchestrated cases pass, including pending-action interruption, single opt-out and acknowledgement, subsequent silence and zero false suppression, cancellation or approval.</done>
</task>

<task type="auto">
  <name>Verify regressions and freeze the candidate for independent review</name>
  <files>.gsd/phases/7/fix-1-withdrawal-policy-SUMMARY.md</files>
  <action>Record actual focused results, frozen test blob comparison, source commit and defect-to-check mapping. Do not alter thresholds or cases to obtain green. Hand the unchanged candidate to the parent only after all checks pass.</action>
  <verify>
    git hash-object backend/test/withdrawal7.test.js
    npm.cmd test --workspace backend -- withdrawal7.test.js understanding7 runDIntent hybridPolicy policy-stop policy6 runDConsent --maxWorkers=1
    node backend/test/support/understanding7.js
    git rev-parse HEAD
  </verify>
  <done>Unchanged tests, focused suite green, frozen 112/112 with zero unsafe; candidate identified and evidence recorded.</done>
</task>

## Must-Haves
- [ ] Parent confirms consolidated suite green. After freeze only independent reviewer runs `node .gsd/phases/7/measure.mjs` and `node .gsd/phases/7/measure.mjs --blind` once each. Aggregates only: A 5/5 and B 4/4 withdrawals, zero false withdrawal, cancellation or confirmation predictions.

## Success Criteria
- [ ] Independent verification required for closure. Any miss keeps gate open; no iteration against holdouts.
