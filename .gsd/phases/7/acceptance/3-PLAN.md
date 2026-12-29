---
phase: 7
plan: 3
batch: '1.1'
wave: 3
depends_on: [2]
gap_closure: true
autonomous: true
files_modified:
  - backend/src/ai/local.js
  - backend/src/policies/requestScope.js
  - backend/src/conversation/orchestrator.js
  - .gsd/phases/7/acceptance/3-SUMMARY.md
must_haves:
  truths:
    - Direct customer payment capability, choice and commitment can request a proposal, not authorize it.
    - Ambiguity, availability alone, completed payment and timing inquiries cannot initiate conversion.
    - Every original selector including accuracy6 passes unchanged; the conflicting new assertion remains visible.
  artifacts: [backend/src/ai/local.js, .gsd/phases/7/acceptance/3-SUMMARY.md]
  key_links: [requestFrames to paymentEvidence and codIntent, PREPAID to eligible pendingAction to fresh confirmation to single dispatch]
---

# Plan 7.3: Restore payment interest without granting authority

## Objective
Replace only the unfinished task 3 of acceptance plan 2. At 058a149 its payment group passed 338/342; accuracy6 was not run. Recover the original behavior and measure all twelve files without disguising a contradictory assertion as either a passing check or a product regression.

## Context
- From root run `git status -sb` and separately `git log -1 --oneline`. Require feat/accuracy-v2, application baseline 058a149 and no conflicting changes. Dependency is plan 2's landed tasks 1–2, not its blocked gate. Level 0: existing JS and frozen tests. Read `.gsd/SPEC.md` confirmation rules, `.gsd/phases/7/acceptance/2-SUMMARY.md`, `.gsd/phases/7/acceptance/historical/RESEARCH.md` and relevant production branches.
- **Public contradiction:** original `runDChoices.test.js` requires “can I pay online?” to propose and await yes. New `requestScope7.test.js:99–103` (`reject Can I pay online?`) requires the opposite. Original wins for both. Keep both labels untouched. No case, backend, model, mock, fixture, runner or exact-string branch; no test edits, filtering, skips, threshold changes or expected-failure annotations.
- No inspecting, reconstructing or printing protected examples, individual historical results, sealed data or pilot inputs. No environment-file access, live requests, installs, service changes or standalone replay. Use only the existing disposable replica set at `127.0.0.1:37127` via unchanged `backend/test/support/mongo.js` target and ownership checks. Stop if unsafe or unavailable.
- Each PowerShell invocation: process TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`, npm_config_offline `true`. One command per invocation. Capture native exit status independently of display filters; never save raw output. Require complete file counts, nonzero test totals, zero skips and no runner errors. Verify before each atomic conventional commit and confirm separately with `git log -1 --oneline`.

## Tasks

<task type="auto">
  <name>Restore bounded positive evidence through the proposal path</name>
  <files>backend/src/ai/local.js, backend/src/policies/requestScope.js, backend/src/conversation/orchestrator.js</files>
  <action>
    Trace codIntent's candidate and generic-reference gates, uncertainPayment, question routing and paymentEvidence together. Distinguish a customer asking to pay by a stated method from asking whether a service exists. Recognize the former as a scoped positive even in question form; disambiguate only the bound modal, not other uncertainty in the turn. Preserve the final positive-evidence guard: historical removal was diagnostic only.

    Bind speaker, selection/preference, polite payment-link or conversion request or future payment commitment to the payment object within its clause. Support English, Hindi, Hinglish and Tamil, including natural inflections, object-first forms, implicit subjects marked by the verb, particles and modifiers. Validate independently with invented contrasts before historical verification. Keep generic references on existing fallback paths. Exclude mere availability, alternatives, attributed/conditional speech, ambiguity, negation, reversal, already paid, failure/status, fees, expiry and timing including payment at delivery. Do not combine unrelated clauses or infer intent from method words alone.

    Trace interpretLocal through prepaidOffer and pendingAction. Change shared frames or orchestration only if needed to consume the distinction. Preserve eligible COD and brand checks, concise renewal only in valid offer context, and a presented summary. Verify a question, choice, commitment, repeated request or embedded assent grants no write authority; a separate fresh explicit yes to that current proposal permits one dispatch. Corrections, stale or ambiguous replies cannot authorize. Do not broaden consent or dispatch logic. Use the unchanged original turn tests for behavioral proof; if coverage is missing, report the gap rather than assume safety.
  </action>
  <verify>
    npm.cmd test --workspace backend -- test/policy6.test.js test/runDChoices.test.js test/understanding7.test.js test/closureContext7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'

    npm.cmd test --workspace backend -- test/requestScope7.test.js --maxWorkers=1 --no-cache --no-color 2>&1 | Select-String '^\s*(Test Files|Tests)\s+\d+|^\s*FAIL\s+.*requestScope7\.test\.js.*reject Can I pay online\?\s*$'

    git diff --check
  </verify>
  <done>Original four files exit 0, including proposal-before-yes and single-write checks. Isolated new file exits 1 with exactly the named public conflict and every other case passing; retain red status. Combined five files account for 342 tests. Clean diff check. Freeze candidate. Any other failure blocks the fix commit, not collection of remaining safe evidence.</done>
</task>

<task type="auto">
  <name>Complete the unchanged selector set and record separate verdicts</name>
  <files>.gsd/phases/7/acceptance/3-SUMMARY.md</files>
  <action>
    Run the remaining seven files against the same frozen source even if the isolated file is red. Together with task 1 this is the full twelve-file selector, partitioned by file without excluding any assertion. Record revision, commands, exit codes, counts, confirmation evidence, limitations and next command. Compare to plan 2's original failures and unchanged accuracy6 historical floor (at least 13/14 outcomes); never infer exact score from a pass. Do not tune against protected failures. Report any original failure or other new failure separately as a blocker. If the public conflict cannot be positively identified, mark unresolved, never subtract a presumed failure.
  </action>
  <verify>
    npm.cmd test --workspace backend -- test/accuracy6.test.js test/batch1-differential.test.js test/generalization7.test.js test/hybridPolicy.test.js test/withdrawal7.test.js test/policy-stop.test.js test/closureStop7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'

    git diff --exit-code 058a149 -- backend/test backend/eval
  </verify>
  <done>Seven files exit 0; test and evaluator diff empty. Evidence covers all twelve unchanged files with zero original regressions and only the identified new assertion red. Otherwise record partial/blocked with actual counts.</done>
</task>

## Must-Haves
- [ ] Same meaning across casing and inference paths; scoped interest produces a proposal only. No write without fresh explicit confirmation.
- [ ] Original payment, language, withdrawal, hybrid and accuracy gates hold; no weakened exclusions or guard bypasses.

## Success Criteria
- [ ] All twelve files accounted for, eleven green and only the contradictory public case failing in the twelfth. Record product verdict separately from the still-red suite.
- [ ] Stop for independent verification and label adjudication. No phase acceptance, Batch 2 or release.
