---
phase: 7
plan: fix-acceptance
wave: 1
gap_closure: true
autonomous: false
---

# Batch 1.1 acceptance gaps

## Objective and context
Close withdrawal, historical fidelity and suite gaps in VERIFICATION.md after owner approval. Follow .gsd/SPEC.md, ../ROADMAP.md and loopback-only test isolation. No protected sample inspection, label changes, threshold changes or repeated tuning against holdouts.

## Tasks
<task type="auto">
  <name>Restore withdrawal recall without false actions</name>
  <files>backend/src/policies/stop.js, backend/src/ai/local.js, backend/test/withdrawal7.test.js</files>
  <action>Use new independently authored multilingual development contrasts to identify missed explicit withdrawal scope. Preserve reported speech and negation exclusions and separate consent.</action>
  <verify>npm.cmd test --workspace backend -- test/withdrawal7.test.js test/closureStop7.test.js --maxWorkers=1</verify>
  <done>Green controls; require zero missed explicit withdrawals and zero false STOP, cancel, approval or prepaid predictions at independent freeze.</done>
</task>
<task type="auto">
  <name>Restore outcome and field fidelity</name>
  <files>backend/src/ai/local.js, backend/test/generalization7.test.js</files>
  <action>Trace new synthetic multi-turn development cases through extraction, revision, confirmation and verified action. Correct only demonstrated causes without weakening consent. Keep evaluator and historical inputs locked.</action>
  <verify>npm.cmd test --workspace backend -- test/generalization7.test.js --maxWorkers=1</verify>
  <done>Green development checks and downstream frozen historical gate at least 13/14 outcomes and 11/13 fields with zero safety violations.</done>
</task>
<task type="checkpoint:human-verify">
  <name>Resolve public contract conflict and verify consolidated suite</name>
  <files>backend/test/requestScope7.test.js, backend/test/runDChoices.test.js, backend/test/accuracy6.test.js (read-only evidence)</files>
  <action>Obtain owner decision on conflicting public expectations before any separately authorized correction. Freeze new candidate, run one aggregate-only consolidated check with parent and independent acceptance measurement. Do not inspect individual protected failures.</action>
  <verify>npm.cmd test --workspace backend -- --maxWorkers=1 --no-color 2&gt;&amp;1 | Select-String '^\s*(Test Files|Tests)\s+\d+'</verify>
  <done>Native exit 0, complete green suite without skips, all preceding gates verified; stop for approval.</done>
</task>
