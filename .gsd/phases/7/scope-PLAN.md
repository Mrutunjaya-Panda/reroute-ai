---
phase: 7
plan: scope
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified:
  - backend/test/scheduleScope.test.js
  - backend/src/ai/local.js
must_haves:
  truths:
    - Single-field conflicts invalidate consent without erasing compatible context.
    - Reversals and competing complete plans remain non-actionable.
  artifacts: [backend/test/scheduleScope.test.js, backend/src/ai/local.js]
  key_links: [scopedSchedule -> interpretLocal -> mergeSchedule -> fresh proposal]
---

# Plan 7.scope: Limit schedule invalidation to the disputed fields

## Objective
Close the two public schedule regressions on `feat/accuracy-v2` at `b181b1c` without undoing Batch 1 differential safeguards. No Batch 2 work or release.

## Context
- `.gsd/SPEC.md` (FINALIZED); user approval supersedes stale Batch 1 status. Discovery level 0: existing parser and in-memory tests only.
- `backend/src/ai/local.js:319–359` returns two nulls for every alternative. `backend/src/policies/reattempt.js:85–92` inherits only undefined fields and revalidates them. Thus a date-only conflict destroys a valid slot, and a slot-only conflict destroys a valid date. `backend/src/conversation/orchestrator.js:417` consumes that result. A prior proposal is never context to restore.
- Read-only contracts: `backend/test/runDSchedule.test.js:72–97` and `backend/test/batch1-differential.test.js` (including guards). Historical attribution requires the scoped diff below; do not assume all old positives were valid.
- PowerShell from `backend/`, one command per invocation. Set process TEMP and TMP to `D:\DevCache\temp`, npm_config_cache to `D:\DevCache\npm`. Existing local runners only; stop if unavailable. Synthetic in-memory state, fixed clock, fake dispatch only. No installs, services, secrets, private data, holdouts or accuracy6 access, tuning, broad suites, persisted evaluation output or checkout of older trees.

## Tasks

<task type="auto">
  <name>Pin the lost context and audit prior intent boundaries</name>
  <files>backend/test/scheduleScope.test.js</files>
  <action>
    Run `git diff --no-ext-diff --no-textconv 60e62b3 b181b1c -- src/ai/local.js src/ai/nlu.js src/conversation/orchestrator.js src/conversation/language.js src/policies/utterance.js src/policies/stop.js src/policies/reattempt.js`. Trace changed early exits against public code only. Distinguish lost direct intent or compatible context from intentional rejection of ambiguous, reversed, reported, stale or unsafe choices. Report any additional supported losses with code references; flag unrelated ones separately rather than expanding this fix.
    Add synthetic Vitest cases through interpretLocal and mergeSchedule with both field directions, with and without affirmative prefixes. Assert disputed field null, untouched field undefined, exact surviving capture and no invented value on empty context. Include both-field alternatives and explicit reversal as negative controls. Use variants, not phrase-specific exceptions. Leave both existing suites unchanged.
  </action>
  <verify>
    node --test test/runDSchedule.test.js

    node ./node_modules/vitest/vitest.mjs run test/scheduleScope.test.js test/batch1-differential.test.js --no-cache
  </verify>
  <done>Two named public failures reproduced, new single-field assertions red for the expected reason, negative controls and differential suite green. Summarize scoped comparison and failures in memory; stop on unrelated failures.</done>
</task>

<task type="auto">
  <name>Separate field conflicts from whole-request withdrawal and retest</name>
  <files>backend/src/ai/local.js</files>
  <action>
    In scopedSchedule keep genuine reversal/uncertainty precedence. For alternatives proven to dispute only one schedule dimension, invalidate only that dimension using existing field detection (null counts as mentioned); leave the absent one undefined. Keep both null for mixed or uncertain alternatives, including a shared explicit date with competing slots. Do not infer a safe single-field edit from an unrelated competing action. Preserve negated replacements, invalid-date handling, STOP and consent precedence. Do not change merge defaults, broaden consent or restore stale actions. Run both checks again, unfiltered within the named files.
  </action>
  <verify>
    node --test test/runDSchedule.test.js

    node ./node_modules/vitest/vitest.mjs run test/scheduleScope.test.js test/batch1-differential.test.js --no-cache
  </verify>
  <done>All three files pass with no skips. Conflicting dates retain afternoon through reload; bare yes cannot dispatch; tmrw plus fresh confirmation posts exactly once. All five invalid/conflicting edits retain only the compatible field and never dispatch on yes.</done>
</task>

## Must-Haves
- [ ] No loss of compatible schedule context, no stale consent, no weakening of differential guards.
- [ ] Public baseline differences classified with evidence; unrelated findings reported, not silently changed.

## Success Criteria
- [ ] Report actual targeted before/after counts and limitations in memory only. No broader accuracy or release claim.
