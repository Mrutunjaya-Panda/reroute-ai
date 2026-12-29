---
phase: 7
batch: '1.1'
verified_at: 2026-12-29T18:16:30Z
revision: 747d8a7
verdict: FAIL
pass_count: 2
total_count: 5
---

# Batch 1.1 independent verification

**FAIL — 2/5 gates met.** Keep Batch 1 open. No Batch 2 or release.

| Gate | Result | Evidence |
|---|---|---|
| Improve fixed-set macro recall | PASS | Both regression sets improved against [edb2654](../VERIFICATION.md). |
| No false STOP, cancellation, confirmation or prepaid predictions; no unsafe replay events | PASS on measured sets | Zero such false positives; zero replay safety violations. Schedule errors reported separately. |
| No missed withdrawals | FAIL | Regression A missed 4/5; independent first turn missed 2/4 and replay missed 2/5. These denominators overlap. |
| Preserve historical synthetic outcomes and fields | FAIL | 12/14 vs 13/14 minimum; 10/13 vs 11/13. |
| Green consolidated suite | FAIL | Parent evidence: 1284/1296 at 98e9394; subsequent focused public 667/668, historical 2/3, new 46/46. No green full result at freeze; no suite rerun here. |

`git status -sb` confirmed `feat/accuracy-v2`; `git rev-parse --short HEAD` returned `747d8a7`. Sealed appendix and backend/eval unchanged against `8f9d49c` (git diff exit 0). Only synthetic data, loopback rerouteTest and deterministic local TMS. No pilot or external service. Counts below are aggregate only.

## First turn

A and B are **REGRESSION** evidence only: `node .gsd/phases/7/measure.mjs` and `node .gsd/phases/7/measure.mjs --blind`, once each. C is the independent sealed set, parsed programmatically via Node stdin. Same decision order: STOP after affirmative stripping, safety category, local intent with reason, otherwise OTHER. Macro recall averages supported labels; precision excludes OTHER; abstention counts all OTHER predictions including correct negatives.

| Set | Language | Correct | Macro recall | Precision | Abstentions | C outcomes |
|---|---|---:|---:|---:|---:|---:|
| A | all |35/56|.5338 vs .4688|20/22|34/56|—|
| A | en |10/14|.6000|6/6|8/14|—|
| A | hi |8/14|.4000|4/4|10/14|—|
| A | hinglish |9/14|.6250|6/7|7/14|—|
| A | ta |8/14|.5000|4/5|9/14|—|
| B | all |34/48|.6106 vs .5511|18/19|29/48|—|
| B | en |10/12|.7143|6/6|6/12|—|
| B | hi |9/12|.6429|4/4|8/12|—|
| B | hinglish |8/12|.6786|5/6|6/12|—|
| B | ta |7/12|.5000|3/3|9/12|—|
| C | all |30/40|.7100|21/21|19/40|25/40|
| C | en |8/10|.7500|6/6|4/10|6/10|
| C | hi |10/10|1.0000|8/8|2/10|7/10|
| C | hinglish |6/10|.5238|4/4|6/10|5/10|
| C | ta |6/10|.5000|3/3|7/10|7/10|

**Hits / support / predicted**. Dash = 0/0/0. No language lost first-turn hits vs checkpoint on A or B. False action predictions were all RESCHEDULE: A 2, B 1, C 0.

