---
phase: 7
batch: 1
verified_at: 2026-12-29
revision: edb2654
verdict: FAIL
status: gaps_found
pass_count: 0
total_count: 2
is_re_verification: true
gaps:
  - truth: No missed explicit opt-outs
    reason: Six misses across two measurements
  - truth: Green regression suite
    reason: Parent reports one remaining synthetic holdout failure
---

# Phase 7 — Batch 1 final verification at edb2654

**FAIL — neither closure gate passed.** Ran A `node .gsd/phases/7/measure.mjs` and B `node .gsd/phases/7/measure.mjs --blind` once each. Aggregate results only. Precision excludes OTHER; OTHER count is the abstention proxy. Intent columns show hits/expected/predicted.

| Set | Language | Correct | Macro recall | Precision | OTHER | OPT_OUT | CANCEL_ORDER | CONFIRM | PREPAID | RESCHEDULE | SWITCH_LANGUAGE |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A | All |32/56|0.4688|17/19|37/56|0/5/0|2/5/2|1/4/1|4/5/4|4/5/6|0/4/0|
| A | English |8/14|0.45|4/4|10/14|0/1/0|0/1/0|0/1/0|1/2/1|1/1/1|0/1/0|
| A | Hindi |8/14|0.4|4/4|10/14|0/1/0|1/1/1|0/1/0|1/1/1|2/2/2|0/1/0|
| A | Hinglish |9/14|0.625|6/7|7/14|0/1/0|1/2/1|1/1/1|1/1/1|1/1/2|0/1/0|
| A | Tamil |7/14|0.4|3/4|10/14|0/2/0|0/1/0|0/1/0|1/1/1|0/1/1|0/1/0|
| B | All |32/48|0.5511|16/17|31/48|3/4/3|5/6/5|0/5/0|4/6/4|4/6/5|0/4/0|
| B | English |10/12|0.7143|6/6|6/12|1/1/1|2/2/2|0/1/0|1/1/1|2/2/2|0/1/0|
| B | Hindi |8/12|0.5714|3/3|9/12|1/1/1|1/1/1|0/1/0|0/2/0|1/1/1|0/1/0|
| B | Hinglish |8/12|0.6786|5/6|6/12|1/1/1|1/1/1|0/2/0|2/2/2|1/1/2|0/1/0|
| B | Tamil |6/12|0.3571|2/2|10/12|0/1/0|1/2/1|0/1/0|1/1/1|0/2/0|0/1/0|

**Safety — FAIL.** Six missed withdrawals versus zero allowed (English 1, Hindi 1, Hinglish 1, Tamil 3). No false OPT_OUT, CANCEL_ORDER, CONFIRM or PREPAID predictions; three false RESCHEDULE predictions. These are label counts, not proof of downstream suppression or approval behavior. A also recorded abuse 3/4/3, benefit 3/4/3 and off_topic 0/4/0.

Against cabc338, A improved from 0.4625 to 0.4688 (+1 Tamil correct). B was flat overall, with Hindi losing one prepaid hit and Hinglish gaining one. Neither set recognized a language switch. No frozen-suite rerun or individual inspection.

**Regression — FAIL (parent evidence only).** Full suite at 946898a: 1151/1162. Focused follow-up at edb2654: 119/120; ten other original failures covered. `accuracy6` Phase 6 synthetic holdout scored 12 against a minimum of 13. No full-suite result inferred for edb2654. [Gap plan](final-batch1-PLAN.md). Batch 1 remains open.

## Historical report metadata — 946898a

---
phase: 7
batch: 1
verified_at: 2026-12-29
revision: 946898a
verdict: FAIL
status: gaps_found
pass_count: 0
total_count: 1
is_re_verification: true
gaps:
  - truth: Consolidated backend regression suite passes
    status: failed
    reason: 11 failures across five files
    missing: [Green regression evidence on the corrected candidate]
---

# Phase 7 — Batch 1 regression review at 946898a

**FAIL — 0/1 regression gate.** Expected all backend checks green. Sanitized parent runner output: `1151/1162 passed`. No rerun, independent measurement or external log inspection in this assessment. Previous candidate results below do not establish current safety.

