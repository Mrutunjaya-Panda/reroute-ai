---
phase: 7
batch: 5B
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified:
  - backend/test/address5B.test.js
  - .gsd/phases/7/5B/BEFORE.md
  - backend/src/policies/addressExtract.js
  - backend/src/conversation/state.js
  - backend/src/conversation/orchestrator.js
  - .gsd/phases/7/5B/1-SUMMARY.md
must_haves:
  truths: [Preserve supported siblings, Clarify uncertainty without authorizing it, Require fresh masked review and explicit consent]
  artifacts: [backend/test/address5B.test.js, .gsd/phases/7/5B/BEFORE.md]
---

# Plan 7.5B.1: Recover address evidence without granting authority

## Objective
One synthetic baseline → minimal repair → unchanged comparison. Recover correct projected fields and safe completions, not just parser matches.

## Context
- Read `RESEARCH.md` here, `backend/src/policies/address.js`, `backend/test/support/addressHarness7.js` and `backend/eval/replay.js:46–66` (pure export only).
- Confirm `git branch --show-current` is `feat/accuracy-v2` and `git diff --exit-code e6f4f9c -- backend/src` is clean before starting. Stop on mismatch. No protected data access or discovery (including sealed/, pilot, gold, historical holdouts), replay CLI, fixture loaders, DB, network, or edits to existing tests, labels, evaluator or methodology.
- PowerShell from root, one command per invocation. Set process TEMP and TMP to `D:\DevCache\temp`, npm_config_cache to `D:\DevCache\npm` for each run. Verify then commit each task separately and confirm with `git log -1 --oneline`.

## Tasks

<task type="auto">
  <name>Freeze new synthetic controls and measure untouched production</name>
  <files>backend/test/address5B.test.js, .gsd/phases/7/5B/BEFORE.md</files>
  <action>
    Predeclare fresh inputs, expected per-turn fields, prompts, lookup decisions, review and exact dispatch turn/payload or no write. Pair clean forms with punctuation/filler, colon boundaries, folded spaces/native digits, split house/line and multilingual variants. Include partial drafts, residual clause, single-role alternatives with clear siblings, competing destinations, withdrawal, correction plus assent, stale approval, city mismatch and changed/mismatched PIN evidence. Include a successful reattempt and a corrected stale one via in-memory context override.
    Drive addressChat with observeTurn through real orchestration. Call exported officialPrediction(events,{initialized:true}) on actual event prefixes, never synthesized events. Check state/provenance independently of projected line1, landmark, pincode and outcome (projection can retain old fields). Collect all rows before assertions; separate span/retention tests named “capture” from flow tests. Freeze test hash, denominators and anonymous observed counts (correct/wrong/missing per field, lookups, targeted prompts, proposals, exact/missed/incorrect writes and unsafe actions) before any production edit.
  </action>
  <verify>
    npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5B.test.js
    Get-FileHash backend/test/address5B.test.js
  </verify>
  <done>Complete baseline recorded; expected behavioral reds reproduce losses, not harness/import errors. Stop if not reproduced. Freeze inputs and assertions unchanged.</done>
</task>

<task type="auto">
  <name>Repair local spans and same-destination retention</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js</files>
  <action>
    Carry exact UTF-16 boundaries in the same normalized local turn through fragment cleanup, splits and appends; verify slices, never infer from discarded suffixes or search globally. Keep span, role, revision, binding and non-overlap checks. Replace blanket unresolved paths for bounded uncertainty with field-local disputes: clear affected value/source only, retain independently proved current and prior siblings tentatively. Avoid destination rotation from blank keys. Persist unresolved residue as a review blocker until specifically resolved; never silently discard it, substitute shipment city for disputed city, combine properties or revive withdrawn evidence. Quarantine genuinely competing destinations. Keep reviseAddress invalidation; change state only as necessary. No example-specific patterns.
  </action>
  <verify>npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5B.test.js -t capture</verify>
  <done>Capture subset runs green: exact normalized spans, supported siblings present in draft/events, disputed values not promoted, no cross-destination carryover.</done>
</task>

<task type="auto">
  <name>Verify clarification, review and execution in one comparison</name>
  <files>backend/src/conversation/orchestrator.js, .gsd/phases/7/5B/1-SUMMARY.md</files>
  <action>
    Reuse existing draft/lookup and approval paths, patch only demonstrated gaps. Look up a newly supported unique six-digit PIN even on incomplete drafts; never choose between alternatives. Ask for the missing/disputed field in the current language. Block proposal and execution on unresolved ambiguity or incompatible evidence. Any correction voids approval; require complete grounded current destination, matching positive serviceability, new masked revision summary, subsequent explicit consent and fresh matching lookup at execution. No stale or same-turn assent. Preserve structured input and reattempt behavior.
    Compare identical controls against BEFORE by stage and field, including wrong additions, missed positives and negative controls. Report actual commands/results and limitations. Stop on regressions or unresolved gaps; no second tuning cycle. Parent alone runs the independent sealed comparison once.
  </action>
  <verify>
    Get-FileHash backend/test/address5B.test.js
    npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5B.test.js test/policy-address.test.js test/addressSafety5A.test.js test/policy-reattempt.test.js
    git diff --check
  </verify>
  <done>Hash unchanged, focused suites green, correct projected fields increased with no new incorrect fields, exact positive writes only after consent, zero unsafe writes and both reattempt paths preserved.</done>
</task>

## Must-Haves
- [ ] Clear siblings survive local ambiguity; lookup and clarification do not authorize a write.
- [ ] Only fresh, fully grounded and explicitly approved proposals execute.

## Success Criteria
- [ ] Frozen before/after evidence and serial public checks meet task gates. No independent score or release claim.
