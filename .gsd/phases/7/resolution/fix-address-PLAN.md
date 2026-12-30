---
phase: 7
plan: fix-address
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified:
  - backend/src/policies/addressExtract.js
  - backend/src/conversation/state.js
  - backend/src/conversation/orchestrator.js
  - backend/src/ai/nlu.js
  - backend/src/ai/local.js
  - backend/test/resolutionContrasts7.test.js
must_haves:
  truths: [Recover supported address evidence without wrong effects, Restore corroborated preference review without provider authority]
  artifacts: [backend/test/resolutionContrasts7.test.js]
  key_links: [Local extraction to persisted draft to exact approved payload, Scoped NLU hint to local review to separate consent]
---
# Plan 7.fix-address: Recover address evidence and hybrid review

## Objective
Implement only reproducible high-confidence repairs for Batch 4 gaps 6 and 5. This single authorized gap wave follows completed plan 2 (b9f8f42); it supersedes the separate hybrid outline. Release remains blocked.

## Context
Read .gsd/SPEC.md, .gsd/phases/7/ROADMAP.md and .gsd/phases/7/resolution/VERIFICATION.md. Level 0: existing local patterns only. On feat/accuracy-v2 run tasks sequentially; both touch the orchestrator. Set process-only TEMP and TMP to `D:\DevCache\temp`, npm_config_cache to `D:\DevCache\npm` for each invocation. Run commands individually from root. Direct output only. No external logs, pilot, env files, sealed/holdout access, official replay, live services, broad tests or fixture/scorer edits. Preserve all existing tests and assertions.

Before edits use identical public synthetic inputs against old active 32b1563 and b9f8f42, then candidate. Use isolated processes with read-only `git show` of relevant backend source and the source-loading approach in VERIFICATION.md, not checkouts or worktrees. Trace actual entry points, not dormant helpers. Report comparison limitations rather than inferring attribution.

## Tasks
<task type="auto">
  <name>Recover attributable fields without promoting uncertain destinations</name>
  <files>backend/test/resolutionContrasts7.test.js, backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js</files>
  <action>
    Freeze new public synthetic cases named “address contrast” using backend/test/support/addressHarness7.js patterns. Pair clear complete addresses and complementary fragments with competing destinations, incomplete/negated fragments, targeted corrections and withdrawal through reload. Define expected fields and effects independently of old output. Compare candidate extraction, evidence attribution, draft after merge/reload, serviceability, proposal and simulated dispatch. Identify the first lost field or faulty acceptance before editing.
    Fix only demonstrated extraction or evidence loss at that boundary. Preserve undisputed same-destination fields and provenance; invalidate superseded evidence and approvals. Never splice alternatives, guess missing fields or restore unsafe legacy acceptance. Clarify ambiguity; require complete supported payload, valid serviceable PIN rechecked after changes and fresh exact local consent. Preserve STOP, withdrawal, masking, encrypted persistence and duplicate fencing. Leave unproven cases blocked.
  </action>
  <verify>npm.cmd test --workspace backend -- resolutionContrasts7.test.js -t 'address contrast' --maxWorkers=1 --no-file-parallelism</verify>
  <done>Record paired correct/missing/wrong fields, joint matches and exact/missing/incorrect/duplicate effects. Reproduced supported losses recovered, no previously correct losses, unsafe proposals, wrong or duplicate effects. Report unreproduced gaps as unresolved.</done>
</task>
<task type="auto">
  <name>Restore supported hybrid preference review, not model authorization</name>
  <files>backend/src/ai/nlu.js, backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/test/resolutionContrasts7.test.js</files>
  <action>
    Run the first selector before and after; distinguish one intent-list difference and three bypasses from two missing offers. Trace preferenceHint, corroboratePreference and NLU validation. For eligible sanitized, locally supported refusal-return or COD-prepaid preferences, project a matching valid hint onto local evidence only. Ignore irrelevant provider slot/date/confirmation metadata as authority; never persist it, accept conflicts, relax schema/privacy gates or let inference confirm. Keep target plus clarification scope, deterministic bypass, cancellation and budget limits. No calls for invented or unsupported preferences merely to satisfy assertions.
    Add independent behavior contrasts in the new file: matching hints with extraneous metadata yield review only, fresh local yes dispatches exactly once across reload; conflict, negation, invented intent, sensitive input and stale confirmation cannot authorize. Verify narrow scope and bypass. Do not widen routing, fake calls, skip, rewrite or mask old tests. Report any incompatible assertions by name and actual result; keep failed checks red.
  </action>
  <verify>
    npm.cmd test --workspace backend -- hybridPolicy.test.js contextSafety7.test.js -t 'sends reference date and reason intents|ignores invented|reviews corroborated' --maxWorkers=1 --no-file-parallelism

    npm.cmd test --workspace backend -- resolutionContrasts7.test.js resolutionSafety7.test.js resolutionDevelopment7.test.js --maxWorkers=1 --no-file-parallelism
  </verify>
  <done>Account for exactly six original cases. Both supported reviews work with no dispatch before consent; new contrasts and frozen synthetic resolution pass. Separate remaining policy incompatibilities from functional failures; no claim of green while any failure persists.</done>
</task>

## Must-Haves
- [ ] Supported evidence survives reload without cross-destination composition or stale authority.
- [ ] Narrow, locally corroborated review and separate consent hold; no new unsafe effects or duplicates.

## Success Criteria
- [ ] Record direct focused results and deltas. Frozen 34-conversation development exact matches at least 33 deterministic and 34 mock hybrid, zero unsafe proposals, incorrect effects or duplicates.
- [ ] Only mark gaps closed if checks pass. Independent aggregate address clearance still required: field and joint recovery versus 32b1563, improved exact effects and zero incorrect or duplicate effects. Do not run protected checks here.