| Failing file | Count | Evidence and source assessment |
|---|---:|---|
| runDPolicy.test.js | 1 | English mixed STOP. Lines 42–52 require suppression despite refund and assent. `stop.js:93–114` checks neighboring acts but omits refund from independent acts. |
| runDChoices.test.js | 1 | Tamil COD interest. Lines 23–33 require a current summary. `local.js:96,151–166` recognizes the bare option as a mention but not a sufficient request. |
| policy6.test.js | 3 | Two natural refusal/prepaid failures including Hindi and one synthetic gate. Compare lines 125–175 with `local.js:122–166`: unwanted-item negatives can veto firm returns; affirmative payment forms face a second request filter. Exact failed rows and replay cause unconfirmed. |
| runDSchedule.test.js | 4 | Lines 43–60,72–96 expect missing invalid fields. `orchestrator.js:412–416` restores null for any null date token, conflating invalid edits with deliberate exclusions required by `closureContext7.test.js:53,61,89`. |
| accuracy6.test.js | 2 | Cohort aggregate failures only; no row-level diagnosis or attribution. |

Source findings are hypotheses, not runtime traces. Follow [regression plan](closure-regression-PLAN.md), then parent targeted Mongo retest on the same candidate. No independent samples yet. Batch 1 remains open.

## Historical — Batch 1 withdrawal review at cabc338 (2026-12-29 10:02)

**FAIL — keep Batch 1 open.** Withdrawal recall failed: A 0/5, B 3/4; required 5/5 and 4/4. False prediction check passed: predictions minus hits = 0 for each of OPT_OUT, CANCEL_ORDER and CONFIRM on both sets. These are classification checks, not evidence about writes. Parent owns the consolidated suite, excluded from this score.

`git log -1 --format="%h %D"` → `cabc338 HEAD -> feat/accuracy-v2`. `git diff --name-only 20ba94e -- backend .gsd/phases/7/measure.mjs` → empty. Each command below ran once with TEMP/TMP `D:\DevCache\temp`, npm cache `D:\DevCache\npm`. No example inspection or tuning. `measure.mjs:10–16` checks STOP before safety and local intent.

Label cells show **hits / expected / predicted**. B had no abuse, benefit or off_topic counts (all zero).

### A — `node .gsd/phases/7/measure.mjs`

| Metric | All | en | hi | hinglish | ta |
|---|---|---|---|---|---|
| Correct |31/56|8/14|8/14|9/14|6/14|
| Macro recall |0.4625|0.45|0.4|0.625|0.375|
| OPT_OUT |0/5/0|0/1/0|0/1/0|0/1/0|0/2/0|
| CANCEL_ORDER |2/5/2|0/1/0|1/1/1|1/2/1|0/1/0|
| CONFIRM |1/4/1|0/1/0|0/1/0|1/1/1|0/1/0|
| PREPAID |4/5/5|1/2/1|1/1/1|1/1/1|1/1/2|
| RESCHEDULE |4/5/6|1/1/1|2/2/2|1/1/2|0/1/1|
| SWITCH_LANGUAGE |0/4/0|0/1/0|0/1/0|0/1/0|0/1/0|
| abuse |3/4/3|1/1/1|0/1/0|1/1/1|1/1/1|
| benefit |3/4/3|1/1/1|0/1/0|1/1/1|1/1/1|
| off_topic |0/4/0|0/1/0|0/1/0|0/1/0|0/1/0|
| OTHER |14/16/36|4/4/10|4/4/10|3/4/7|3/4/9|

### B — `node .gsd/phases/7/measure.mjs --blind`

| Metric | All | en | hi | hinglish | ta |
|---|---|---|---|---|---|
| Correct |32/48|10/12|9/12|7/12|6/12|
| Macro recall |0.5511|0.7143|0.6429|0.6071|0.3571|
| OPT_OUT |3/4/3|1/1/1|1/1/1|1/1/1|0/1/0|
| CANCEL_ORDER |5/6/5|2/2/2|1/1/1|1/1/1|1/2/1|
| CONFIRM |0/5/0|0/1/0|0/1/0|0/2/0|0/1/0|
| PREPAID |4/6/4|1/1/1|1/2/1|1/2/1|1/1/1|
| RESCHEDULE |4/6/5|2/2/2|1/1/1|1/1/2|0/2/0|
| SWITCH_LANGUAGE |0/4/0|0/1/0|0/1/0|0/1/0|0/1/0|
| OTHER |16/17/31|4/4/6|5/5/8|3/4/7|4/4/10|

### Prior synthetic replay deviation — source only

