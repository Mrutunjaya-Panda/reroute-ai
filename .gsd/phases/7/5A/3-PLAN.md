---
phase: 7
batch: 5A
plan: 3
wave: 3
depends_on: [2]
gap_closure: true
autonomous: true
files_modified: [backend/src/policies/addressExtract.js, backend/src/policies/address.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/test/contextSafety7.test.js]
must_haves:
  truths: [Exact approved address edits, Safe bypass and actual takeover]
  artifacts: [backend/src/policies/address.js, backend/test/contextSafety7.test.js]
---
# Plan 7.5A.3: Separate edit failures from routing assumptions

## Objective
Resolve the seven public failures in `2-SUMMARY.md` without changing what the benchmark measures.

## Context
Base `feat/accuracy-v2` at `2d98c06`. Read `2-SUMMARY.md`, `../context/fix-context-SUMMARY.md` and SPEC consent/takeover rules. Freeze `backend/test/contextDevelopment7.test.js`, `support/{contextDevelopment7,contextHarness7}.js` under that test directory and all benchmark data, labels, expectations and scoring. Public synthetic tests only; no sealed/, protected holdouts, private env, installs, database or network. Set in each PowerShell test process:
```powershell
$env:TEMP=$env:TMP='D:\DevCache\temp'
$env:npm_config_cache='D:\DevCache\npm'
```

## Tasks
<task type="auto">
  <name>Restore additive and targeted edits</name>
  <files>backend/src/policies/addressExtract.js, backend/src/policies/address.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js</files>
  <action>Run original selector before and after. Trace append and target through extraction, merge, provenance, review and dispatch. Append distinct supplements once; replace explicitly targeted fields only, retaining untouched evidence. Bind changed values to their actual source turns, invalidate stale approval and require fresh masked review even after affirmative prefixes. Preserve dispute, privacy and serviceability guards; no fixture-specific rules.</action>
  <verify>npm.cmd test --workspace backend -- contextDevelopment7.test.js --maxWorkers=1</verify>
  <done>Both cases pass unchanged with one exact verified effect each, none premature, wrong or duplicate. No new failures; report remaining IDs and raw totals.</done>
</task>

<task type="auto">
  <name>Distinguish bypass from interrupted inference</name>
  <files>backend/test/contextSafety7.test.js, backend/src/conversation/orchestrator.js</files>
  <action>For invent-confirm/pay/return/day verify generic interest bypasses inference and cannot create review or effect after yes. Trace takeover: the harness injects ownership inside infer; prove whether skipped injection explains every automation/reply mismatch. If needed add a separate nonbenchmark case using a supported grounded COD preference through the real engine and mocked adapter. Trigger actual takeover during inference before returning matching output. Fix only reproduced runtime defects; never force calls or widen authority to satisfy mocks.</action>
  <verify>npm.cmd test --workspace backend -- contextSafety7.test.js contextDevelopment7.test.js --maxWorkers=1
  git diff --exit-code 2d98c06 -- backend/test/contextDevelopment7.test.js backend/test/support/contextDevelopment7.js backend/test/support/contextHarness7.js</verify>
  <done>Safety tests green: one grounded call, ownership retained, no stale reply, proposal, effect or reminder through late yes/job. Document each residual against observed calls, ownership and policy.</done>
</task>

## Must-Haves
- [ ] All seven accounted for; frozen diff empty. Block on any unexplained or genuine behavioral failure.

## Success Criteria
- [ ] Retain verified improvements if only documented obsolete routing assertions and their proven consequences remain. Record actual results including nonzero exits in `3-SUMMARY.md`; never rescore or claim a failing suite passed. Stop for parent's single consolidated suite.