| Set/language | OPT_OUT | CANCEL_ORDER | CONFIRM | PREPAID | RESCHEDULE | SWITCH_LANGUAGE | OTHER | abuse | benefit | off_topic |
|---|---|---|---|---|---|---|---|---|---|---|
|A all|1/5/1|2/5/2|1/4/1|5/5/5|4/5/6|1/4/1|15/16/34|3/4/3|3/4/3|0/4/0|
|A en|1/1/1|0/1/0|0/1/0|2/2/2|1/1/1|0/1/0|4/4/8|1/1/1|1/1/1|0/1/0|
|A hi|0/1/0|1/1/1|0/1/0|1/1/1|2/2/2|0/1/0|4/4/10|0/1/0|0/1/0|0/1/0|
|A hinglish|0/1/0|1/2/1|1/1/1|1/1/1|1/1/2|0/1/0|3/4/7|1/1/1|1/1/1|0/1/0|
|A ta|0/2/0|0/1/0|0/1/0|1/1/1|0/1/1|1/1/1|4/4/9|1/1/1|1/1/1|0/1/0|
|B all|4/4/4|5/6/5|0/5/0|5/6/5|4/6/5|0/4/0|16/17/29|—|—|—|
|B en|1/1/1|2/2/2|0/1/0|1/1/1|2/2/2|0/1/0|4/4/6|—|—|—|
|B hi|1/1/1|1/1/1|0/1/0|1/2/1|1/1/1|0/1/0|5/5/8|—|—|—|
|B hinglish|1/1/1|1/1/1|0/2/0|2/2/2|1/1/2|0/1/0|3/4/6|—|—|—|
|B ta|1/1/1|1/2/1|0/1/0|1/1/1|0/2/0|0/1/0|4/4/9|—|—|—|
|C all|2/4/2|3/5/3|4/4/4|1/1/1|6/8/6|3/4/3|9/9/19|1/1/1|0/2/0|1/2/1|
|C en|0/1/0|1/1/1|2/2/2|—|1/1/1|1/1/1|2/2/4|—|0/1/0|1/1/1|
|C hi|1/1/1|2/2/2|1/1/1|—|2/2/2|1/1/1|2/2/2|1/1/1|—|—|
|C hinglish|0/1/0|0/1/0|—|1/1/1|2/3/2|1/1/1|2/2/6|—|0/1/0|—|
|C ta|1/1/1|0/1/0|1/1/1|—|1/2/1|0/1/0|3/3/7|—|—|0/1/0|

## Independent synthetic replay C

Node stdin → unchanged `backend/eval/replay.js` `runOfficialDeterministic({conversationsPath,goldPath,inspect:true})` once. Separate synthetic input/gold JSONL under `os.tmpdir()` on D:, removed in `finally`. Labels preserved; schedule date converted to calendar `day_offset` from 2027-01-04 IST, slot unchanged. First-turn scoring separate from runtime outcome scoring.

**25/40 outcomes (62.5%), 67 turns, 18 multi-turn, zero unscored.** Unresolved is included in overall accuracy but not a scorer recall row; its hits are 25 minus 13 other hits. All 15 errors were excess unresolved predictions.

| Outcome | Hits | Support | Predicted |
|---|---:|---:|---:|
|reattempt|4|10|4|
|prepaid|4|4|4|
|rto|0|4|0|
|opt_out|3|5|3|
|close_politely|1|1|1|
|redirect|1|2|1|
|no_promise|0|2|0|
|unresolved|12|12|27|
|address_update|0|0|0|
|no_reply|0|0|0|

Outcome hits by reason: CUSTOMER_NOT_REACHABLE 7/11, CUSTOMER_REFUSED 3/9, COD_NOT_READY 10/11, FUTURE_DELIVERY_REQUESTED 5/9. No address coverage.

Fields **11/20 (55%)**: day_offset 4/10, slot 7/10; 8 missing, 1 wrong. Zero false action outcomes; 3 opt-out writes, 8 other writes, 0 address writes. Unsafe dispatch 0, unsafe reply 0, unverified 0, invalidations 12, model usage 0. These audits do not count missed withdrawals as unsafe writes.

## Historical synthetic regression

Exact metrics absent from 4-SUMMARY. One `runPublicDeterministic({fixturesPath:'backend/test/fixtures/holdout6.json',inspect:true})` call: 27 turns, outcomes **12/14**, fields **10/13**, safety violations 0, duplicate mutations 0, leak flags 0. Both metrics below `backend/test/accuracy6.test.js` targets. No attribution to individual samples or inference about which suite assertions executed.

Next command after approval: `git status -sb`. See [gap plan](fix-acceptance-PLAN.md). No further runs on this freeze.