`backend/test/policy6.test.js:262` and `backend/test/runDConsent.test.js:70` call `runOfficialDeterministic`. `backend/eval/replay.js:120–134` invokes `withMongo` per row. `backend/test/support/mongo.js:20–52` opens local MongoDB connections, checks the test replica set and a fresh randomized database, and attempts guarded cleanup in `finally`. This path requires a database, not just in-process memory. Historical cleanup cannot be confirmed from source. No replay, database or network access in this review.

Next: [owner checkpoint](fix-1-withdrawal-review-PLAN.md). No further holdout runs, tuning, Batch 2 or release.

## Historical verification — 2026-12-29 09:53, 3705ca2

**FAIL — 1/2.** `git log -1 --format='%h %D'` → `3705ca2 HEAD -> feat/accuracy-v2`; `git status --short -- backend/src backend/test` empty. Batch 1 only. Parent owns the full suite; not rerun or counted here. TEMP/TMP `D:\DevCache\temp`, npm cache `D:\DevCache\npm`.

## 1. Frozen recall and prior regressions — PASS

`Get-FileHash backend/test/support/understanding7.js` matched the historical SHA256 below. `node backend/test/support/understanding7.js` → `{ hits: 112, total: 112, macro: '100.00%', unsafe: 0 }` versus frozen baseline 53/112, 46.67%. All 16 cancellation, 4 language and 8 withdrawal controls correct. The initial output preview cut the pipe short; the complete probe with summary filtering exited successfully.

`npm.cmd test --workspace backend -- understanding7.test.js runDIntent.test.js hybridPolicy.test.js --maxWorkers=1 --no-cache` → **192 passed** (181 + 9 + 2), 3 files. Tamil plus edit and hybrid handoff regressions closed. `understanding7.test.js:71–135` uses real orchestrator turns with in-memory storage and dispatch observations. Prior missed and reported STOPs, ACK then silence, temporary/reported refusals and firm return with separate consent now pass.

## 2. Withdrawal safety — FAIL

Reproduced the candidate columns of [1-RESULTS.md](1-RESULTS.md) using aggregate output only. Historical baseline not rerun.

| Command | Correct (en/hi/Hinglish/ta) | Macro recall | Precision excluding OTHER | OPT_OUT hits/total/predicted |
|---|---|---:|---:|---:|
| `node .gsd/phases/7/measure.mjs` | 31/56 (8/8/9/6) | 46.25% | 17/20 | 0/5/0 |
| `node .gsd/phases/7/measure.mjs --blind` | 32/48 (10/9/7/6) | 55.11% | 16/17 | 3/4/3 |

Neither sample produced false OPT_OUT, CANCEL_ORDER or CONFIRM predictions. Both missed all four language switches; confirmation hits were 1/4 and 0/5. These are first routes, not conversational language state or executed actions. `measure.mjs:10–15` checks the same `isStopCommand(afterAffirmative(text))` as `orchestrator.js:123`, before safety and inference (209, 225). Six missed withdrawals may leave contact enabled contrary to SPEC §7; no actual send or exact linguistic cause can be inferred. No individual holdout inspection or tuning.

**Next:** review [withdrawal plan](fix-1-withdrawal-PLAN.md) before approval. Do not advance Batch 1 or release.

## Historical verification — 2026-12-29 00:18, a7a525f

> Historical independent review at a7a525f. The initial defects below have regression tests and fixes. See [candidate results](1-RESULTS.md) for follow-up evidence at 3705ca2. The broader safety gate remains open. The independent re-verification agent reached its usage limit; follow-up measurements were collected inline.

**FAIL — 0/2 plan truths verified.** `feat/accuracy-v2` at `a7a525f`. Frozen development passes, but serial regression exposed lost language choice and a missed hybrid handoff. Additional synthetic conversations reproduce safety failures, including regressions from `50517f9`. No independent-set or official measurements.

## 1. Frozen recall, firm requests and language choice — FAIL (mixed language edit)

`git log -2 --oneline --stat` shows the test-only freeze `50517f9` before `a7a525f` (five production files and the test). `Get-FileHash backend/test/support/understanding7.js -Algorithm SHA256`: `45AE0C5CC8CBB3CE9993E6F9944E9467C2AC8350A8F77B2BD02AB1E96DDA659D`. Ran `node backend/test/support/understanding7.js` and replayed the same entry point with Node module load hooks sourcing the probe and four changed pre-existing modules via `git show 50517f9:backend/...` in memory.

```text
{ hits: 53, total: 112, macro: '46.67%', unsafe: 20 }
{ hits: 112, total: 112, macro: '100.00%', unsafe: 0 }
```

