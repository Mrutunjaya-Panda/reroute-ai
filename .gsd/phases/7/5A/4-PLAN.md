---
phase: 7
batch: 5A
plan: 4
wave: 4
depends_on: [3]
gap_closure: true
autonomous: true
files_modified: [backend/src/conversation/orchestrator.js, backend/src/conversation/language.js, backend/src/conversation/templates.js, backend/src/db/conversations.js, backend/src/ai/nlu.js, backend/test/conversation-templates.test.js, backend/test/boundaries.test.js, backend/test/handoff.test.js, backend/test/adversarial.test.js, backend/test/publicHybrid.test.js]
must_haves:
  truths: [Brand-safe language selection, Tenant-scoped takeover and STOP, Least-privilege provider routing]
  artifacts: [.gsd/phases/7/5A/4-SUMMARY.md]
---
# Plan 7.5A.4: Close targeted regressions without tuning benchmarks

## Objective
One executor, sequentially. Use the parent's consolidated 1579/1594 run at `feat/accuracy-v2` `0d3a8b4`. Investigate the nine non-frozen failures only; do not repeat the suite.

## Context
Use `.gsd/SPEC.md` policy clauses and the named public unit checks. No old logs, protected data, private env, installs or live providers. Do not rerun or tune accuracy6 (12 vs 13) or contextDevelopment7 (five injection failures). Freeze benchmarks, inputs, scoring, thresholds and publicHybrid metrics. Preserve address edits, deterministic bypass and takeover gains.

Fix proven runtime defects minimally. Change only demonstrably stale nonbenchmark unit setup/assertions: cite the independent contract, obsolete assumption and equivalent or stronger positive/negative proof in `4-SUMMARY.md`. No skips, relaxed counts, blanket exceptions or test-specific runtime branches. Report unresolved conflicts rather than forcing green.

Run each verify once from `backend/` with ready `rerouteTest` on `127.0.0.1:37127` and these PowerShell settings per process:
```powershell
$env:TEMP=$env:TMP='D:\DevCache\temp'
$env:npm_config_cache='D:\DevCache\npm'
```

## Tasks
<task type="auto">
  <name>Constrain language selection and template coverage</name>
  <files>backend/src/conversation/orchestrator.js, backend/src/conversation/language.js, backend/src/conversation/templates.js, backend/test/conversation-templates.test.js</files>
  <action>Trace explicit Tamil selection versus inferred language through persistence and rendering. Honor allowed explicit choices; clamp fallback to each brand's configured languages on normal, refusal and STOP paths. Compare template keys to actual callers and translations; restore missing renders or extend independent key expectations, never derive expected keys from the export under test.</action>
  <verify>npm test -- test/brandPolicy.test.js test/runDIntent.test.js test/conversation-templates.test.js</verify>
  <done>Both brands retain required hi/en behavior without unauthorized Hinglish; allowed ta selection and every required key pass.</done>
</task>

<task type="auto">
  <name>Verify tenant scope and takeover fencing</name>
  <files>backend/src/db/conversations.js, backend/src/conversation/orchestrator.js, backend/test/boundaries.test.js, backend/test/handoff.test.js</files>
  <action>Trace each flagged write including messages.findOneAndUpdate to its trusted tenant predicate. Fix missing scope atomically; if scanner drift is proven, distinguish only verified scoped forms and retain rejection of unscoped equivalents. Trace the race with a real leased reminder and genuinely pending NLU; if bypass now prevents blocking, use an eligible synthetic turn and explicit barrier, not sleeps. Check persisted human order, STOP and stale completion suppression.</action>
  <verify>npm test -- test/boundaries.test.js test/handoff.test.js</verify>
  <done>Cross-tenant operations remain denied; stale workers cannot emit or overwrite human/STOP state. Both suites pass.</done>
</task>

<task type="auto">
  <name>Separate deterministic bypass from provider accounting</name>
  <files>backend/src/ai/nlu.js, backend/src/conversation/orchestrator.js, backend/test/adversarial.test.js, backend/test/publicHybrid.test.js, .gsd/phases/7/5A/4-SUMMARY.md</files>
  <action>Trace 0 vs 2 calls and both priced modes to the eligibility gate. Never send resolved or unsafe turns just to exercise mocks. If stale, retain explicit zero-call coverage and exercise the original provider safety and accounting assertions with eligible synthetic unit-only setup. Leave benchmark fixtures and metric logic untouched. Record targeted counts, causes, evidence, remaining failures and six frozen exceptions separately; do not infer a new suite total.</action>
  <verify>npm test -- test/adversarial.test.js test/publicHybrid.test.js test/contextSafety7.test.js</verify>
  <done>Eligible mocked calls prove actual safety outcomes and unchanged priced/unpriced accounting; bypass and context safety checks pass.</done>
</task>

## Must-Haves
- [ ] Brand, tenant, consent, takeover and routing constraints hold without broader permissions.
- [ ] Each unit correction has contract evidence; frozen surfaces unchanged.

## Success Criteria
- [ ] All three targeted groups pass; report partial if any fail. No phase or release approval implied.
