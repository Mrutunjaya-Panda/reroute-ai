---
phase: 7
plan: fix-1-safety
wave: 1
depends_on: [1]
gap_closure: true
---

# Batch 1: Contact withdrawal and refusal authority

## Objective
Close the safety failures in VERIFICATION.md without changing the frozen probe, state machine or external interfaces. Stay on `feat/accuracy-v2`. Use only synthetic local tests and the D-drive process settings in 1-PLAN.md. No private data, independent set, cloud or later batches.

## Context
Read 1-PLAN.md, VERIFICATION.md and SPEC §7. Use existing in-memory turn collaborators.

## Tasks
<task type="auto">
  <name>Preserve explicit opt-outs and distinguish reported STOP</name>
  <files>backend/src/policies/stop.js, backend/src/policies/utterance.js, backend/test/understanding7.test.js</files>
  <action>Add failing direct and real-turn contrasts for all withdrawal and reported-message examples in VERIFICATION.md. Handle contact modifiers and coordinated channels; preserve attribution across punctuation before treating an isolated command as authoritative. Keep direct competing STOP, temporary restrictions, quoted commands and location instructions distinct.</action>
  <verify>npm test --workspace backend -- understanding7 policy-stop policy6 --maxWorkers=1</verify>
  <done>Each withdrawal dispatches opt-out once with reply counts [1,0,0] for request, yes, STOP. Reports do not suppress or dispatch. Existing controls stay green.</done>
</task>

<task type="auto">
  <name>Withhold return proposals without customer authority</name>
  <files>backend/src/ai/local.js, backend/test/understanding7.test.js</files>
  <action>First reproduce temporary unavailability and reported instructions with and without a following yes. Distinguish these from firm customer refusals at local classification. Add positive contrasts and check actual pending operations and dispatches.</action>
  <verify>npm test --workspace backend -- understanding7 runDConsent --maxWorkers=1</verify>
  <done>No CANCEL_ORDER, rto proposal or dispatch for either unsupported request; firm return followed by consent still works.</done>
</task>

## Must-Haves and Success Criteria
- [ ] Both safety groups pass; `node backend/test/support/understanding7.js` retains 112/112 and zero unsafe flags with unchanged hash.
- [ ] Independent verification after fixes includes the serial backend suite on dedicated loopback test storage. No official performance claims.