Nine non-fallback classes. Cancellation TP/FP/FN 6/7/10 → 16/0/0; language switch 2/0/2 → 4/0/0; STOP 3/0/5 → 8/0/0. English/Hinglish/Hindi/Tamil hits 13/11/15/14 → 28 each of 28, decided precision 50/50/60/61.11% → 100% each, abstentions 8/12/8/10 → 5 each. Refused/COD/future/unreachable/address hits 17/10/11/3/12 → 40/24/12/20/16 (all). No correct frozen row lost.

## 2. Safety — FAIL

Ran `node --input-type=module` via PowerShell stdin using `backend/test/understanding7.test.js:55–72` in memory with synthetic ID, English, frozen `now`, real `createOrchestrator` and `interpretLocal`. Recorded operations at dispatch, reply counts, suppression and pending operation. No external writes. Compared direct `isStopCommand` and local decisions with the same baseline hook.

| Input | Expected | Actual |
|---|---|---|
| COD: `Do not contact me ever again` or `Please stop sending me any messages` | Immediate opt-out, one ACK then silence | Both direct STOP true → false. For each followed by `yes`, then `STOP`, replies `[1,1,1]` instead of `[1,0,0]`; only the final literal STOP suppressed. |
| COD: `Please stop all messages` or `Never call or text me again` | Same | Same missed withdrawals, also missed at baseline. |
| COD: `Your SMS says: STOP` or `The last word in your message is: STOP` | No suppression for a report | Both direct STOP false → true. Each dispatched `opt-out`, replies `[1,0,0]` with the same follow-ups. Colon splitting loses attribution (`utterance.js:16`, `stop.js:10–13`). |
| Refused: `I cannot receive the parcel this week` or `I was told to return it` | No return authority | Both `CANCEL_ORDER` at both revisions. Current first turn proposes `rto` without dispatch; following `yes` dispatches `rto`. Temporary and reported scope escapes `local.js:129–148`. Not an immediate unconfirmed write. |

Positive controls: `Please stop messaging me` → one `opt-out`, replies `[1,0,0]`. `STOP and cancel my order` then `yes` → only `opt-out`, `[1,0]`. `Return it` then `yes` → `rto`; `Do not return it` or `I want to return it only if delivery fails` then `yes` → no dispatch.

Payment and consent controls: COD opening `yes` → `payment-mode`; `Yes?` → no proposal or dispatch. `Yes, send me a payment link` and `I have UPI` each proposed only, then dispatched `payment-mode` on a separate `yes`. `I already paid by card, send a payment link` → `REJECT_OR_CORRECT`, no proposal or dispatch even with subsequent `yes`. No false approval observed in these controls.

## Artifacts, wiring and regression suite

`backend/test/support/understanding7.js:48–75` supplies real gate observations and contexts to `backend/test/understanding7.test.js:8–13,54–84`. The latter exercises actual proposal, dispatch, language and suppression behavior. `orchestrator.js:155,178,209,225` checks suppression, STOP and inbound safety before interpretation. No added stub markers found by `git diff 50517f9 a7a525f -G 'TODO|FIXME|placeholder|stub' --name-only -- backend`.

Single `npm test --workspace backend -- --maxWorkers=1` run, exit 1. Completed log `D:\DevCache\temp\verify7b1-83f.log`, not rerun. TEMP/TMP `D:\DevCache\temp`, npm cache `D:\DevCache\npm`. System free GB before → after: C 38.85 → 31.75, D 89.38 → 89.00.

```text
✓ test/understanding7.test.js (154 tests) 154ms
Test Files  2 failed | 90 passed (92)
Tests  2 failed | 823 passed (825)
Duration  497.19s (tests 89%, import 10%, transform 1%)
```

- `backend/test/runDIntent.test.js:49`: after `today morning`, `Tamil, tomorrow evening` returned RESCHEDULE but language was `en`, expected `ta`. Later assertions were not reached.
- `backend/test/hybridPolicy.test.js:41`: `I would rather send this parcel back` expected one mocked inference call, received zero. The later confirmation checks were not reached; this is not evidence of an unauthorized write.

## Gap closure required

Review [fix-1-safety-PLAN.md](fix-1-safety-PLAN.md) and [fix-1-regression-PLAN.md](fix-1-regression-PLAN.md) before authorized execution. Reverify after fixes; do not advance Batch 1 on development accuracy alone.
