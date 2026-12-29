---
phase: 7
plan: fix-1-withdrawal-review
wave: 6
depends_on: [fix-1-withdrawal-policy]
gap_closure: true
autonomous: false
---

# Batch 1 withdrawal recognition — owner checkpoint

## Objective
Keep the gate open after six missed withdrawals. No further tuning or holdout runs.

## Context
See `VERIFICATION.md` at cabc338 and SPEC §7. No implementation authorized.

## Tasks
<task type="checkpoint:decision">
  <name>Escalate unchanged safety failure</name>
  <action>Owner decides whether to pause or commission a separate design review independent of the holdouts.</action>
  <verify>Get-Content .gsd/phases/7/VERIFICATION.md -TotalCount 22</verify>
  <done>Owner decision recorded; Batch 1 remains open.</done>
</task>
<task type="checkpoint:human-verify">
  <name>Review any future validation proposal before authorization</name>
  <action>Require independent evidence, explicit storage scope and parent suite results. Reject reuse of holdouts for development.</action>
  <verify>Get-Content .gsd/phases/7/fix-1-withdrawal-policy-PLAN.md -Tail 5</verify>
  <done>No weaker safety threshold or automatic execution authorized.</done>
</task>

## Must-Haves
No missed withdrawals or false withdrawal, cancellation or confirmation predictions.

## Success Criteria
Only a separately approved independent verification meeting all original gates can close Batch 1. No Batch 2 or release.
