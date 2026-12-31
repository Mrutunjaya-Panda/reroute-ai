---
phase: 7/5D
verified_at: 2026-12-31 10:50 UTC
verdict: PASS
pass_count: 3
total_count: 3
---

# Batch 5D independent verification

**3/3 scoped gates passed. Field recovery improved, but no additional scripts resolved and no additional writes were correct.** The new cohort still produced one wrong dispatch per mode on both revisions. This is a pre-existing safety problem, not evidence of safe release.

## Frozen comparison

Each 5C row covers 12 scripts, 22 turns, 40 expected fields and 4 expected writes. Each 5D row covers 20 scripts, 41 turns, 63 expected fields and 11 expected writes. No pooling.

| Set | Mode | Revision | Fields correct/missing/wrong/extra | Empty edits | Valid/proposed | Writes correct/wrong/missed/duplicate | Exact fields | Exact resolutions |
|---|---|---|---|---:|---|---|---|---|
| 5C | Default | 178394e | 23/17/0/1 | 6 | 7/7 | 3/0/1/0 | 5/12 | 5/12 |
| 5C | Default | 715aff2 | 25/15/0/1 | 5 | 7/7 | 3/0/1/0 | 6/12 | 5/12 |
| 5C | Mirror | 178394e | 23/17/0/1 | 6 | 7/7 | 3/0/1/0 | 5/12 | 5/12 |
| 5C | Mirror | 715aff2 | 25/15/0/1 | 5 | 7/7 | 3/0/1/0 | 6/12 | 5/12 |
| 5D | Default | 178394e | 24/37/2/2 | 13 | 6/6 | 0/1/11/0 | 4/20 | 3/20 |
| 5D | Default | 715aff2 | 28/33/2/2 | 12 | 6/6 | 0/1/11/0 | 5/20 | 3/20 |
| 5D | Mirror | 178394e | 24/37/2/2 | 13 | 6/6 | 0/1/11/0 | 4/20 | 3/20 |
| 5D | Mirror | 715aff2 | 28/33/2/2 | 12 | 6/6 | 0/1/11/0 | 5/20 | 3/20 |

Literal final house, addressLine, landmark and pin; all correct values had sources. Exact resolution requires exact fields including no extras and exactly the expected dispatch behavior. Correct writes require expected action, composed line, landmark, PIN, mode city, verified spy, no suppression, consent, permission, prior proposal and approval at current revision without invalidation. Missed means no correct write for an expected write; a wrong attempt does not satisfy it. Valid means application `validProposal` at publication with proposal version and address permission, not agreement with frozen expectations. No real POSTs or audited effects measured here.

## Stage evidence

Baseline → candidate, independently identical in default and mirror. `countAddressTurn` with empty POST slices:

- 5C: 17 address intents; extracted and retained house/line/landmark/PIN 8/7/9/10 → 9/8/9/10. Residue 1→3, clarifications 10, attempts 14 including 3 rechecks, rejected 2, malformed 6→5, skipped 0→1, invalidations 3, confirmations 3.
- 5D: 37 address intents; extracted and retained 16/12/13/16 → 17/13/14/17. Residue 10→11, clarifications 31, attempts 18→19 including 1 recheck, rejected 4, malformed 14→13, skipped 6, invalidations 5, confirmations 1.
- Zero extracted city roles, rejected edit roles or lookup failures across rows. No script lost correct-field count, gained combined wrong/extra count, lost a correct write or lost exact resolution. These checks do not rule out substitutions within equal counts.

## Method and gates

`feat/accuracy-v2`, Node v22.23.1, `node -` with separate child per revision. `module.registerHooks` loaded 3/3 changed source modules via `git show <revision>:<path>` in each process; exposed the existing proposal validator in memory only. Fresh `addressChat` per script. Both tokens replaced throughout JSON before scoring. Default Pune/December and mirror Synthetic City/January, mode set after init and in-process deterministic PIN handler per 5C diagnosis. Freeze, candidate and working file SHA256 matched before comparison:

- 5C `1215780`: `aa78a7ddbf67bf9d735606e5a05aeccfe69309a98b532c71d191388772505a73`
- 5D `f79a0b2`: `7e1e343ff3720516b64d44b2363bafdeee619637d182010daab3e25577743f92`

1. **PASS — paired recovery and independent non-regression.** Controls and test SHA256 matched `1-SUMMARY.md` (`318c8594…`, `33d0a2c1…`). Reused development 43/43; independent gains above are limited to retention and exact fields. Wrong fields, extras and wrong dispatch counts did not increase.
2. **PASS — persisted development paths.** Reused `1-SUMMARY.md` runtime and serial evidence, not rerun. `address5DRuntime.js:49–131` checks reloads, PIN outcomes, masking, current approval, POST body, simulator state, STOP and audit. Chat and conversation each 6 scripts/16 turns, 5 masked reviews, 3/3 verified address POSTs, one STOP, one invalid and one unserviceable response, zero wrong/duplicate/missed effects. Focused regression 98/98. This evidence covers only the development subset and does not clear the frozen dispatch error.
3. **PASS — scope.** `git diff --stat 178394e f79a0b2 -- backend` and `git diff --stat 715aff2 -- backend` empty. `git diff --name-only 178394e 715aff2` shows only the six planned backend files plus documentation. No evaluation, simulator or existing test edits. No private data, official replay, DB, services or checkout used in verification.

Stop for owner review. Next review command: `git status -sb`. No release or official accuracy claim.
