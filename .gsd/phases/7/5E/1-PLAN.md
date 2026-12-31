---
phase: 7/5E
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/test/refusal5E.test.js, .gsd/phases/7/5E/1-SUMMARY.md]
must_haves:
  truths: [Only firm customer decisions enter return review, Only separate matching consent permits RTO]
  artifacts: [refusal5E.test.js, 1-SUMMARY.md]
  key_links: [interpretLocal → refusal review, explicitConsent → CONFIRM → validated dispatch]
---

# Plan 7/5E.1: Separate refusal from temporary inability and consent

## Objective
Recover clear multilingual cancellations without turning delivery constraints or ambiguous replies into returns.

## Context
`feat/accuracy-v2` at `f13c4eb`; read `.gsd/SPEC.md` §CUSTOMER_REFUSED, `.gsd/phases/7/5E/RESEARCH.md`, task files and read-only `backend/src/policies/refusal.js`, `backend/src/tms/intent.js`.

Repo root, process-only TEMP/TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`. Synthetic development only; no sealed or private data, environment files, services, installs, replay or full suites. Verify and commit each task separately.

## Tasks

<task type="auto">
  <name>Scope refusal to the speaker, action and order</name>
  <files>backend/src/ai/local.js, backend/test/refusal5E.test.js</files>
  <action>Add small paired controls first across English, Hinglish, Hindi and Tamil. In refusalIntent bind negation to its clause and object: distinguish rejecting the parcel from negating cancellation or rejecting a slot. Recognize direct permanent refusal and affirmative cancellation including रद्द कर दें and வேண்டவே வேண்டாம். Require positive evidence, not missing schedule fields: inability even with unparsed timing, disputed ownership, reported speech, conditions, questions and conflicting choices cannot establish firm intent. Preserve explicit reattempt requests. Avoid whole-message allowlists.</action>
  <verify>node --test --test-concurrency=1 backend/test/refusal5E.test.js</verify>
  <done>All firm controls yield CANCEL_ORDER; none of the contrasts do.</done>
</task>

<task type="auto">
  <name>Bind agreement to the current return review</name>
  <files>backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/test/refusal5E.test.js, .gsd/phases/7/5E/1-SUMMARY.md</files>
  <action>Use conversation state to clarify ambiguous denial once, then exit safely if unresolved. Firm intent opens review only. Accept whole-turn explicit assent naming the same return only on a later pending RTO turn; align consent and CONFIRM without relaxing generic agreement, invalidation, proposal validation or state recheck. Test real routing with in-memory effects: corrections, conditional/negated assent, stale or mismatched review, STOP suppression, abuse/handoff, reattempt and duplicate confirmation. Leave TMS unchanged. Record focused counts and limits.</action>
  <verify>node --test --test-concurrency=1 backend/test/refusal5E.test.js backend/test/policies-cod-refusal.test.js</verify>
  <done>Zero premature or unrelated RTO effects; separate valid assent produces exactly one refusal-coded return even after duplicate approval.</done>
</task>

## Must-Haves
- [ ] Firm decisions reach review; ambiguity, STOP, handoff and reattempt retain safe routing.
- [ ] No confirmation shortcut or TMS contract change.

## Success Criteria
- [ ] Both serial checks pass. Leave the frozen cohort untouched for one later independent verifier run.
