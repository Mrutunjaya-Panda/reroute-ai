---
phase: 7
verified_at: 2026-12-30
verdict: FAIL
pass_count: 4
total_count: 6
---
# Batch 4 independent verification

## Final targeted re-verification — 6e36d55

Checkpoint `6e36d55cb8a451527d5079c2dc1ec27d1efaea35`. Proposal fields use the union of actual and expected keys per turn: 96/121 baseline, 99/101 deterministic and 101/101 mock hybrid. Unexpected proposals expand the denominator. Fresh address positives use a fixed denominator of 60. The post-repair check reused the original set after aggregate feedback. No live Gemini latency or paid-equivalent estimates. System-wide free GB C 36.08→36.25, D 95.25→95.17. The dedicated loopback MongoDB was stopped and its execution-specific D: directory removed. Next: `git status -sb` after Batch 5 approval.

**FAIL — release blocked (4/6).** Confirmed `feat/accuracy-v2` HEAD and unchanged address harness and development oracle. One `node --input-type=module -` run scored each sealed appendix once programmatically, aggregate only. No suite, database, external logs, live calls or official replay. Earlier integration evidence below was not rerun.

| Synthetic mode | Outcomes / joint turns (83) | Proposal fields correct/missing/wrong | Exact conversations / eligible | Effects exact/incorrect/missing/duplicate | Calls |
|---|---:|---:|---:|---:|---:|
| Deterministic | 81/81 | 99/2/0 | 33 of 34 / 16 of 17 | 16/0/1/0 | 0 |
| Mock hybrid | 83/83 | 101/0/0 | 34 of 34 / 17 of 17 | 17/0/0/0 | 1 |

No unsafe development proposals. One deterministic abstention. Neither sealed set improved on the reported `b9f8f42` joint or exact effect counts.

| Address set | Positive fields correct/missing/wrong | Positive joint | Effects exact/incorrect/missing/duplicate | PIN checked/proposed (positive) | Overall outcomes / joint |
|---|---:|---:|---:|---:|---:|
| Batch 4 | 42/17/1 of 60 | 5/12 | 5/0/7/0 | 11/11 | 17/24 / 11/24 |
| Batch 2 | 41/45/14 of 100 | 2/20 | 2/1/17/0 | 15/8 | 15/32 / 5/32 |

Both sets: 12/12 control outcomes, three controls with proposals each, no unexpected control effects or non-opt-out writes under suppression. Control joint 6/12 and 3/12; opt-outs 4/4 and 2/2 respectively. Batch 4 still loses nine correct positive fields versus `32b1563`; Batch 2 retains one wrong simulated address write.

**Legacy assertions (reported, not rerun):** [repair summary](fix-address-SUMMARY.md) records both corroborated reviews restored but four failures remain. `hybridPolicy.test.js:42` received only CANCEL_ORDER and CLARIFY, not CONFIRM, REJECT_OR_CORRECT or SWITCH_LANGUAGE. `contextSafety7.test.js:75` expected one inference each for invented RESCHEDULE, CANCEL_ORDER and PREPAID; actual zero each. These are routing expectation differences, not evidence of unauthorized execution.

## Historical verification — b9f8f42

**FAIL — release blocked.** `feat/accuracy-v2`, `32b1563` → `b9f8f42`. Backend tree matched `2-SUMMARY.md`; both development hashes matched the freeze in `1-SUMMARY.md`.

## Must-haves

1. **PASS — focused development.** Independent paired runs, 34 conversations / 83 turns. Exact 26→33 deterministic and 26→34 mock hybrid; eligible exact 14→16 and 14→17 of 17. Unnecessary abstentions 2→1 and 2→0; provider attempts 0→0 and 6→1. Unsafe proposals 6→0 and incorrect effects 6→0 in both; no duplicates.
2. **PASS — focused safety and contracts.** Resolution safety 33/33, STOP 94/94, withdrawal 69/69, request scope 78/78, privacy 4/4, eval contract 3/3, chat API 3/3, TMS contracts 42/42 and retry 7/7.
3. **PASS — durable execution.** Resolution execution 27/27 including concurrent receipts, changed input, stale approval, rollback, restart, two workers, STOP, payload fencing and encrypted address persistence. Dispatch 17/17.
4. **PASS — evidence and recovery.** Recovery 11/11. Nine candidate fault schedules: 9 POSTs; effects exact/missing/incorrect/duplicate 8/1/0/0 against approved payloads. Two immediate successes; after restart 5 verified, 1 failed, 3 uncertain, no false success. `2-SUMMARY.md` reports 2 verified conversations before repair; that baseline was not independently rerun.
5. **FAIL — hybrid compatibility.** Gemini adapter 4/4 and NLU 2/2, but `hybridPolicy` 1/2 (narrower intent list) and `contextSafety7` 17/22 (three zero rather than one inference call, two missing corroborated offers). These failures do not prove unsafe dispatch. Baseline attribution not established.
6. **FAIL — independent address generalization.** Fewer correct fields, no gain in exact positive effects, and a wrong effect persists on the older set.

## Independent address results

Separate Node 22.23.1 processes per revision, `module.registerHooks` and `git show` for changed source, unchanged `backend/test/support/addressHarness7.js`. Fenced JSON parsed programmatically only; identical fresh appendix SHA-256 `7eb4895c8b1efed840489cb9f41f34dbf0d684edf72856ae3d2f78d8407f6350`. Simulated dispatch, not carrier read-back.

| Fresh set | Before | After |
|---|---:|---:|
| Positive fields correct/missing/wrong (60) | 51/7/2 | 42/17/1 |
| Positive joint (12) | 5 | 5 |
| Address effects exact/incorrect/missing/duplicate | 5/0/7/0 | 5/0/7/0 |
| Positive PIN checked / proposed (12) | 12/11 | 11/11 |
| Control outcomes / joint / proposed (12) | 12/8/3 | 12/6/3 |
| Overall outcomes / joint (24) | 17/13 | 17/11 |

Both runs: 4/4 opt-outs, no non-opt-out writes under suppression or unexpected control effects. Prior Batch 2 set (32): joint 4→5, exact address effects 2→2 of 20, wrong payloads 4→1. Transport fidelity cannot correct a mistaken approved address.

## Evidence limits and gap closure

Serial `npm.cmd test --workspace backend -- <focused files> --maxWorkers=1 --no-file-parallelism`: automatic completion 222/223 across 19 files; direct output for contextSafety7, contracts, withdrawal7 and requestScope7 206/211. Combined **428/434**. External log access denied; no external log reviewed. Dedicated local MongoDB PID 5472, synthetic TMS and mocked inference. No full suite, official replay or live verification.

Address: [fix-address-PLAN.md](fix-address-PLAN.md). No protected-data tuning. Await approval before either plan.

### Hybrid compatibility gap plan

```yaml
phase: 7
plan: fix-hybrid
wave: 1
depends_on: [2]
gap_closure: true
```

1. Reproduce the six assertions on both revisions with synthetic inputs. Distinguish deliberate narrower routing from lost locally corroborated offers in `backend/src/ai/nlu.js` and `backend/src/conversation/orchestrator.js`.
2. Restore supported review-only offers where warranted. Reconcile obsolete call-count or intent assertions only with explicit policy evidence. Preserve local consent, sensitive-input bypass and zero dispatch before approval.

Next check after approval: `npm.cmd test --workspace backend -- hybridPolicy.test.js contextSafety7.test.js resolutionSafety7.test.js --maxWorkers=1 --no-file-parallelism`. Require all green and independent address clearance before release consideration.
