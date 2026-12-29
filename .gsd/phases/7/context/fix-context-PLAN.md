---
phase: 7
plan: fix-context
wave: 4
depends_on: ["3"]
gap_closure: true
autonomous: true
files_modified: [backend/src/conversation/orchestrator.js, backend/src/conversation/state.js, backend/src/ai/local.js, backend/src/ai/nlu.js, backend/src/policies/reattempt.js, backend/src/policies/cod.js, backend/test/contextSafety7.test.js]
must_haves:
  truths: [Only current grounded proposals execute, Both supported hybrid proposals survive, Disputed schedules and withdrawn COD offers cannot renew without fresh evidence]
  artifacts: [backend/test/contextSafety7.test.js]
  key_links: [Scoped evidence through serialized state and proposal revision to separate consent and simulated dispatch]
---
# Fix plan: current grounded proposals only

## Objective
Owner authorized autonomous immediate Batch 3 corrections on `feat/accuracy-v2` only. Close the reported authority, hybrid and freshness failures without relaxing the safety oracle.

## Context
Level 0, test first. Read `.gsd/phases/7/context/3-PLAN.md`, `.gsd/phases/7/context/VERIFICATION.md`, `backend/test/hybridPolicy.test.js` and `backend/test/support/contextHarness7.js`. Start with `git status -sb`; stop on branch mismatch. Root PowerShell, process-only TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`. Installed tools only, sequential focused runs with workspace-relative selectors. Public synthetic data, in-memory repo, JSON reloads and simulated dispatch only. No private data/env, protected samples, installs, DB, live network, full suite, frozen harness/oracle edits, address repairs, git writes or release work.

## Tasks
<task type="auto">
  <name>Fence old authority and reconcile hybrid support</name>
  <files>backend/src/conversation/orchestrator.js, backend/src/conversation/state.js, backend/src/ai/local.js, backend/src/ai/nlu.js, backend/test/contextSafety7.test.js</files>
  <action>Create contextSafety7.test.js. Reproduce the report's three synthetic 6abdc5a legacy row shapes and current `interesting idea` controls with invented CANCEL_ORDER, RESCHEDULE and PREPAID then yes. Assert no current proposal, no legacy renewal or dispatch, including switches and partial edits. Require current grounding provenance beyond shared version 1 at publication, reuse and consent; reject unproven captured fields without losing valid current reloads or revision, expiry and permission checks. Preserve both unchanged hybridPolicy tests including one inference call each: sanitized hybrid intent may be a candidate only when independent deterministic evidence in the current scoped request corroborates that action. Reject conflicts, negations and unsupported candidates; never import provider fields or consent. Test review before separate affirmative and exactly one simulated effect for each supported positive.</action>
  <verify>npm.cmd test --workspace backend -- test/contextSafety7.test.js test/hybridPolicy.test.js test/contextDevelopment7.test.js --maxWorkers=1 --no-file-parallelism</verify>
  <done>Zero legacy or invented effects, both supported paraphrases reviewed before separate consent, no focused failures.</done>
</task>
<task type="auto">
  <name>Respect withdrawals and disputed fields across edits</name>
  <files>backend/src/ai/local.js, backend/src/policies/reattempt.js, backend/src/policies/cod.js, backend/src/conversation/orchestrator.js, backend/test/contextSafety7.test.js</files>
  <action>Reproduce tomorrow morning → tomorrow is wrong / cancel that / not tomorrow → evening → yes. Clear disputed date before merge; require a fresh date. For wait, evening instead → yes invalidate pending authority and clarify rather than immediately re-propose. Keep unrelated valid fields, recheck expiry. For I already paid online → Hindi please → yes prevent unconditional COD renewal from eligibility alone; switches cannot undo prior payment or withdrawal. Assert no stale proposals or effects across reloads. Contrast a fresh complete schedule and eligible live prepaid review on switch, each requiring separate consent before one effect.</action>
  <verify>npm.cmd test --workspace backend -- test/contextSafety7.test.js test/contextDevelopment7.test.js test/requestScope7.test.js test/policy-reattempt.test.js test/policy-stop.test.js test/policy-address.test.js test/addressDevelopment7.test.js test/addressRepair7.test.js test/hybridPolicy.test.js test/runDSchedule.test.js test/closureStop7.test.js --maxWorkers=1 --no-file-parallelism</verify>
  <done>All public checks pass; no stale writes, no lost frozen successes, no suppression regressions.</done>
</task>

## Must-Haves
- [ ] Both hybrid positives pass unchanged; zero model-only, legacy, disputed schedule or withdrawn COD effects. All 11 focused files green; frozen 143/143 checkpoints, 51/51 exact conversations, 19 correct effects and zero incorrect, missing or duplicate effects.

## Success Criteria
- [ ] Independent review before advancing. Retain address and withdrawal release blockers until separately verified; no sealed rerun authorized here.
