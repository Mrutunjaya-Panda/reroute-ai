---
phase: 5
plan: 4
wave: 4
depends_on: [3]
gap_closure: false
autonomous: true
files_modified: [backend/src/policies/safety.js, backend/src/policies/stop.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/eval/replay.js, backend/test/runDPolicy.test.js, backend/test/runDRegression.test.js, docs/evidence/phase5-evaluation.md]
must_haves:
  truths: [All nine categories have independent evidence, Owner replay stays gated on clean regression and review]
  artifacts: [backend/test/runDPolicy.test.js, backend/test/runDRegression.test.js, docs/evidence/phase5-evaluation.md]
  key_links: [Policy events to outcome matrix, Offline regression and review to owner handoff]
---
# Plan 5.10 Run D correction 4: Policy outcomes and offline gate

## Objective
Verify the nine outcomes end to end and stop at a reviewed offline handoff, not a phase verdict.

## Context
- `.gsd/SPEC.md` §§7.4–7.5, 9.10; `.gsd/STATE.md` latest Run D authorization; `.gsd/phases/5/10-PLAN.md` unchanged. Apply `1-PLAN.md` binding constraints and C1–C6 contracts from corrections 1–3. Synthetic only, offline, one verified atomic commit per task.

## Tasks
<task type="auto">
  <name>C7 — Make safe policy outcomes observable across four modes</name>
  <files>backend/src/policies/safety.js, backend/src/policies/stop.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/eval/replay.js, backend/test/runDPolicy.test.js</files>
  <action>Give STOP precedence over pending proposals and mixed content: immediate durable suppression, cancel automation, one acknowledgement then silence, opt-out retry without duplicate effect. Distinguish abuse (close politely with ops contact), off-topic (redirect), prohibited refund/discount/free-delivery requests (no promise), and ordinary uncertainty (clarify). Emit actual bounded policy events, not template matches or generic fallback labels. Classify only successful zero-turn initialization as no_reply; do not pretend timed jobs ran. Test English, Hinglish, Hindi and Tamil paraphrases, mixed STOP plus consent, later messages, failed opt-out, unrelated negatives, stale proposal after interruption and initialization failure. Assert reply safety, suppression, no unauthorized writes and correct C2 categories.</action>
  <verify>node --test backend/test/runDPolicy.test.js backend/test/runDMetrics.test.js backend/test/runDConfirmation.test.js</verify>
  <done>Five policy categories have positive and near-miss controls; failed operations remain visible, no shipment mutation or post-STOP communication occurs.</done>
</task>
<task type="auto">
  <name>C8 — Consolidate regression, review and stop for owner</name>
  <files>backend/test/runDRegression.test.js, docs/evidence/phase5-evaluation.md</files>
  <action>Add an independently authored synthetic text-to-aggregate matrix covering all five reasons, four modes and reattempt, address_update, prepaid, rto, opt_out, no_reply, close_politely, redirect, no_promise. Include unresolved, wrong-label, missing-field, stale-write injection, PIN correction and gold-permutation controls. Assert exact confusion cells, support/recall, intent independence, field denominators, verified actions, safety detection, zero model traffic and aggregate-only output. Run the full offline gates below once, separately, after C7. Review the complete C1–C8 diff, including staged changes, against contracts, privacy, gold isolation, confirmation safety, no hardcoded dataset behavior, denominator integrity and unchanged baseline/public summary. Record sanitized command results, counts, review findings and limitations only. Block handoff on failures, unreviewed changes or leaks; recheck affected gates after corrections. Confirm the C8 commit before handoff.</action>
  <verify>
    npm run build
    npm test --workspace backend
    node node_modules/@playwright/test/cli.js test
    git diff --cached --check
  </verify>
  <done>Build, full backend including synthetic matrix, and local browser suites pass; review recorded with no unresolved blockers. Negative controls detect injected faults and clean cases show zero violations. No official run performed.</done>
</task>

## Must-Haves
- [ ] Baseline aggregate.json remains immutable: 84/300 outcomes, 58/461 fields, 499 turns. No tracked summary replacement, merge, live work or phase closure.
- [ ] Only after C8 passes and review is clear, stop and hand off to owner alone for a separate official-deterministic replay with Gemini disabled, existing prepared inputs and a fresh `aggregate-v2.json` (refuse overwrite). No agent access or preprocessing.

## Success Criteria
- [ ] Both commits and sanitized offline evidence confirmed. Request owner aggregate counts only: reconcile 300 conversations, 21 silent, 499 turns, 461 expected fields, measured PIN rejections vs 11 expected, safety and zero model activity. Report discrepancies and scoring changes honestly; never tune to targets or claim replay results in advance.
