---
phase: 7
plan: 1
batch: 5C.1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified:
  - backend/test/address5C.test.js
  - .gsd/phases/7/5C/BEFORE.md
  - backend/src/policies/addressExtract.js
  - backend/src/conversation/state.js
  - backend/src/conversation/orchestrator.js
  - backend/eval/addressStages.js
  - backend/eval/replay.js
  - backend/scripts/replay.js
  - backend/test/addressStages5C.test.js
must_haves:
  truths: [Grounded siblings survive local uncertainty, Zero wrong or duplicate writes, Aggregate diagnostics never affect scoring]
  artifacts: [Frozen paired controls, Before evidence, Offline address stage counters]
  key_links: [parseEdit to proven draft to fresh review, observeTurn and auditTurn to CLI checks only]
---

# Plan 7 / 5C.1: Retain proven address components without authorizing uncertain edits

## Objective
One development cycle on `feat/accuracy-v2` from `1215780`: prevent local property uncertainty from erasing independent evidence, ask for a safe repair and expose where address turns stop. No release or accuracy claim.

## Context
- Primary: `.gsd/phases/7/5C/DIAGNOSIS.md` (use the established trace and configurations; no repeat diagnosis). `.gsd/SPEC.md`, `.gsd/phases/7/ROADMAP.md`, `.gsd/REQUIREMENTS.md` P7-01/02, REQ-TMS-05. Level 0, existing patterns only.
- Run tasks in order from repo root. PowerShell, one command per invocation; process TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`. No sealed/, private inputs, env files or inspection, official replay, DB (including memory Mongo), services, network, installs or full suite. Use only synthetic in-memory tests. Parent owns independent frozen verification and consolidated report.

## Tasks

<task type="auto">
  <name>1. Freeze paired development controls before any source edits</name>
  <files>backend/test/address5C.test.js, .gsd/phases/7/5C/BEFORE.md</files>
  <action>
    Use test/support/addressHarness7.js twice per fixed script: default and diagnosis mirror (Synthetic City, January clock, mode after init, deterministicTms in-process PIN handler only). Freeze a small matrix with per-mode oracles reflecting disjoint serviceability. Include clean positives, bare number plus unknown building and bounded labelled landmark/PIN in English and supported non-English script with local digits, premature yes, explicit property repair then fresh yes, pending proposal superseded then stale yes, competing destinations, OTP/phone, withdrawal, STOP, conflicting city and rejected PIN. Include repeated approval for idempotency.
    Assert exact surviving values and proof roles, missing property, clarification target, lookup/review/approval sequence and exact dispatched payload/count, not just intent. Separate positive recovery assertions from invariant safety tests. Record base, SHA256, denominators, aggregate before counts per mode and expected failing assertions in BEFORE.md. Document that conflicting city blocks review even after positive lookup and neither serviceability set changes. Freeze tests and evidence before task 2; never retune.
  </action>
  <verify>
    npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5C.test.js

    Get-FileHash backend/test/address5C.test.js
  </verify>
  <done>Both modes measured; only anticipated retention/repair misses red, no wrong or duplicate writes. Stop on unexpected failures or missing reproduction.</done>
</task>

<task type="auto">
  <name>2. Limit rejection to the unresolved property and request fresh evidence</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js</files>
  <action>
    At parseEdit's early unresolved return, preserve only independently bounded, explicitly labelled siblings for one destination using existing multilingual normalization and addressCandidates span checks. Keep unknown property unresolved; never infer house, line1, PIN from unrelated digits or shipment fallback. Distinguish omissions from revocations in reviseAddress only where necessary. Revoke stale property/proposal and consent immediately. Never splice destinations or drop meaningful residue; ambiguity, withdrawal and unrelated numbers retain existing quarantine/safety paths.
    Use existing localized prompts to request the missing property only when bounded. Require fresh grounded restatement before clearing uncertainty; retain siblings only with same-destination evidence. Otherwise request full restatement. Keep city conflict blocking, six-digit format, positive valid and serviceable lookup, approval recheck, masked current revision, separate explicit confirmation and STOP priority unchanged. No seed exceptions, broad grammar changes or weakened guards.
  </action>
  <verify>npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5C.test.js test/address5B.test.js test/addressSafety5A.test.js test/policy-address.test.js test/policy-stop.test.js test/ai-privacy.test.js test/policy-reattempt.test.js</verify>
  <done>All focused assertions green; labelled siblings recovered in both modes, no premature proposal, only exact newly confirmed eligible payloads dispatched once. Zero incorrect, stale or duplicate writes.</done>
</task>

<task type="auto">
  <name>3. Count address stages offline without changing evaluation</name>
  <files>backend/src/conversation/orchestrator.js, backend/eval/addressStages.js, backend/eval/replay.js, backend/scripts/replay.js, backend/test/addressStages5C.test.js</files>
  <action>
    Add minimal numeric/boolean signals at actual decisions via optional observeTurn, not persisted state, replies or production logs. Reduce offline into fixed zero-initialized counters: address intent turns; per-role nonempty extracted, proven retained and rejected candidates (distinguish empty edit/proof loss from missing or inherited); clarification and proposal turns; actual PIN adapter attempts including rechecks, rejections and failures distinct from malformed/skipped; current address confirmations, actual address POST dispatches and auditTurn-verified address effects. Document units and prevent double counting across turns/rows. Never equate spy success with verified effect.
    Wire reducer to offline inspected checks and strict allowlisted nonnegative integer CLI summary only. No per-row output, values, identifiers, free text, dynamic keys or errors. Leave prediction, audit rules, scoring inputs, metric definitions, scored JSON and public output unchanged. Test the real reducer and shared CLI projection without invoking replay: synthetic observed turns plus audited event/POST contrasts, rejected lookup vs skipped vs failure, approved without effect, reset, privacy canaries, unknown-key rejection and identical scoring inputs with diagnostics on/off.
  </action>
  <verify>
    npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/addressStages5C.test.js test/address5C.test.js test/address5B.test.js test/addressSafety5A.test.js test/policy-address.test.js test/policy-stop.test.js test/ai-privacy.test.js test/policy-reattempt.test.js

    Get-FileHash backend/test/address5C.test.js

    git diff --check
  </verify>
  <done>Exact aggregate counts and privacy negatives pass, scoring unaffected, frozen hash unchanged and focused regressions green. Hand aggregate deltas and limitations to parent; stop rather than start another cycle.</done>
</task>

## Must-Haves
- [ ] Paired frozen evidence shows improved proven retention and safe targeted repair without changing city or PIN policy.
- [ ] Zero wrong or duplicate writes; stale consent, ambiguity, STOP, privacy, idempotency and reattempt checks pass.
- [ ] Offline numeric counters separate attempts, dispatch and verified effects from scoring.

## Success Criteria
- [ ] All three gates evidenced, including expected baseline misses and final focused passes. No claims about persistence, official results or independent verification.
