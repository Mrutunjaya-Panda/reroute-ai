---
phase: 7
plan: fix-1-withdrawal
wave: 4
depends_on: [fix-1-generalization]
gap_closure: true
autonomous: true
plan_checker: PASSED
type: tdd
files_modified:
  - backend/test/withdrawal7.test.js
must_haves:
  truths: [Independent development failures reproduced before policy edits]
  artifacts: [backend/test/withdrawal7.test.js]
---

# Batch 1: freeze independent STOP development tests

## Objective
Reproduce STOP defects against `3705ca2` without inferring causes from aggregate scores. Tests only.

## Context
Approved autonomous Batch 1 STOP work on `feat/accuracy-v2` only. Read SPEC §7 and orchestrator turn order. Start with `git status -sb`. Use process TEMP/TMP `D:\DevCache\temp`, npm cache `D:\DevCache\npm`. Offline synthetic development inputs only. No research, holdouts, existing fixture edits, private data, installs, live services or production edits. No Batch 2 or release.

## Tasks

<task type="auto">
  <name>Prelabel fresh multilingual contrasts and test direct recognition</name>
  <files>backend/test/withdrawal7.test.js</files>
  <action>Before any run, lock explicit expected recognition and turn outcomes for fresh paired cases in each of English, Devanagari Hindi, Hinglish and Tamil. Include natural indirect but unequivocal withdrawal paraphrases, informal mixed-language word order and mixed scripts, channel modifiers (SMS, WhatsApp, phone), spoken calls/voice messages and written texts, opt out, unsubscribe and contact-list removal. Contrast inbound contact to the speaker with speaker-initiated contact and third-party recipients. Cover quoted requests, negated withdrawal, temporary pauses, delivery stops, item removal, competing actions and near-spellings with no fuzzy authority. Assert actual deterministic decisions, not keyword presence. Exclude unresolved meanings before labeling; never relabel from output.</action>
  <verify>npm.cmd test --workspace backend -- withdrawal7.test.js --maxWorkers=1</verify>
  <done>Record direct positive/negative counts and mismatches per language; distinguish product failures from harness errors. Keep all cases and labels fixed.</done>
</task>

<task type="auto">
  <name>Exercise real turns and freeze the red baseline</name>
  <files>backend/test/withdrawal7.test.js</files>
  <action>Reuse the locked matrix with real orchestration and in-memory collaborators. Include pending proposal then withdrawal then assent. Assert immediate durable suppression, pending automation canceled, only one successful opt-out dispatch, one acknowledgement then silence and no pending write. Controls must not falsely suppress, cancel or approve. Record first failing boundary for each defect. After verifying expected RED, record the test-only commit and blob ID in the summary; resolve HEAD after commit. No policy edits.</action>
  <verify>
    npm.cmd test --workspace backend -- withdrawal7.test.js --maxWorkers=1
    git diff 3705ca2 --exit-code -- backend/src
    git hash-object backend/test/withdrawal7.test.js
  </verify>
  <done>All cases run; per-language failures reproducible without harness errors. Block implementation without independent product reproduction or if baseline drifted.</done>
</task>

## Must-Haves
- [ ] Direct and real-turn evidence, unchanged production baseline and immutable test reference. After commit confirm `git rev-parse HEAD:backend/test/withdrawal7.test.js` matches the verified blob in `fix-1-withdrawal-SUMMARY.md`.

## Success Criteria
- [ ] Verified RED handed to `fix-1-withdrawal-policy` only; safety gate remains open.
