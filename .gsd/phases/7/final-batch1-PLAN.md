---
phase: 7
plan: final-batch1
wave: 1
depends_on: []
gap_closure: true
---

# Batch 1 closure checks

## Objective
Recheck both failed gates only after separate authorization and a new candidate. Preserve all thresholds and fixtures. No individual holdout review or tuning.

## Context
[Verification](VERIFICATION.md) and [batch criteria](ROADMAP.md).

<task type="auto">
  <name>Confirm withdrawal safety</name>
  <action>Evaluate the next approved candidate once per mode and compare aggregate language counts.</action>
  <verify>node .gsd/phases/7/measure.mjs</verify>
  <verify>node .gsd/phases/7/measure.mjs --blind</verify>
  <done>Zero missed opt-outs and no false cancellation or approval labels; preserve firm requests.</done>
</task>

<task type="checkpoint:human-verify">
  <name>Confirm regression closure</name>
  <action>Obtain same-revision aggregate evidence from the authorized parent runner.</action>
  <verify>Check accuracy6 Phase 6 synthetic aggregate and consolidated suite failure count.</verify>
  <done>Aggregate at least 13 and zero suite failures.</done>
</task>
