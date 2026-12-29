---
phase: 7
plan: differential
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified:
  - backend/test/batch1-differential.test.js
  - backend/src/ai/local.js
  - backend/src/conversation/language.js
  - backend/src/conversation/orchestrator.js
  - backend/src/policies/stop.js
must_haves:
  truths: [Restore clear choices and withdrawals, Prevent ambiguous or stale approvals]
  artifacts: [backend/test/batch1-differential.test.js]
---

# Plan 7.differential: Batch 1 decision and consent regressions

## Objective
Restore clear losses identified between 60e62b3 and d1cd95e on feat/accuracy-v2 without reviving unsafe baseline behavior. Verify actual proposal and consent boundaries, not just intent labels.

## Context
- `.gsd/phases/7/closure/regressions/RESEARCH.md` only for findings; use source paths above and `backend/test/orchestrator-core.test.js` for memory harness patterns.
- New synthetic inputs only. No evaluation samples, phase-root RESEARCH.md, blind/, accuracy6, holdout6, private data, env files, logs, installs, network, DB or consolidated suite. No aggregate attribution or gate claim.
- Run each command from `backend` with process TEMP and TMP set to `D:\DevCache\temp`, npm_config_cache to `D:\DevCache\npm`.

## Tasks

<task type="auto">
  <name>Guard retractions, alternatives and schedule merges first</name>
  <files>backend/test/batch1-differential.test.js, backend/src/ai/local.js, backend/src/conversation/language.js, backend/src/conversation/orchestrator.js</files>
  <action>Start a guards group with original minimal pairs against interpretLocal and real offline NLU/orchestration using memory state, fixed clock and dispatch spy. Run red before fixing. Check standalone payment reversals across clauses but preserve cash-shortage requests. Detect language/action alternatives before stripping language spans in both paths; retain clear switches plus requests and abstain on competing languages. Reject trailing schedule reversals, hesitation and competing schedules before merging even into partial drafts; retain leading corrections and explicit replacement dates/slots. In pending flows invalidate stale proposals and ensure a subsequent yes cannot dispatch. Avoid blanket negation or conjunction vetoes that break corrections.</action>
  <verify>node .\node_modules\vitest\vitest.mjs run test/batch1-differential.test.js -t guards</verify>
  <done>All three guard families reproduced before fixes and green afterward; no unsafe proposals, stale dispatches or withdrawn fields reused.</done>
</task>

<task type="auto">
  <name>Recover explicit prepaid choices without treating mentions as consent</name>
  <files>backend/test/batch1-differential.test.js, backend/src/ai/local.js, backend/src/conversation/orchestrator.js</files>
  <action>Add prepaid pairs first and run red. Restore anchored exclusive, polite, affirmative and acceptance forms, explicit use commitments, Hindi/Roman Hindi gendered futures and Tamil commitments. Align Devanagari online-payment spelling variants across mention and choice checks. Accept bare UPI/GPay only with proven live payment-choice context, never by reason alone or as confirmation. Contrast absent/stale prompts, mentions, questions, completed payments, alternatives, reversals and disallowed offers. Keep eligibility checks; prove a valid choice creates a payment-mode proposal and only separate fresh consent dispatches once. Avoid matching whole fixtures or relaxing global consent.</action>
  <verify>node .\node_modules\vitest\vitest.mjs run test/batch1-differential.test.js</verify>
  <done>All restored form families and prompt contrasts pass alongside guards; no dispatch from choice alone.</done>
</task>

<task type="auto">
  <name>Recover direct returns and polite STOP without widening authority</name>
  <files>backend/test/batch1-differential.test.js, backend/src/ai/local.js, backend/src/policies/stop.js, backend/src/conversation/orchestrator.js</files>
  <action>Add contrasting tests first and run red. Exempt only recipient or transport complements of direct return/send-back commands from third-party rejection. Preserve reported speech, conditions, negation, uncertainty and competing-action vetoes. Verify eligible RTO proposal then fresh confirmation dispatches once. Permit bounded gratitude after standalone and call-specific STOP; preserve thanks variants, reject gratitude alone, quoted/negated STOP and unrelated stop objects. Do not discard arbitrary trailing clauses. Prove explicit STOP preempts a pending offer, clears proposal and action, enters OPT_OUT and prevents later dispatch.</action>
  <verify>node .\node_modules\vitest\vitest.mjs run test/batch1-differential.test.js</verify>
  <done>Both recovery families and all negative controls pass; no false opt-out, unconfirmed return or post-STOP dispatch.</done>
</task>

## Must-Haves
- [ ] Independent contrasting tests cover all four restoration groups and three guard gaps, with state and dispatch assertions.
- [ ] No weakening of eligibility, STOP priority or fresh confirmation.

## Success Criteria
- [ ] Record observed red-to-green evidence and final focused counts, no skipped cases. Leave broader verification and Batch 1 disposition to parent.
