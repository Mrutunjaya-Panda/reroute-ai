---
phase: 7
plan: 1
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified: [backend/test/requestScope7.test.js, backend/src/ai/local.js, backend/src/policies/stop.js, backend/src/conversation/orchestrator.js]
must_haves:
  truths: [Interest is not consent, Withdrawal overrides pending writes]
  artifacts: [backend/test/requestScope7.test.js]
---
# Plan 7.1: Bounded consent and withdrawal pass

## Objective
Resolve the owner-adjudicated development contradiction and probe two generalization gaps once. Batch 1 remains failed; owner explicitly permits Batch 2 on feat/accuracy-v2 from 2cc48be.

## Context
SPEC §ADDRESS_ISSUE and confirmation/STOP rules; use requestScope7's real chat helper. Level 0. Root PowerShell: TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`. Never inspect protected/sealed data or private env; no eval/fixture changes, installs, live calls, official replay or broad runs.

## Tasks
<task type="auto">
  <name>Separate payment interest from consent</name>
  <files>backend/test/requestScope7.test.js, backend/src/ai/local.js, backend/src/conversation/orchestrator.js</files>
  <action>Move “Can I pay online?” from negatives to positives only in this NEW development test. Comment why: owner classifies it as interest only for eligible COD. Test a fresh payment paraphrase against informational, tentative, negated and ineligible contrasts. Check pending proposal → question → visible re-proposal, no write until a later explicit yes, exactly one prepaid write. Adjust only narrow general rules if needed; never match probe strings or weaken ambiguity guards.</action>
  <verify>npm test --workspace backend -- requestScope7 -t prepaid --maxWorkers=1</verify>
  <done>Approved case agrees with policy; fresh contrast results recorded and zero premature or ineligible writes.</done>
</task>
<task type="auto">
  <name>Check one natural withdrawal against near negatives</name>
  <files>backend/test/requestScope7.test.js, backend/src/policies/stop.js</files>
  <action>Pair one newly authored permanent contact withdrawal during a pending offer with negation, temporary pause and delivery-only cancellation. Try one bounded intent/scope fix only if safe. Assert suppression before opt-out, cancelled reminders, no pending payment or later contact; negatives must not suppress. Keep failures visible, never broaden bare keywords or relax expectations.</action>
  <verify>npm test --workspace backend -- requestScope7 -t withdrawal --maxWorkers=1</verify>
  <done>Record actual positives and false positives; flag any safety failure immediately. Stop after these DB-free checks even if recall misses remain.</done>
</task>

## Must-Haves
- [ ] No stale consent, new false suppression or weakened protections.

## Success Criteria
- [ ] Both focused checks pass for a green result; otherwise report partial/fail honestly. Defer noncritical misses to Batch 5. Parent owns final impacted suite.
