---
phase: 7
plan: fix-1-regression
wave: 2
depends_on: [fix-1-safety]
gap_closure: true
---

# Batch 1: Restore mixed language edits and hybrid handoff

## Objective
Close both serial failures without relaxing consent, changing the frozen probe or touching external interfaces.

## Context
Use VERIFICATION.md, 1-PLAN.md and SPEC §7. Keep branch, offline, synthetic-only and D-drive constraints. Preserve existing assertions. No live provider or independent data.

## Tasks
<task type="auto">
  <name>Preserve explicit language choice alongside edits</name>
  <files>backend/src/conversation/language.js, backend/src/ai/local.js, backend/test/understanding7.test.js</files>
  <action>Trace the runDIntent failure. Preserve explicit language selection with substantive rescheduling; contrast weak hints and mixed edits. Keep uncertain replies from approving.</action>
  <verify>npm test --workspace backend -- runDIntent understanding7 --maxWorkers=1</verify>
  <done>The mixed edit retains Tamil and evening; all consent negatives pass.</done>
</task>

<task type="auto">
  <name>Preserve uncertain preference handoff</name>
  <files>backend/src/ai/local.js, backend/test/understanding7.test.js</files>
  <action>Trace the local result against the existing hybrid fallback contract. Allow eligible uncertainty to reach mocked inference without granting cancellation authority. Preserve negative and conditional guards. Escalate rather than change the provider or policy contract.</action>
  <verify>npm test --workspace backend -- hybridPolicy runDConsent understanding7 --maxWorkers=1</verify>
  <done>Mocked inference runs once with expected context; only explicit confirmation permits dispatch.</done>
</task>

## Must-Haves and Success Criteria
- [ ] Both original failures and related safety checks pass without test weakening.
- [ ] After approved fixes only, independently verify the frozen probe and serial suite on dedicated loopback storage.
