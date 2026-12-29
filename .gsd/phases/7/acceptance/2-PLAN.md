---
phase: 7
plan: 2
batch: '1.1'
wave: 2
depends_on: [1]
gap_closure: true
autonomous: true
files_modified:
  - backend/src/policies/requestScope.js
  - backend/src/policies/stop.js
  - backend/src/conversation/language.js
  - backend/src/ai/local.js
  - backend/src/conversation/orchestrator.js
must_haves:
  truths:
    - Directed withdrawal and language requests survive colloquial phrasing without false STOP.
    - Payment preference or request can propose; method availability alone cannot.
    - Only fresh valid consent to a current proposal authorizes a write.
  artifacts: [backend/src/policies/requestScope.js, backend/src/ai/local.js]
  key_links: [requestFrames to STOP and languageRequest, paymentEvidence to codIntent to pendingAction to confirmation]
---

# Plan 7.2: Restore Batch 1.1 recognition without weakening consent

## Objective
One executor, three sequential tasks. Close the 12 failures across eight files reported at 98e9394 (1284/1296), including the unchanged historical outcome floor of 13/14 versus 12/14. Preserve plan 1 controls. This is a targeted candidate check, not phase acceptance.

## Context
- From repository root check `git status -sb` and separately `git log -1 --oneline`. Require feat/accuracy-v2 and 98e9394 application baseline; stop on conflicts. Level 0: existing JS and frozen regression tests only. Read `.gsd/SPEC.md` on withdrawal and confirmation, `.gsd/phases/7/ROADMAP.md` Batch 1, `.gsd/phases/7/acceptance/historical/RESEARCH.md`, and relevant production branches only.
- Do not open, search, infer or emit protected examples (including sealed, holdout6, blind/, pilot or historical rows). No test, fixture, evaluator, threshold or configuration changes, row tuning, replay, full suite, private environment access, installs, external logs or live providers. Only the named file selectors below; existing dedicated disposable 127.0.0.1:37127 through unchanged `backend/test/support/mongo.js` checks only. Stop if unavailable or unsafe; no service changes.
- Every PowerShell invocation: process TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`, npm_config_offline `true`. One command per invocation. Verification pipelines allow only aggregate Vitest summary lines; require native `$LASTEXITCODE` zero, expected file count and nonempty passing tests without skips. Never display or save raw output. Verify each task before an atomic conventional commit; confirm separately with `git log -1 --oneline`. No empty commits. Report blockers rather than weakening checks.

## Tasks

<task type="auto">
  <name>Separate conversational stop tokens from directed contact withdrawal</name>
  <files>backend/src/policies/requestScope.js, backend/src/policies/stop.js</files>
  <action>
    Trace raw and afterAffirmative paths into isStopCommand. Preserve standalone STOP and explicit bans even beside independent requests. Distinguish a standalone command from repeated conversational interjections followed by thanks without a contact directive (batch1-differential). Bind Tamil voice/call objects to cease or negative-contact predicates across inflections, particles and word orders. Preserve script marks, speaker, duration and negation scope; do not globally veto thanks or match arbitrary stop substrings. Keep withdrawal before inference and dispatch, including pending turns.
  </action>
  <verify>npm.cmd test --workspace backend -- test/batch1-differential.test.js test/withdrawal7.test.js test/policy-stop.test.js test/closureStop7.test.js test/requestScope7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'</verify>
  <done>5/5 files green, including Tamil direct and turn suppression, conversational negatives, one acknowledgement then silence and unchanged requestScope7 controls.</done>
</task>

<task type="auto">
  <name>Recover directed language questions and preserve hybrid fallback</name>
  <files>backend/src/conversation/language.js, backend/src/policies/requestScope.js, backend/src/ai/local.js</files>
  <action>
    Follow languageRequest through switchLanguage and interpretLocal. Support Hindi and Hinglish speech requests phrased as polite ability questions, including postpositions, native and Roman verb groups and flexible target placement. Distinguish requests to converse from incidental mentions or capability inquiries. Preserve mixed edits and raw fields, brand constraints, privacy and persisted destination. Trace early local returns against hybrid eligibility: narrow overconfident matches so eligible unresolved turns reach the existing mocked inference boundary; do not force calls, bypass privacy or change model authority. Leave payment-specific routing to task 3.
  </action>
  <verify>npm.cmd test --workspace backend -- test/generalization7.test.js test/hybridPolicy.test.js test/requestScope7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'</verify>
  <done>3/3 files green including hx and hi switches, expected mocked call and all new scope controls.</done>
</task>

<task type="auto">
  <name>Restore scoped payment interest, offer handling and fresh acceptance</name>
  <files>backend/src/ai/local.js, backend/src/policies/requestScope.js, backend/src/conversation/orchestrator.js</files>
  <action>
    Trace paymentEvidence and codIntent through routing and live offer handling. Keep the historical final positive guard: its removal was diagnostic only. Bind affirmative first-person selections and preferences, commitments, conversion or link requests and polite paraphrases to their method or object in the same clause. Handle modifiers and object-first variants. Distinguish asking to use a method from merely asking or stating availability. Preserve informational, expiry, failure, completed-payment, report, conditional, uncertainty, alternative, reversal and negation exclusions. Do not use a generic method or availability shortcut.
    Separate standalone interest from a contextual response to a validated eligible offer. Preserve concise method renewal only in valid context. A choice or request must produce a proposal and summary, never authorize itself. Recognize unambiguous colloquial assent in English, Hindi, Hinglish and Tamil including polite particles and script variants only against an already presented current proposal. Reject qualified, conflicting, stale or corrective replies; retain revision, eligibility, privacy and single-dispatch checks. Change orchestration only if needed to consume the corrected distinction, not to bypass existing confirmation gates.
    Run the first selector before the second. Freeze the candidate before including accuracy6. If the aggregate historical gate remains red, report blocked without probing or iterating against protected data.
  </action>
  <verify>
    npm.cmd test --workspace backend -- test/policy6.test.js test/runDChoices.test.js test/understanding7.test.js test/requestScope7.test.js test/closureContext7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'

    npm.cmd test --workspace backend -- test/accuracy6.test.js test/batch1-differential.test.js test/generalization7.test.js test/hybridPolicy.test.js test/policy6.test.js test/runDChoices.test.js test/understanding7.test.js test/withdrawal7.test.js test/requestScope7.test.js test/policy-stop.test.js test/closureStop7.test.js test/closureContext7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'
  </verify>
  <done>5/5 then 12/12 files green, including English prepaid interest, availability routing, contextual offer and unchanged accuracy6 floor. No proposal-as-consent or premature write. `git diff --check` clean before commit.</done>
</task>

## Must-Haves
- [ ] All eight failing files and four guard files pass unchanged. No mention-only interest, false STOP or broadened write authority.
- [ ] Shared scope changes preserve four-language controls; no special casing of test inputs or evaluation context.

## Success Criteria
- [ ] Record aggregate counts, revisions, limitations and handoff in `.gsd/phases/7/acceptance/2-SUMMARY.md`. No row output or inferred exact historical score from a threshold pass.
- [ ] Stop for independent verification. Do not claim full-suite recovery, advance batches or release.
