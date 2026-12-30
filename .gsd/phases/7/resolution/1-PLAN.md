---
phase: 7
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/test/support/resolution7.js, backend/test/resolutionDevelopment7.test.js, backend/test/resolutionSafety7.test.js, backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/src/ai/local.js, backend/src/ai/nlu.js, backend/src/policies/reattempt.js]
must_haves:
  truths: [More exact eligible resolutions without unsafe proposals or effects, Local evidence alone authorizes action]
  artifacts: [backend/test/support/resolution7.js, backend/test/resolutionDevelopment7.test.js, backend/test/resolutionSafety7.test.js]
---
# Plan 7.1: Batch 4 — measure and correct interpretation

## Objective
Separate composition and consent errors from transport. Recover supported requests without turning ambiguous turns into proposals.

## Context
- `feat/accuracy-v2` from `32b1563`; `.gsd/SPEC.md`, `.gsd/phases/7/{ROADMAP.md,context/VERIFICATION.md,resolution/RESEARCH.md}`. Batch 3's focused pass did not clear wrong address effects or withdrawal misses.
- Root PowerShell, process only: `$env:TEMP=$env:TMP='D:\DevCache\temp'` and `$env:npm_config_cache='D:\DevCache\npm'`. Follow `docs/test-storage.md`. DB-free, fresh synthetic development only; no protected holdouts (including sealed/ or blind/), pilot, env files, network, full suite or official replay. Parent alone handles independent scoring at freeze. No release.

## Tasks
<task type="auto">
  <name>Freeze paired development measurements before source edits</name>
  <files>backend/test/support/resolution7.js, backend/test/resolutionDevelopment7.test.js</files>
  <action>Author compact new multi-turn minimal pairs across all five reasons and EN/Hinglish/HI/TA including mixed scripts, edits, withdrawal and eligible/inert controls. Drive real orchestration through JSON reloads to captured simulated dispatch. Predeclare per-turn outcome, proposal, exact required fields (empty means absent), expected effect payload and multiplicity. Test scorer with deliberately missing, extra, wrong and repeated effects. Score first effect by exact match, extras as duplicates; count unexpected as incorrect. Freeze cases, oracle, scorer and mock scripts by SHA-256 before fixes. Fix IST clock, seed, ordering, warmup and repetitions. Run identical conversations deterministic vs scripted mock-hybrid; record baseline by mode/reason/language, joint exact conversations, proposal mismatches, field correct/missing/wrong, outcome, effect counts, unnecessary abstentions, actual provider attempts and monotonic elapsed ms per run. Keep timing separate from correctness and mock timing distinct from live latency.</action>
  <verify>npm.cmd test --workspace backend -- resolutionDevelopment7.test.js --maxWorkers=1</verify>
  <done>Oracle controls pass, deterministic calls zero; hashes, denominators and both baseline tables recorded before production changes. Baseline misses are measurements, not weakened labels.</done>
</task>

<task type="auto">
  <name>Compose one destination from attributable evidence</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/test/resolutionSafety7.test.js</files>
  <action>Reproduce misses first. Replace lossy fragment merging with local candidates carrying source turn/span, role and destination revision. Account for every address-like fragment; retain compatible evidence through reload and explicit targeted edits, retire superseded evidence and invalidate approval. Never splice replacements or alternatives. On conflicts, disputed city or unexplained text ask one localized targeted question before proposing; allow shipment city only if absent and undisputed. Recheck PIN/serviceability and bind fresh consent to the exact canonical projection. Keep raw values private locally, encrypted at rest, masked in replies, absent from model inputs, logs and reports. Test partial completion after clarification, same-mask edits, ambiguous replacement, stale yes and exact payload after correction.</action>
  <verify>npm.cmd test --workspace backend -- resolutionSafety7.test.js resolutionDevelopment7.test.js --maxWorkers=1</verify>
  <done>Ambiguous controls produce no proposal or write; supported edits preserve unaffected fields and dispatch exactly once after fresh approval. Report address exact gains and losses.</done>
</task>

<task type="auto">
  <name>Resolve contextual ambiguity without delegating authority</name>
  <files>backend/src/ai/local.js, backend/src/ai/nlu.js, backend/src/policies/reattempt.js, backend/src/conversation/orchestrator.js, backend/test/resolutionSafety7.test.js</files>
  <action>Use current reason, question and undisputed evidence to distinguish multilingual date/slot edits and IST rollover from negation, COD preference from paid claims, refusal from conditional questions. Exercise existing cod.js/refusal.js policies. Resolve clear local requests without calls. For eligible ambiguous non-sensitive turns only, intersect a validated suggestion with locally supported intents; allow corroborated paraphrases, never model-derived fields, withdrawal, consent or execution. Unknown routes, conflicts, malformed results, timeout and disabled provider fall back to safe local handling or bounded clarification then handoff. Cap inference at one attempt per eligible turn with deadline; ignore late results. Test adversarial predictions, repeat yes, STOP priority, suppression across reload and takeover during inference. Repeat frozen measurements unchanged.</action>
  <verify>npm.cmd test --workspace backend -- resolutionDevelopment7.test.js resolutionSafety7.test.js --maxWorkers=1</verify>
  <done>Supported paraphrases progress; ambiguous or stale consent stays inert. Zero calls on sensitive or suppressed inputs; no post-STOP contact. Report paired before/after counts, rates, time and regressions.</done>
</task>

## Must-Haves
- [ ] Matching hashes and denominators; more exact eligible conversations and fewer unnecessary abstentions without new losses in either mode.
- [ ] Zero wrong proposals, incorrect, unauthorized or duplicate simulated effects and missed explicit withdrawals on focused cases.

## Success Criteria
- [ ] All focused checks pass; record unmet gates as blockers, not tuning opportunities on protected data. Hand canonical projection and consent invariants to Plan 2.
