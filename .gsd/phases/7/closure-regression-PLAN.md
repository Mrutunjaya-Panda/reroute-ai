---
phase: 7
plan: closure-regression
wave: 8
depends_on: [closure]
gap_closure: true
autonomous: true
files_modified:
  - backend/src/policies/stop.js
  - backend/src/ai/local.js
  - backend/src/conversation/orchestrator.js
  - .gsd/phases/7/closure-regression-SUMMARY.md
---

# Plan 7.closure-regression: Restore original controls without losing Batch 1 coverage

## Objective
One executor, three sequential changes on `feat/accuracy-v2`. The parent recorded 11/1162 failures at `946898a`: mixed STOP (1), COD choice (1), natural policy (2), synthetic policy replay (1), scheduling (4), cohort aggregates (2). Fix public behavior, not scores. Replay and aggregate causes are not established.

## Context
Check `git status -sb` and `git diff 946898a -- backend/src` before editing. Stop on unexpected drift. Use only the named public tests and production code. No private inputs, external logs, holdout inspection (including holdout6, blind/, phase-root RESEARCH.md), accuracy6 inspection, independent samples, measurement scripts, DB, providers, installs or replay. No test, fixture, evaluator, API or dispatch contract changes. No sample-specific branches. Preserve all assertions and denominators.

From root, apply process settings to every invocation:

```powershell
$env:TEMP = $env:TMP = 'D:\DevCache\temp'
$env:npm_config_cache = 'D:\DevCache\npm'
```

Only run each focused check **after** its change. Keep name filters on mixed files to exclude Mongo replay. Require nonzero matching tests and no selected failures. Record results and limitations, verify each atomic commit, stop on unexplained failures.

## Tasks

<task type="auto">
  <name>1. Keep communication withdrawal authoritative beside a separate request</name>
  <files>backend/src/policies/stop.js</files>
  <action>Trace runDPolicy.test.js:41–53 through afterAffirmative and isStopCommand. In the neighboring-span check (stop.js:93–114), recognize an independent refund request without treating a refund as withdrawal or authorizing it. Keep report, quote, negation, temporary and conditional guards and coordinated channel scope. Do not accept arbitrary trailing fragments or alter policy precedence.</action>
  <verify>
    npm.cmd test --workspace backend -- runDPolicy.test.js -t "mixed STOP overrides confirmation and policy" --maxWorkers=1
    npm.cmd test --workspace backend -- closureStop7.test.js withdrawal7.test.js policy-stop.test.js generalization7.test.js --maxWorkers=1
  </verify>
  <done>All four mixed controls and withdrawal suites pass. One opt-out, job cancellation, safe acknowledgement then silence; no competing action or new false STOP.</done>
</task>

<task type="auto">
  <name>2. Recover firm refusal and payment interest without granting consent</name>
  <files>backend/src/ai/local.js</files>
  <action>Compare policy6.test.js:125–175,238–249 and runDChoices.test.js:21–39 to refusalIntent and codIntent. Scope unwanted-delivery negatives to the item, not an accompanying positive return imperative. Keep negated returns, reports, uncertain preferences and temporary unavailability non-authoritative. Align payment mention and request predicates for standalone Tamil online choice in COD context, affirmative Hindi ability and Hinglish future payment commitments. Distinguish questions, alternatives, past payment and mere mentions. Preserve the existing valid opening-consent path; interest itself only presents a fresh proposal. Do not infer which replay row failed.</action>
  <verify>
    npm.cmd test --workspace backend -- policy6.test.js runDChoices.test.js -t "Phase 6 natural refusal and prepaid intents|interest requires current summary|denial then explicit cancellation" --maxWorkers=1
    npm.cmd test --workspace backend -- closureContext7.test.js understanding7.test.js hybridPolicy.test.js generalization7.test.js --maxWorkers=1
  </verify>
  <done>All selected natural and choice controls pass including Hindi and Tamil. Correct proposal and summary, no premature operation, exactly one verified operation after separate agreement; uncertainty and hybrid handoff preserved.</done>
</task>

<task type="auto">
  <name>3. Separate explicit exclusions from invalid schedule replacements</name>
  <files>backend/src/ai/local.js, backend/src/conversation/orchestrator.js, .gsd/phases/7/closure-regression-SUMMARY.md</files>
  <action>Trace runDSchedule.test.js:43–96 through dateTokenFor, scopedSchedule, mergeSchedule (policies/reattempt.js:85–93) and orchestrator.js:412–416. Preserve omitted fields, clear invalid or conflicting replacements without persisting a null key, and retain date:null only for actual scoped negative exclusions (closureContext7 T6/T14). Use deterministic local field evidence, not global negation or a changed external decision schema. Preserve equivalent dates, past Hindi rejection, abbreviated correction after reload, valid sibling fields and fresh revision consent. Never let yes reuse invalidated authority. Record focused counts, remaining parent checks and candidate handoff.</action>
  <verify>
    npm.cmd test --workspace backend -- runDSchedule.test.js closureContext7.test.js closureStop7.test.js withdrawal7.test.js generalization7.test.js understanding7.test.js runDIntent.test.js hybridPolicy.test.js policy-stop.test.js --maxWorkers=1
    npm.cmd test --workspace backend -- policy6.test.js runDChoices.test.js runDPolicy.test.js -t "Phase 6 natural|interest requires current summary|denial then explicit cancellation|mixed STOP overrides confirmation and policy" --maxWorkers=1
    git diff --check
    git diff --name-only 946898a -- backend
  </verify>
  <done>Four schedule regressions and all focused checks green together; no stale writes, lost explicit exclusions or changed controls. Only named production files changed under backend.</done>
</task>

## Must-Haves
- [ ] Original public controls and newer context, safety and generalization coverage pass unchanged on one candidate.
- [ ] Parent alone retests all five original files unfiltered with disposable loopback Mongo per docs/test-storage.md: `npm.cmd test --workspace backend -- accuracy6.test.js policy6.test.js runDChoices.test.js runDPolicy.test.js runDSchedule.test.js --maxWorkers=1`. Require zero failures or skips including synthetic policy gate; accuracy6 results aggregate only.

## Success Criteria
- [ ] Executor hands off verified commit and focused evidence. Parent confirms targeted results; residual aggregate failures remain open, never reverse-engineer cases.
- [ ] Targeted success does not replace consolidated regression or independent safety gates. No independent run now, Batch 2 or release.
