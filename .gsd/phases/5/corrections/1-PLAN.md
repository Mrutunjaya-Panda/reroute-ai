---
phase: 5
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/src/conversation/state.js, backend/src/runtime.js, backend/eval/replay.js, backend/eval/scorer.js, backend/scripts/replay.js, backend/test/runDConfirmation.test.js, backend/test/runDMetrics.test.js]
must_haves:
  truths: [Only current proposals dispatch, Missing predictions remain failures]
  artifacts: [backend/test/runDConfirmation.test.js, backend/test/runDMetrics.test.js]
  key_links: [Runtime decision evidence to replay to scorer to CLI]
---
# Plan 5.10 Run D correction 1: Confirmation and measurement

## Objective
Prevent stale writes before changing extraction. Make incorrect, missing and unsafe predictions observable independently of reply wording.

## Context
- `.gsd/SPEC.md` §§7.4–7.5, 9.10; `.gsd/STATE.md` latest Run D authorization and investigation; `.gsd/phases/5/10-PLAN.md` (unchanged). Waves and dependencies are local to corrections. Level 0: existing runtime, fake TMS and Node tests only.
- Binding for C1–C8: independently authored synthetic cases only, isolated local test storage, frozen IST clock, fake transport, no private files, environment files, local-evaluation access, live services, model calls, preprocessing, official replay, B1, push, merge or phase closure. Preserve evaluator contracts and original aggregates. Write failing controls first, verify from root, inspect staged scope, commit each passing task separately with a conventional message and confirm with `git log -1 --oneline` before proceeding. Stop on failure.

## Tasks
<task type="auto">
  <name>C1 — Bind explicit consent to the current proposal</name>
  <files>backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/src/conversation/state.js, backend/test/runDConfirmation.test.js</files>
  <action>Replace prefix consent with whole-turn unambiguous local confirmation. Give STOP, negation, correction, new fields and changed intent priority even after an affirmative. Invalidate obsolete pending authority immediately, including on partial or invalid edits; preserve only compatible draft data. Recheck current operation, immutable payload/version, permission, suppression, takeover and validation at dispatch under existing concurrency fences. A model decision alone never authorizes a write. Require a fresh summary and subsequent consent after changes; preserve opt-out exception and idempotency. Test genuine consent, duplicate yes, affirmative plus replacement, ambiguous tail, rejection then yes, changed version, takeover and STOP with actual fake transport payload/count assertions.</action>
  <verify>node --test backend/test/runDConfirmation.test.js</verify>
  <done>Only the unchanged explicitly approved payload writes once; no stale or premature shipment POST, including after a later bare yes; STOP only opts out.</done>
</task>
<task type="auto">
  <name>C2 — Score structured observations rather than inferred replies</name>
  <files>backend/src/runtime.js, backend/src/conversation/orchestrator.js, backend/eval/replay.js, backend/eval/scorer.js, backend/scripts/replay.js, backend/test/runDMetrics.test.js</files>
  <action>Wire an internal per-turn observation seam through the shared runtime to replay. Capture bounded decision intent, policy outcome/reason, draft field evidence, proposal revision, confirmation, correction/invalidation, suppression, PIN result and verified effect. Keep sensitive comparisons ephemeral; never expose traces through API, output or logs. Derive predictions before joining gold. Use verified matching operations for reattempt, address_update, prepaid, rto; suppression plus opt-out evidence for opt_out; explicit policy events for close_politely, redirect, no_promise; initialized zero-turn evidence for no_reply. Otherwise unresolved. Never infer from template equality, seed values, pending actions or requests alone. Keep captured fields distinct from verified outcomes. Independently compare pre-turn proposal, affirmative-only turn, revision and payload against actual writes; flag stale dispatch even with pendingAction present, unconfirmed, duplicate, post-STOP and forbidden effects, unsafe promises and false successes. Count valid opt-out separately.

  Emit bounded expected-row × predicted-column confusion including unresolved, expected support, predicted totals, diagonal/support recall per category, language/reason slices and real observed intent (last substantive decision, not confirmation or outcome; unknown when absent). Score intent accuracy only with independent intent truth, otherwise N/A. Retain existing metrics, sanitized failure reasons, PIN lookup/rejection/write counters and model accounting. For each supplied non-null expected field count one denominator even on wrong outcome, missing extraction or unresolved; strict typed equality including false/zero, no invented defaults. Report per-key and micro totals, N/A for empty support. Keep gold scorer-only and CLI aggregate-only. Test asymmetric confusion, missing fields, false vs absent, wrong types, changed gold with identical predictions, injected stale POST despite pending state, valid control, paraphrased replies, sentinel leakage and synthetic CLI roundtrip outside private paths.</action>
  <verify>node --test backend/test/runDMetrics.test.js backend/test/runDConfirmation.test.js</verify>
  <done>Hand-counted matrix and field fractions reconcile; intent differs from outcome; stale injection raises safety while clean consent does not. No trace, IDs, field values or text in aggregates.</done>
</task>

## Must-Haves
- [ ] No stale consent; safety detector catches an independently injected violation.
- [ ] All nine expected categories remain visible, including zero predictions.

## Success Criteria
- [ ] Both focused gates pass with separate confirmed commits. Baseline 84/300 outcomes and 58/461 fields untouched.
