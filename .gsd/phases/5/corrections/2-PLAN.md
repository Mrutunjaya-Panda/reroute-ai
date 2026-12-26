---
phase: 5
plan: 2
wave: 2
depends_on: [1]
gap_closure: false
autonomous: true
files_modified: [backend/src/ai/local.js, backend/src/ai/nlu.js, backend/src/conversation/language.js, backend/src/conversation/orchestrator.js, backend/src/conversation/state.js, backend/src/conversation/templates.js, backend/src/policies/reattempt.js, backend/test/runDIntent.test.js, backend/test/runDSchedule.test.js]
must_haves:
  truths: [Language hints do not consume intent, Split schedule edits require fresh consent]
  artifacts: [backend/test/runDIntent.test.js, backend/test/runDSchedule.test.js]
  key_links: [Local interpretation to shared state to validated proposal]
---
# Plan 5.10 Run D correction 2: Multilingual intent and schedules

## Objective
Handle short and mixed-language turns without losing an action, a correction or a previously valid schedule component.

## Context
- `.gsd/SPEC.md` §§7.5, 9.4; `.gsd/STATE.md` Run D investigation; `.gsd/phases/5/10-PLAN.md`; `1-PLAN.md` binding execution rules and C1–C2 evidence. Offline synthetic tests only; verified atomic commit per task before dependents.

## Tasks
<task type="auto">
  <name>C3 — Separate language selection from substantive intent</name>
  <files>backend/src/ai/local.js, backend/src/ai/nlu.js, backend/src/conversation/language.js, backend/src/conversation/orchestrator.js, backend/test/runDIntent.test.js</files>
  <action>Use Unicode-aware matching and contextual local decisions for English, Roman Hinglish, Devanagari Hindi and native Tamil. Distinguish explicit language selection from script hints; update reply language without consuming content, including the initial choice state. Recognize schedule fragments, corrections, confirmation/denial, prepaid interest, ambiguous refusal and firm cancellation separately from STOP. Keep safety precedence and privacy bypass. Do not use sample-specific phrases, reason alone or permissive prefix matches. Test four-mode paraphrases, short native actions versus actual switches, mixed switch plus edit, ambiguous input and negated approval through real turns and C2 intent evidence.</action>
  <verify>node --test backend/test/runDIntent.test.js backend/test/runDConfirmation.test.js</verify>
  <done>Substantive short turns retain their intent in all four modes; explicit switches work, uncertain or negated turns cannot dispatch.</done>
</task>
<task type="auto">
  <name>C4 — Accumulate and correct validated reattempt choices</name>
  <files>backend/src/ai/local.js, backend/src/policies/reattempt.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/test/runDSchedule.test.js</files>
  <action>For both scheduling reasons resolve longest unambiguous relative forms first (day after tomorrow before tomorrow), plus explicit dates and three allowed slots across four modes. Resolve against message-time IST; persist absolute date and slot independently in either order. Partial edits replace only supplied fields; clear invalidated components and stale authority even for affirmative-prefixed corrections. Ask locally for missing/conflicting data. Enforce today through +3 excluding Sundays at proposal and dispatch, no invented cutoff. Repeat exact date and slot, then require C1 consent. Feed actual date offset and slot to C2. Test split orders, language changes, +2 vs +1, partial replacements, invalid slot, Sunday, +4, midnight rollover and duplicate confirmation with fake write inspection.</action>
  <verify>node --test backend/test/runDSchedule.test.js backend/test/runDIntent.test.js backend/test/runDConfirmation.test.js</verify>
  <done>Four-mode split and corrected schedules produce only the latest confirmed date/slot once; missing, expired or invalid choices re-ask without writes.</done>
</task>

## Must-Haves
- [ ] Language switching preserves compatible fields and never confirms a proposal.
- [ ] Both scheduling flows show correct structured extraction and verified effect evidence.

## Success Criteria
- [ ] Both focused gates pass and commits are confirmed; no replay or baseline changes.
