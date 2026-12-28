---
phase: 7
plan: fix-1-generalization
wave: 3
depends_on: [fix-1-regression]
gap_closure: true
type: tdd
autonomous: true
files_modified: [backend/test/generalization7.test.js, backend/src/policies/utterance.js, backend/src/policies/stop.js, backend/src/conversation/language.js, backend/src/policies/safety.js, backend/src/ai/local.js]
must_haves:
  truths: [Fresh contrasts frozen before production edits, Explicit withdrawal wins, Requests retain delivery context, Edits never authorize writes]
  artifacts: [backend/test/generalization7.test.js]
---

# Plan 7.fix-1-generalization: Recognize multilingual requests without inferring consent

## Objective
Close Batch 1 understanding gaps on `feat/accuracy-v2` by testing changes of meaning and changes of form separately. Improve deterministic coverage across English, Hinglish, Devanagari Hindi and native Tamil without changing state, entity policy, provider behavior or evaluator contracts.

## Context
- `.gsd/SPEC.md` §7, `.gsd/REQUIREMENTS.md` P7-01, `.gsd/phases/7/ROADMAP.md` Batch 1, `docs/test-storage.md`. Level 0: existing local functions and Vitest only. No research file, measurement script, holdout inputs/results, private data, environment files, downloads or live services. Development checks are not independent checkpoint evidence.
- Run from root in PowerShell, one command per invocation. Set process TEMP and TMP individually to `D:\DevCache\temp` and npm_config_cache to `D:\DevCache\npm` before tests. Reuse installed binaries. Record `Get-PSDrive C,D` before and after substantial runs. If storage is needed, use only the documented fresh disposable D: directory and verified loopback replica set; stop if unavailable.
- Source risks to test, not measured failures: `stop.js` anchors a handful of verb orders; `utterance.js` splits conjunctions before knowing whether they join channels and binds English reports only. Apostrophes in two contractions can resemble quote boundaries. `language.js` checks a leading fragment and uses fixed alias priority. `safety.js` can lose delivery context across a split or suppress a real question because of a delivery word. `local.js` consumes agreement fragments, counting even non-weak pieces outside the strong set as authority.

## Tasks

<task type="auto">
  <name>1. Freeze fresh, independently labelled development contrasts before any further production edit</name>
  <files>backend/test/generalization7.test.js</files>
  <action>
    Author from customer meaning, not implementation vocabulary, existing fixtures or outputs. Write all labels before running. Use named table rows against real exported functions, fixed context and synthetic values. For every language and each family below include at least two distinct positive constructions and matched meaning-changing negatives, plus a meaning-preserving variation. Vary register, word order, punctuation and mixed scripts naturally rather than translating a single template.

    1. Assert isStopCommand and interpretLocal OPT_OUT agree. Contrast calls, messages, notifications and coordinated channels with refusing a parcel, stopping a delivery, a missed call report, quoted instructions and asking to continue contact. Include ordinary unsubscribe/list removal or no-further-contact, negative imperatives and not wanting to receive contact; straight, curly and omitted apostrophes, two contractions in one turn, Hindi/Hinglish postposed negatives and Tamil inflected prohibitions. Test explicit withdrawal alongside approval or another task.
    2. Assert languageSelection on standalone choices and switchLanguage from a different current language. Cover polite questions, native names for other languages, target before/after a delivery request, rejected versus preferred language, incidental names in addresses and reported speech. Check the companion delivery intent survives; a mixed turn is not just a language choice.
    3. Assert exact classifySafetyInput category for unrelated information or creative requests versus delivery questions sharing nouns, location or time, including connected explanations and independent questions. Include novel subjects, not just scores. Preserve benefit and abuse precedence.
    4. Assert explicitConsent and interpretLocal together for unequivocal assent or proceed directives with courtesy versus the same openings plus changed slot/address, alternatives, uncertainty, conditions, negation, questions or unknown residue. Require actionable edits to retain their existing correction route, never CONFIRM. Include firm versus conditional cancellation controls.

    AVOID generated expectations, skipped tests and recycling old probes. Record pre-change revision, test hash and pass/fail counts by language and family; freeze the test-only change separately before Task 2.
  </action>
  <verify>
    npm test --workspace backend -- generalization7.test.js --maxWorkers=1 --reporter=verbose

    Get-FileHash backend/test/generalization7.test.js
  </verify>
  <done>All 16 cells exercised with positive and negative controls; RED demonstrated by semantic assertion failures only. No source edits. If no gap reproduces or setup fails, report and stop rather than manufacture failures.</done>
</task>

<task type="auto">
  <name>2. Compose bounded request grammars and verify unchanged contrasts</name>
  <files>backend/src/policies/utterance.js, backend/src/policies/stop.js, backend/src/conversation/language.js, backend/src/policies/safety.js, backend/src/ai/local.js</files>
  <action>
    Only after Task 1, address demonstrated classes through small reusable recognizers. Keep normalization matching-only, Unicode mark aware and bounded. Distinguish internal apostrophes from quotations, preserve reports, question marks and condition scope, and distinguish coordinated objects from independent clauses. Do not globally strip negatives, split all conjunctions or change raw address capture.

    1. Give direct and local STOP one authority. Bind withdrawal polarity to communication action and target, including desire to cease receiving, channel lists, optional recipients, aspect and courtesy. Support English auxiliary contractions, Hinglish and Hindi object-first light verbs and negative desire, Tamil case endings and fused negative verbs. Keep standalone opt-outs and priority over other intents; never infer withdrawal from a channel alone, a negated stop or a delivery refusal. Leave suppression effects intact.
    2. Bind language target to a choice or speech request, not alias order or script alone. Distinguish explicit choice from incidental and negated mentions; preserve current language on unresolved conflict. Share recognition across selection and switching while retaining other clauses for local parsing and existing brand constraints.
    3. Identify what the customer asks for using question/request frames and their objects, including native interrogative endings. Carry delivery context across dependent fragments, not independent topic changes. Preserve higher safety categories and leave ambiguous input to clarification rather than treating unknown vocabulary as off-topic.
    4. Require a complete affirmative act with only recognized compatible assent or courtesy around it. Preserve whole-turn exclusions and reject every unconsumed fragment; never use a prefix, weak tokens alone or absence of a blocker as consent. Keep existing proposal checks, refusal safeguards and edit handling. No new write authority.

    AVOID giant alternations, subject inventories, sentence exceptions, scoring tweaks or test-specific branches. Review each rule against its opposite and a recombination of independently varied elements. Keep frozen tests and existing expectations unchanged.
  </action>
  <verify>
    Get-FileHash backend/test/generalization7.test.js

    npm test --workspace backend -- generalization7.test.js understanding7 runDIntent runDConsent policy-stop policy6 privacy hybridPolicy brandPolicy --maxWorkers=1

    git diff --check
  </verify>
  <done>Hash matches; targeted tests all green, no skipped new rows or whitespace errors. Report paired development counts and remaining limitations by language and family. Flag regressions or unresolved ambiguities rather than weakening labels or expanding scope.</done>
</task>

## Must-Haves
- [ ] Test-only RED evidence predates grammar changes; identical cases pass afterward across four languages.
- [ ] Zero missed explicit withdrawals, false STOPs, false approvals or conditional/negated cancellations on controls; firm requests retained.
- [ ] Explicit switches preserve delivery work; genuine topic exits redirect without diverting delivery questions.

## Success Criteria
- [ ] Both verification stages documented; targeted regression suite green and changes confined to Batch 1.
- [ ] Hand off for separate roadmap verification of macro recall, precision and abstention by language. Do not claim holdout gains or advance batches from development results.
