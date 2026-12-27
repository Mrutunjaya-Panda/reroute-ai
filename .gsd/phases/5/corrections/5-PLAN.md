---
phase: 5
plan: 5
wave: 5
depends_on: [4]
gap_closure: false
autonomous: true
files_modified: [backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/src/conversation/state.js, backend/eval/replay.js, backend/test/runDConsent.test.js, backend/test/runDSchedule.test.js, backend/test/runDAddress.test.js]
must_haves:
  truths: [Only explicit current consent authorizes dispatch, Validated fields survive later turns and match independent TMS readback]
  artifacts: [backend/test/runDConsent.test.js, backend/test/runDSchedule.test.js, backend/test/runDAddress.test.js]
---
# Plan 5.10 Run D correction 5: Offline v3 follow-up

## Objective
Distinguish missed consent from counter errors, then fix demonstrated schedule and address loss.

## Context
`.gsd/SPEC.md` §§7.4–7.5, 9.10; corrections 1–4. Owner reports 0 recognized, 0 approved, 126 invalidations (89 schedule), 89 prefix rejections and missing address components. These are clues, not targets or proof of cause.

## Tasks
<task type="auto">
  <name>C9 — Trace and repair whole-turn consent</name>
  <files>backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/eval/replay.js, backend/test/runDConsent.test.js</files>
  <action>Preserve and integrate both uncommitted local.js and runDConsent.test.js edits. Compare identical synthetic proposal → reply → readback cases against isolated e4af200 source and current code without resetting the workspace. Reconcile bounded aggregate recognition, prefix rejection, invalidation reason and approval counters with actual transitions, dispatch and independent fake-TMS state. Fix only reproduced gaps. Accept explicit whole-turn assent including natural polite English, Hinglish, Hindi and Tamil after a complete current proposal. STOP wins; corrections supersede and require fresh confirmation. Reject prefix-only matches, questions, conditions, negation and stale consent.</action>
  <verify>npm test --workspace backend -- test/runDConsent.test.js test/runDConfirmation.test.js test/runDMetrics.test.js test/runDPolicy.test.js</verify>
  <done>Before/after differences documented as counts only. Each valid case produces one approved, verified action; negative controls produce zero shipment writes. Mismatched readback never counts as success.</done>
</task>
<task type="auto">
  <name>C10 — Preserve evidenced fields through TMS verification</name>
  <files>backend/src/ai/local.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/test/runDSchedule.test.js, backend/test/runDAddress.test.js</files>
  <action>After C9, reproduce loss with frozen-clock synthetic split turns and corrections. Trace date/slot and house, line1, landmark, city and PIN through extraction, normalization, persisted draft reload, proposal, confirmed payload and independent readback. Fix only proven losses within the existing TMS contract. Retain compatible values, invalidate stale consent and PIN evidence, revalidate serviceability and clarify missing or ambiguous details rather than inventing fields. Run focused tests first, then the three consolidated gates once, separately.</action>
  <verify>
    npm test --workspace backend -- test/runDSchedule.test.js test/runDAddress.test.js test/runDConsent.test.js
    npm run build
    npm test --workspace backend
    node node_modules/@playwright/test/cli.js test
  </verify>
  <done>Corrected values survive reload and match verified state exactly; incomplete, conflicting or unserviceable cases cannot dispatch. All gates pass.</done>
</task>

## Must-Haves
- [ ] Synthetic offline only. No private environment/data, official inputs or labels, live services, deployment or push. Preserve strict scoring, denominators, privacy, gold isolation and all baselines.

## Success Criteria
- [ ] Both tasks verified in order; report sanitized counts and limitations only. Stop at owner handoff without claiming official improvement.
