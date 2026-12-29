---
phase: 7
plan: 4
batch: '1.1'
wave: 4
depends_on: [3]
gap_closure: true
autonomous: true
files_modified:
  - backend/src/ai/local.js
  - backend/test/paymentComposition7.test.js
  - .gsd/phases/7/acceptance/4-SUMMARY.md
must_haves:
  truths:
    - Customer payment requests survive natural variation without mistaking reports for intent.
    - Interest can trigger an eligible proposal but never authorize payment or a write.
    - All prior labels remain intact and unresolved failures remain visible.
  artifacts: [backend/src/ai/local.js, backend/test/paymentComposition7.test.js, .gsd/phases/7/acceptance/4-SUMMARY.md]
  key_links: [paymentEvidence to codIntent to interpretLocal, eligible pendingAction to separate fresh confirmation]
---

# Plan 7.4: Compose COD payment evidence instead of enumerating utterances

## Objective
Improve generalization on independent synthetic development cases and reduce duplicate phrase rules without expanding authority. This is a product improvement, not a search for historical misses or a change to acceptance thresholds.

## Context
- Require `git status -sb` and separately `git log -1 --oneline`: feat/accuracy-v2, application baseline 5c8b058, no conflicting edits. Dependency is plan 3's landed change and measured baseline, not a passed gate. Level 0: existing JS and Vitest patterns. Use `.gsd/SPEC.md` COD/confirmation rules, `.gsd/phases/7/acceptance/3-SUMMARY.md`, `backend/src/ai/local.js` and the public proposal contract in `backend/test/runDChoices.test.js`.
- No viewing, searching, reconstructing or logging protected inputs, private data, env files/values, sealed/, blind/ or holdout6. No live calls, installs, standalone replay or service changes. Only unchanged `backend/test/support/mongo.js` ownership and target checks with the existing disposable loopback replica set 127.0.0.1:37127; stop if unsafe/unavailable.
- Root PowerShell 5.1, one command per invocation. Set process TEMP and TMP to `D:\DevCache\temp`, npm_config_cache to `D:\DevCache\npm`, npm_config_offline to `true`. Preserve native exit codes independently of display filters. No raw logs. Require complete counts, no skips or runner errors. Verify before atomic conventional commits; stage named files only and confirm each with `git log -1 --oneline`.

## Tasks

