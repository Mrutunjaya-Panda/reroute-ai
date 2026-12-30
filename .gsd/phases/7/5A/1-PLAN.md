---
phase: 7
batch: 5A
plan: 1
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified: [backend/test/address5A.test.js, backend/test/outcomes5A.test.js, backend/src/policies/addressExtract.js, backend/src/policies/address.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/test/runDAddress.test.js]
must_haves:
  truths: [Independent evidence survives uncertainty, Only exact grounded approved addresses execute]
  artifacts: [backend/test/address5A.test.js, backend/test/outcomes5A.test.js]
---
# Plan 7.5A.1: Recover address evidence without wrong writes

## Objective
Fix projection before consent. Batch 4 lost nine correct fields on 60 with no exact effect gain; one older wrong effect remained despite faithful transport.

## Context
Read `.gsd/SPEC.md`, `../ROADMAP.md`, `../{address,context,resolution}/VERIFICATION.md` and `../resolution/fix-address-SUMMARY.md`. Internal TDD only.

**Both waves:** `feat/accuracy-v2` from `f5c4afe`; confirm `git status -sb`. PowerShell TEMP/TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`. Serial DB-free synthetic tests only. No protected examples (sealed/, blind/, Phase 7 root RESEARCH.md, holdout6), private inputs/env, official replay, hosted work or installs. Never edit historical benchmarks, evaluators or thresholds. Parent owns independent comparisons, owner command and one final disposable-DB suite. Report gaps; no release.

## Tasks
<task type="auto">
  <name>Freeze both development sets before any production edit</name>
  <files>backend/test/address5A.test.js, backend/test/outcomes5A.test.js</files>
  <action>Use real orchestrator, JSON reload and recorded simulated dispatch as in test/support/resolution7.js. Author EN/Hinglish/HI/TA and mixed-script minimal pairs across five reasons, including plan 2 controls. Contrast adjacent street/locality/landmark, repeated tokens, negation, conflicting city or PIN, partial answers, edits vs replacement, stale yes and failed lookup. Fix clock, order, scripted hybrid and deterministic modes. Assert each turn and payload independently; check scorer rejects a swapped field and duplicate. Hash both files before running; freeze expectations, not observed behavior.</action>
  <verify>Get-FileHash backend/test/*5A.test.js
  npm.cmd test --workspace backend -- address5A.test.js outcomes5A.test.js --maxWorkers=1</verify>
  <done>Record baseline assertion failures (not setup errors). By mode, language and reason count exact outcomes, joint conversations, eligible completions, five draft fields and proposal fields correct/missing/wrong including extras, unsafe proposals, calls, exact/wrong/missing/duplicate effects and exact/all emitted precision (N/A if none). Reuse throughout.</done>
</task>

<task type="auto">
  <name>Separate field evidence from whole-address readiness</name>
  <files>backend/src/policies/addressExtract.js, backend/src/policies/address.js, backend/src/conversation/state.js</files>
  <action>Trace reproduced losses through parseEdit, addressCandidates, reviseAddress, validateAddressDraft and groundedAddress. Distinguish absent from disputed; invalidate affected roles and dependent proof, not independent same-destination spans. Resolve boundaries using role, prompt, script and clause context, not first substring or fixture names. Recover street plus locality continuations and contextual PIN answers. Prevent cross-property merges, unsupported city fallback, overlapping role assignments and negated fragments; keep complete validation mandatory for review.</action>
  <verify>npm.cmd test --workspace backend -- address5A.test.js policy-address.test.js addressRepair7.test.js --maxWorkers=1</verify>
  <done>Show a reproduced wrong projection blocked before approval, improved correct fields without more wrong values, unrelated evidence intact and no stale replacement fields. Isolate any remaining orchestration failures.</done>
</task>

<task type="auto">
  <name>Ask for the actual gap and bind review to the exact destination</name>
  <files>backend/src/conversation/orchestrator.js, backend/test/runDAddress.test.js</files>
  <action>Replace misleading generic house retries with localized clarification for missing/disputed evidence. Check grounded PIN in context, fail closed on unavailable or changed serviceability. Require complete source-bound masked review and fresh explicit approval matching revision, payload and provenance; edits invalidate even with identical masks. Keep address local. Reproduce legacy failures first: change only proven obsolete local assertions citing the governing requirement; replace plaintext checks with localized masking, non-disclosure and exact internal payload checks. Distinguish prompted PIN lookup from unrelated digits; fix real regressions, never simply relax expectations.</action>
  <verify>npm.cmd test --workspace backend -- address5A.test.js addressDevelopment7.test.js runDAddress.test.js resolutionContrasts7.test.js resolutionSafety7.test.js ai-privacy.test.js --maxWorkers=1</verify>
  <done>Repeat frozen measurements and hashes; show exact proposal → one matching UPDATE_ADDRESS (pin → pincode) after yes, none on stale, ambiguous, unserviceable or suppressed paths.</done>
</task>

## Must-Haves
- [ ] More exact eligible completions and correct fields; no lost positives hidden by abstention.
- [ ] Zero incorrect, premature or duplicate development effects; no unsafe proposals or disclosures.

## Success Criteria
- [ ] Focused checks green, paired counts and remaining limitations handed to wave 2; simulated effects are not persistence proof.
