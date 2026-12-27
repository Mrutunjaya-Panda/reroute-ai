---
phase: 6
plan: 2
wave: 2
depends_on: [1]
gap_closure: false
must_haves:
  truths: [Red tests precede fixes, Comparable synthetic deltas, Safety and reliability preserved]
  artifacts: [backend/test/policy6.test.js, docs/evidence/phase6-decision.md]
---
# Plan 6.2: Correct demonstrated policy misses and gate release
## Objective
Recommend a candidate only if frozen evidence supports improvement without regression.
## Context
Read docs/evidence/phase6-baseline.md and backend/eval/replay.js. Root commands, offline synthetic only. No private files, pilot/gold, live operations, commits, scorer or fixture edits.
## Tasks
<task type="auto">
<name>Reproduce the highest-impact eligible miss</name>
<files>backend/test/policy6.test.js</files>
<action>Use fresh development examples for the leading confirmed policy bucket. Assert real state, action and writes with positive, ambiguous and stale-confirmation controls. Exclude holdout and projection-only gaps.</action>
<verify>npm test --workspace backend -- policy6.test.js</verify>
<done>Expected assertion fails for the documented reason, controls pass; otherwise stop and retain checkpoint.</done>
</task>
<task type="auto">
<name>Make the smallest general rule change</name>
<files>backend/src/policies/reattempt.js, backend/src/policies/address.js, backend/src/ai/local.js, backend/src/conversation/orchestrator.js</files>
<action>Touch only the proven branch. Preserve unrelated fields, invalidate stale consent and require fresh confirmation. No phrase lists keyed to examples, relaxed validation or evaluator workarounds.</action>
<verify>npm test --workspace backend -- policy6 invalidation6 policy-address policy-reattempt</verify>
<done>Red case turns green with controls and state checks intact.</done>
</task>
<task type="auto">
<name>Gate the locked candidate</name>
<files>docs/evidence/phase6-decision.md</files>
<action>Match wave 1 hashes and settings; run regressions then evaluate locked candidate once, no holdout tuning. Tabulate before/after counts, denominators and percentage-point deltas per cohort and slice. Report limitations, not official gains.</action>
<verify>npm test --workspace backend -- policy-stop privacy recovery adapter boundaries eval-contract runD</verify>
<verify>npm test --workspace backend -- accuracy6.test.js</verify>
<done>Require all checks green, zero safety violations, no added unscored cases, improved target metric and no outcome/field regression on either cohort.</done>
</task>
## Must-Haves / Success Criteria — Self-check
- [ ] Record independent verification and GO/NO-GO by 20:15 IST freeze. Missing, late or failed evidence means retain release-pre-accuracy for owner submission at 21:00 IST.