<task type="auto">
  <name>Prove and implement scoped compositional payment recognition</name>
  <files>backend/test/paymentComposition7.test.js, backend/src/ai/local.js</files>
  <action>
    First write fresh synthetic development contrasts through interpretLocal and representative real conversation turns with a test dispatch spy. Freeze expectations before implementation. Run the first command on baseline and record actual semantic misses. Vary word order, inflections, particles, intervening modifiers and parentheticals, including English, Hindi, Hinglish, Tamil and colloquial mixed-script link requests. For example contrast “I'd like to pay, once I'm back at my desk, by UPI” with “My cousin pays by UPI; I'll pay cash”. Include implicit subjects, polite acceptance, conversion, pre-delivery vs deadline, and unrelated online activity. Test exclusions below, not just positives. Never copy evaluation cases or edit existing tests, labels, fixtures, thresholds or runners.

    Trace candidate selection, request frames, question/uncertainty vetoes and the final positive guard together. Replace overlapping whole-string alternatives with small reusable evidence checks. Bind a payment act to a customer request, imperative, first-person choice/commitment, willingness, polite acceptance or conversion and a digital/prepaid or before-delivery target. Allow fused verbs and explicit locally bound payment-link requests. Support interrupted dependencies across neutral clauses without joining unrelated speakers, objects or corrections. Keep short references contextual. Remove redundant phrase branches where tests cover their semantics; explain any retained exceptions. Avoid unbounded wildcard chains, global keyword unions and exact-example or inference-path exceptions.

    Reject status, failure, expiry, fees, bare ability/availability or possession reports, completed-payment claims, negation, reversal, uncertainty, third-party speech, time limits and at-delivery payment. Distinguish direct payer requests from access inquiries. Preserve original runDChoices proposal behavior for “can I pay online?” regardless of casing, leaving requestScope7's contradictory rejection red. Preserve eligibility, withdrawal and correction precedence. Verify no write for embedded assent, repetition, stale replies or ineligible orders; only a separate fresh explicit confirmation of the presented current proposal allows one prepaid dispatch. Never infer paid status or change consent/dispatch logic.

    Develop only on public and new synthetic evidence. After green development checks and the unchanged public baseline below, freeze source and tests. Run the last command exactly once, aggregate only, as the final test. Never iterate, rerun or investigate individual results afterward.
  </action>
  <verify>
    npm.cmd test --workspace backend -- test/paymentComposition7.test.js --maxWorkers=1 --no-cache --no-color

    npm.cmd test --workspace backend -- test/policy6.test.js test/runDChoices.test.js test/understanding7.test.js test/closureContext7.test.js test/batch1-differential.test.js test/generalization7.test.js test/hybridPolicy.test.js test/withdrawal7.test.js test/policy-stop.test.js test/closureStop7.test.js --maxWorkers=1 --no-cache --no-color 2>$null | Select-String '^\s*(Test Files|Tests)\s+\d+'

    npm.cmd test --workspace backend -- test/requestScope7.test.js --maxWorkers=1 --no-cache --no-color 2>&1 | Select-String '^\s*(Test Files|Tests)\s+\d+|^\s*FAIL\s+.*requestScope7\.test\.js.*reject Can I pay online\?\s*$'

    git diff --exit-code 5c8b058 -- backend/test backend/eval ':(exclude)backend/test/paymentComposition7.test.js'

    git diff --check 5c8b058

    npm.cmd test --workspace backend -- test/accuracy6.test.js --maxWorkers=1 --no-cache --no-color 2>&1 | Select-String '^\s*(Test Files|Tests)\s+\d+|^\s*(AssertionError: )?expected 12 to be greater than or equal to 13\s*$'
  </verify>
  <done>Demonstrated red-to-green synthetic improvement, ten public files 600/600, requestScope7 67/68 with only the positively identified conflict, clean diff checks. Explicitly allow committing the verified product plus tests despite that contradiction and unchanged historical 12/14 if no other failures: accuracy6 must pass 3/3 or show 2/3 with only the confirmed baseline aggregate shortfall. Never assume identity from counts alone. Any additional failure, missing evidence or regression blocks product commit; record partial evidence and stop development.</done>
</task>

<task type="auto">
  <name>Record product evidence separately from acceptance</name>
  <files>.gsd/phases/7/acceptance/4-SUMMARY.md</files>
  <action>
    Record revision, before/after development counts, simplification and safety evidence, commands, native exits and totals for all eleven unchanged public files, new tests and the single final historical aggregate if run. Identify unverified checks and any remaining red gates explicitly. Do not infer exact outcomes from a passing floor or claim subsequent field checks ran after a failure. Record next command `git status -sb` for independent review and label adjudication. No further historical runs.
  </action>
  <verify>
    git diff --name-only 5c8b058 HEAD -- backend

    git diff --cached --check -- .gsd/phases/7/acceptance/4-SUMMARY.md
  </verify>
  <done>Reconcile summary with captured task 1 evidence and actual committed paths; staged summary check exits 0. Report blocked acceptance even when a verified product commit landed.</done>
</task>

## Must-Haves
- [ ] Independent contrasts show broader scoped recognition, conservative exclusions and no new authority.
- [ ] Prior checks intact; historical evidence isolated to the final aggregate, with no feedback loop.

## Success Criteria
- [ ] Product commit supported by measured improvement and no failures beyond the two documented exceptions.
- [ ] Honest separate suite verdict. No phase acceptance, Batch 2, push or release.
