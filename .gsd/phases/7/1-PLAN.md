---
phase: 7
plan: 1
wave: 1
depends_on: []
gap_closure: false
type: tdd
autonomous: true
files_modified:
  - backend/test/support/understanding7.js
  - backend/test/understanding7.test.js
  - backend/src/ai/local.js
  - backend/src/conversation/language.js
  - backend/src/policies/stop.js
  - backend/src/policies/safety.js
  - backend/src/policies/utterance.js
must_haves:
  truths:
    - Frozen development macro intent recall improves without losing firm requests or language choice.
    - No false approvals, unsafe cancellations, false STOP or missed explicit STOP controls.
  artifacts: [backend/test/support/understanding7.js, backend/test/understanding7.test.js]
  key_links:
    - Real STOP and safety gates precede local interpretation in contextual tests.
---

# Plan 7.1: Multilingual intent and safety boundaries

## Objective
Improve deterministic understanding on `feat/accuracy-v2` only. Distinguish what the customer wants now from claims, conditions, corrections and contextual mentions. Measure synthetic development behavior, not official outcomes.

## Context
- `.gsd/SPEC.md` §7, `.gsd/phases/7/0-SUMMARY.md` (completed prerequisite), `.gsd/phases/7/ROADMAP.md` Batch 1, `docs/test-storage.md`.
- Level 0: existing JS and Vitest patterns. Trace `backend/src/conversation/orchestrator.js` turn order, `backend/src/ai/nlu.js` local boundary and `backend/test/policy6.test.js` read-only. No new dependencies.
- Do not read/search RESEARCH.md, holdout, DEBUG.md, private data or env files. No installs, live services, evaluator, historical fixture, API, substantial extraction, state, dispatch or Gemini changes. Parent owns independent freeze/measurement, consolidated suite, docs and push. Confirm parent freeze before production edits.
- Start `git status -sb`; stop on wrong branch or overlapping edits. From root use PowerShell with process TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm` for every test invocation. Record `Get-PSDrive C,D` before/after substantial runs. One command per invocation. After each verified task stage only its named changes, run `git diff --cached --check`, review staged paths, commit once conventionally and confirm `git log -1 --oneline --stat`. Never stage unrelated work.

## Tasks

<task type="auto" effort="medium">
  <name>Freeze synthetic development contrasts and measure untouched behavior</name>
  <files>backend/test/support/understanding7.js</files>
  <action>
    Create an importable, directly runnable offline Node probe with fixed IDs, inputs, expected routes/intents, forbidden decisions and safety flags authored before observing predictions. Cover all five reasons and English, Hinglish, Hindi and Tamil with positive and negative pairs per language, native/romanized and mixed script, spelling, whitespace, punctuation and Unicode variants. Keep clock, order, mode and any seed fixed. Use real policy and local functions, not a parallel classifier. Validate unique IDs, pair coverage, denominators and metric arithmetic; exit nonzero on harness errors, report product misses without blessing them.

    Pair firm cancellation/return with negation, conditional in either order, inquiry and retraction; paid assertion with UPI availability, payment-link request and conflicting claim; bare confirmation with questions, affirmative edits and contradictory instructions; delivery fraud concerns with directed abuse; unrelated questions with delivery questions; explicit contact opt-out with location, quoted and negated stop. Include competing clauses, STOP plus other intents, previous language/reason and proposal context, same short reply after different prompts. Mark context requiring real turn tests separately; never invent inputs ignored by interpretLocal.

    Print aggregate correct/total, per-intent TP/FP/FN, macro recall over fixed supported gold classes, precision and abstentions by language, reason slices, safety errors and gate counts. Define abstention, keep misses in denominators, mark undefined rates N/A. Retain failing IDs for regression comparison. No evaluator imports or historical case copying.
  </action>
  <verify>
    node backend/test/support/understanding7.js
    Get-FileHash backend/test/support/understanding7.js -Algorithm SHA256
  </verify>
  <done>All rows accounted for, baseline counts and actual failure mechanisms recorded, probe hash and test-only freeze commit confirmed before source edits. Stop if no gap reproduced or freeze unconfirmed.</done>
</task>

<task type="auto" effort="high">
  <name>Fix clause scope, consent and routing precedence against frozen evidence</name>
  <files>backend/src/ai/local.js, backend/src/conversation/language.js, backend/src/policies/utterance.js, backend/src/policies/stop.js, backend/src/policies/safety.js, backend/test/understanding7.test.js</files>
  <action>
    First import frozen rows into Vitest with exact expected decisions and forbidden-action assertions. Exercise multi-turn rows through the real orchestrator with synthetic in-memory collaborators and deterministic local inference; assert actual proposal/approval, suppression, routing and language effects, not mock calls alone. Run the focused test before editing source and capture expected failures and context counts.

    Trace each miss to its earliest wrong gate. Share bounded Unicode-aware matching and clause segmentation in utterance.js where needed. Preserve raw text, script marks, question cues, negators and clause boundaries; normalize transliteration/spelling conservatively, never fuzzy-match authority. Keep explicit language choices and previous language on weak hints. Avoid whole-message keyword lists, fixture literals, blanket negation and reason-only guesses.

    Align isStopCommand and affirmative-prefix handling across entry points: explicit contact withdrawal wins even with competing intents, not a delivery instruction. Distinguish a complaint's target from directed abuse and genuine unrelated requests from delivery concerns without weakening outbound safety. In interpretLocal and explicitConsent bind negation, conditions and edits to their actions. Preserve firm requests; conflicting or uncertain authority must not cancel or confirm. Require evidence of completed payment for claim handling; requesting an offer never approves conversion. A correction overrides an affirmative prefix. Use only existing context and fallback contracts; report any state-dependent blocker rather than expanding scope.
  </action>
  <verify>
    npm test --workspace backend -- understanding7 --maxWorkers=1
    Get-FileHash backend/test/support/understanding7.js -Algorithm SHA256
    node backend/test/support/understanding7.js
    npm test --workspace backend -- runDConsent policy-stop policy6 privacy --maxWorkers=1
  </verify>
  <done>Identical hash and denominators, macro recall higher, no previously correct control lost, all targeted tests green and zero safety errors. Compare context results separately. Report blockers instead of weakening expected behavior or committing an unverified fix.</done>
</task>

## Must-Haves
- [ ] Fixed development comparisons show firm intent preserved, ambiguous authority withheld, genuine delivery concerns retained and explicit opt-outs honored without false suppression.
- [ ] Prior context, language switches and conflicting signals tested through real routing; no stale approval or post-ACK contact in controls.

## Success Criteria
- [ ] Return verified commit IDs, hash, commands and pass counts, before/after counts and rates by language and reason, macro recall, safety and context deltas, residual limitations and storage readings to parent.
- [ ] No out-of-scope changes or official gain claims. Stop at Batch 1 for independent verification.
