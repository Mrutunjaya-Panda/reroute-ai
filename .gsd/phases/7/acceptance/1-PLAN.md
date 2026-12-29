---
phase: 7
plan: 1
batch: '1.1'
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified:
  - backend/test/requestScope7.test.js
  - backend/src/policies/requestScope.js
  - backend/src/policies/stop.js
  - backend/src/conversation/language.js
  - backend/src/ai/local.js
must_haves:
  truths:
    - Explicit withdrawals suppress immediately without false suppression.
    - Directed language choices persist independently of edits and consent.
    - Positive prepaid choices reach a proposal, never self-authorize.
  artifacts: [backend/test/requestScope7.test.js, backend/src/policies/requestScope.js]
  key_links: [requestScope to stop and language and codIntent, real orchestrator to in-memory dispatch recorder]
---

# Plan 7.1 — Batch 1.1: Recognize directed requests in context

## Objective
Close the recognition gaps behind six missed withdrawals, zero switch hits and a 12/14 synthetic outcome score (minimum 13). Recover positive evidence without weakening exclusions. Produce a candidate, not an acceptance verdict.

## Context
- Start with `git status -sb` and separately `git log -1 --oneline`. Only `feat/accuracy-v2`, application baseline `8f9d49c`; stop on conflicting changes. Level 0: existing JS/Vitest patterns, no dependencies.
- Read `.gsd/SPEC.md` §§ STOP, confirmation and local inference; `.gsd/phases/7/ROADMAP.md` Batch 1; `.gsd/phases/7/VERIFICATION.md` lines 1–39; `.gsd/phases/7/acceptance/RESEARCH.md` and `.gsd/phases/7/acceptance/historical/RESEARCH.md`. Inspect listed production files plus `backend/src/policies/utterance.js` and relevant branches of `backend/src/conversation/orchestrator.js` only as needed.
- No individual historical or evaluation inputs, phase-root RESEARCH.md, blind/sealed sets, holdout6, pilot, env files, old test data or logs. No installs, DB, live calls, broad test discovery commands, replay, scoring or fixture changes. Parent owns consolidated and independent checks.
- From repo root use PowerShell with TEMP and TMP both `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`, npm_config_offline `true` for every invocation (set process variables in each shell's setup). Run commands separately. Verify then commit each task atomically and confirm with `git log -1 --oneline`. Record counts, limitations and handoff in `.gsd/phases/7/acceptance/1-SUMMARY.md`.

## Tasks

<task type="auto">
  <name>Freeze fresh minimal pairs and turn-level expectations before implementation</name>
  <files>backend/test/requestScope7.test.js (new)</files>
  <action>
    Create Vitest groups named withdrawal, switch and prepaid. Independently author at least one contrasting pair per group per English, Hindi, Hinglish and Tamil; include native informal forms, Roman variants and mixed scripts. Vary target position, politeness, punctuation, intervening particles and clause order while holding meaning fixed; flip speaker, polarity, object or condition while keeping keywords. Include joined and separated clauses, quoted reports after colons, real questions vs polite requests, and unrelated edits. Use literal expected outcomes, not production predicates as oracles. Cover the distinctions in tasks 2–3, including fresh combinations withheld from rule design.
    Exercise isStopCommand(afterAffirmative(text)), languageRequest/switchLanguage and interpretLocal, plus real createOrchestrator turns with fixed clock, synthetic state, in-memory storage, stub external boundaries and record operation bodies, state at dispatch and replies. Check suppression before dispatch, jobs/proposal cleared, only opt-out once, one ACK then silence even after assent; negatives stay unsuppressed. Check actual switch target, next reply and retained language, mixed edit fields, private address bypass, brand fallback and no stale confirmation. For eligible COD check current summary and zero writes until separate valid confirmation, then one payment-mode operation; negatives produce no prepaid proposal or unauthorized write. Include a pending-action correction. Avoid treating a label alone as proof of execution.
  </action>
  <verify>npm.cmd test --workspace backend -- test/requestScope7.test.js --maxWorkers=1 --no-cache</verify>
  <done>All three groups collect; document baseline pass/fail counts and genuine assertion gaps per group, no setup failures. Red assertions are expected only at this test-first checkpoint; freeze expectations without skips or expected-failure flags.</done>
</task>

<task type="auto">
  <name>Bind withdrawal directives to communication actions and their qualifiers</name>
  <files>backend/src/policies/requestScope.js (new), backend/src/policies/stop.js, backend/src/ai/local.js</files>
  <action>
    Build a small pure shared analyzer on existing normalization. Preserve raw offsets, script marks, questions, quotes and boundaries before folding punctuation. Return bounded predicate frames: speaker/addressee, action, objects, polarity, modality, time and covered spans. Carry attribution and conditions across punctuation or conjunctions where governed; distinguish a genuinely independent act. Account for residual words, not arbitrary substring windows or global vetoes. Use reviewed word stems, inflections, joined suffixes, contractions, colloquial spelling/transliteration variants and optional politeness across languages, not fuzzy matching or sentence allowlists.
    Wire into isStopCommand before safety/inference without losing standalone STOP. Compose lasting bans, cease requests, unwanted contact, removal and opt-out with calls, texts, notifications, channel lists, or contact verbs implying a channel. Support object-first, verb-first, interrupted and code-mixed directives and polite requests anywhere among other independent acts, including assent, benefit requests and edits. Distinguish prohibiting contact from negating cessation; reject shipment stops, temporary pauses, reports, examples, hypotheticals and unresolved scope. Do not let unrelated negation erase a clear withdrawal. In local routing keep contact-only timing out of delivery extraction while preserving independent delivery fields. Do not alter cancellation, consent, suppression machinery or provider authority.
  </action>
  <verify>npm.cmd test --workspace backend -- test/requestScope7.test.js -t withdrawal --maxWorkers=1 --no-cache</verify>
  <done>Nonempty withdrawal group green with zero missed or false suppressions, no spurious contact-date reschedule and exact operation, ACK and silence assertions passing.</done>
</task>

<task type="auto">
  <name>Resolve the requested language and recover affirmative prepaid selections</name>
  <files>backend/src/conversation/language.js, backend/src/ai/local.js, backend/src/policies/requestScope.js</files>
  <action>
    Reuse the frames in languageRequest and local routing instead of requiring both sides of a name to match fixed lists. Bind target aliases, native case endings and transliterated names to speech, writing, reply/channel directives, requests or preferences in either order. Resolve explicit correction to a unique positive target. Preserve supported short choices; reject reported, conditional, negated, competing, address and incidental mentions without hint-based override. Keep allowed-language selection independent of intent; standalone switches yield SWITCH_LANGUAGE, mixed edits retain business intent and raw fields. Never expose private spans or reinterpret residual assent as consent.
    In codIntent retain the final evidence gate and earlier safety exclusions. Extend evidence with scoped first-person selections (select, opt for, choose, prefer and equivalents), definite method commitments, conversion and directed link requests. Bind actor, action and method/link within the same request including intervening modifiers and object-first forms. Distinguish polite requests from availability/status questions. Retain legitimate concise options and no-cash plus independent requests. Guard all new paths against mere mentions, expiry, completion, failure, attribution, uncertainty, conditions, alternatives, reversal and negation. Completed payment still wins over a link request. No unconditional acceptance, generic keyword shortcut, lowered threshold or change to eligibility, revision checks or dispatch. The aggregate ablation identifies a gate, not the missing wording.
  </action>
  <verify>npm.cmd test --workspace backend -- test/requestScope7.test.js --maxWorkers=1 --no-cache</verify>
  <done>All three groups pass without skips. Correct persisted destinations and mixed fields, no false choices or approvals, separate confirmation before payment write, no withdrawal regression. Run `git diff --check` separately before committing.</done>
</task>

## Must-Haves
- [ ] Fresh positive and negative controls pass across four language modes; shared scope analysis drives all three decisions. No exceptions keyed to examples or evaluation context.
- [ ] STOP remains first; no false cancellation, suppressed follow-up, stale write, privacy bypass or model-only approval in local controls.

## Success Criteria
- [ ] Executor reports red-to-green evidence, candidate revision and remaining risks; no claim of independent recovery from local tests.
- [ ] Parent only: consolidated suite green including unchanged synthetic outcome minimum 13/14; independent replay shows zero missed explicit withdrawals and zero false STOP, cancellation, approval or prepaid predictions. Report switch hits, schedule errors, macro recall, precision and abstention by language against checkpoint. Keep Batch 1 open pending verification and approval; no Batch 2 or release.
