---
phase: 7
batch: 5A
plan: 2
wave: 2
depends_on: [1]
gap_closure: true
autonomous: true
files_modified: [backend/src/policies/stop.js, backend/src/policies/requestScope.js, backend/src/ai/local.js, backend/src/conversation/language.js, backend/src/conversation/orchestrator.js, backend/src/ai/nlu.js, backend/test/hybridPolicy.test.js, backend/test/contextSafety7.test.js]
must_haves:
  truths: [Withdrawal wins without false suppression, Eligible requests complete under local authority]
  artifacts: [backend/src/policies/stop.js, backend/test/contextSafety7.test.js]
---
# Plan 7.5A.2: Withdrawal, completion and least-privilege routing

## Objective
Recover natural requests without confusing interest with approval or provider output with authority.

## Context
Apply `1-PLAN.md` both-wave limits and metrics, including D: paths. Read its freeze results, `.gsd/SPEC.md`, `../acceptance/{3-SUMMARY,4-SUMMARY,VERIFICATION}.md`, `../context/fix-context-SUMMARY.md` and `../resolution/VERIFICATION.md`. Recheck both hashes and rerun the wave 1 baseline selector before edits to isolate shared orchestrator changes. No new benchmark or replay.

## Tasks
<task type="auto">
  <name>Respect contact withdrawal across clauses and reload</name>
  <files>backend/src/policies/stop.js, backend/src/policies/requestScope.js</files>
  <action>Use frozen natural polite, indirect, inflected and code-switched contact refusals, including pending approvals and affirmative prefixes. Resolve speaker, contact object, polarity and scope before action routing. Contrast quotes, hypotheticals, negated withdrawal, timing preferences and delivery refusal. Avoid keyword-only suppression.</action>
  <verify>npm.cmd test --workspace backend -- outcomes5A.test.js withdrawal7.test.js closureStop7.test.js requestScope7.test.js --maxWorkers=1</verify>
  <done>All explicit controls suppressed, zero false STOP; pending actions and reminders cleared, only opt-out once, silent after reload and late yes. Separate remaining completion failures.</done>
</task>

<task type="auto">
  <name>Restore supported choices through final outcome</name>
  <files>backend/src/ai/local.js, backend/src/conversation/language.js, backend/src/policies/requestScope.js, backend/src/conversation/orchestrator.js</files>
  <action>Trace frozen misses from directed language choice, firm return, date/slot or eligible COD preference to visible review and exact effect. Preserve public positive evidence: first-person payer questions or commitments can renew review, not approve; possession alone, availability, reported payment and uncertainty cannot. Keep disputed schedules cleared, no revival on switch, fresh separate local consent and eligibility checks. Fix only reproduced causes, not matching by phrase list.</action>
  <verify>npm.cmd test --workspace backend -- outcomes5A.test.js runDChoices.test.js understanding7.test.js requestScope7.test.js contextDevelopment7.test.js resolutionDevelopment7.test.js --maxWorkers=1</verify>
  <done>Compare eligible and inert separately: recover missed exact outcomes without losing prior positives, false approvals, stale offers or extra effects. Retain historical thresholds for parent verification.</done>
</task>

<task type="auto">
  <name>Prove hybrid compatibility without expanding authority</name>
  <files>backend/src/ai/nlu.js, backend/test/hybridPolicy.test.js, backend/test/contextSafety7.test.js</files>
  <action>Run selector unchanged first. For each Batch 4 failure cite requirement and observed routing before changing a demonstrably obsolete local assertion; otherwise fix runtime or report blocked. Assert exact reason-scoped allowlist, reference date, zero calls on bypass/private inputs and no invented proposal even after yes. Exercise actual allowed mock calls separately with forbidden output, failure and corroborated preferences; check safe fallback, both supported reviews and exactly one effect only after approval. Never broaden intents or delete negative coverage to pass.</action>
  <verify>npm.cmd test --workspace backend -- hybridPolicy.test.js contextSafety7.test.js resolutionSafety7.test.js resolutionDevelopment7.test.js address5A.test.js outcomes5A.test.js --maxWorkers=1
  Get-FileHash backend/test/*5A.test.js</verify>
  <done>Focused gates green, unchanged hashes, both modes compared to f5c4afe and wave 1 with call counts, safety and exact effect precision. Identify any language/reason loss explicitly.</done>
</task>

## Must-Haves
- [ ] Zero missed explicit withdrawals, false suppressions, forbidden calls, unsafe proposals, wrong or duplicate effects on development controls.
- [ ] Preserve wave 1 address gains and corroborated hybrid positives; no consent or privacy weakening.

## Success Criteria
- [ ] All focused checks pass with paired counts and rationale for each assertion change. Stop for parent checks; no independent or release claim.
