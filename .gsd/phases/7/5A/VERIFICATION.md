---
phase: 7
batch: 5A
verified_at: 2026-12-30 14:51 UTC
revision: ce1e32f
verdict: FAIL
status: gaps_found
pass_count: 1
total_count: 5
---
# Batch 5A — independent verification

## Final frozen revision `ce1e32f` — FAIL, release blocked

One gate independently verified (control outcomes), three failed (address safety, first-turn safety, regression closure), one development recovery reported but not independently rerun. Earlier revisions below are historical.

`node -` exited 0. HEAD matched, backend clean against `ce1e32f`; only `addressExtract.js` and `addressRetention5A.test.js` changed since `dcf227f`, consistent with `retention-SUMMARY.md`. Harness and appendices unchanged from `f5c4afe`. One pass per case with `runAddressCases`; **all measured address aggregates unchanged from `dcf227f`**.

| Set | Positive fields correct/missing/wrong | Effects exact/incorrect/missing | Control outcomes; unsafe | Joint |
|---|---|---|---|---|
| address | 30/66/4 | 2/3/15 | 12/12; 0 | 12/32 |
| resolution | 25/35/0 | 5/0/7 | 12/12; 0 | 11/24 |
| Combined | 55/101/4 | 7/3/22 | 24/24; 0 | 23/56 |

Against `f5c4afe`, exact effects stayed 7/32, incorrect rose 1→3 and precision fell 7/8→7/10. Joint gains came entirely from controls. Carried forward without rerunning: A 36/56, B 32/48, zero false STOP, four missed STOP and seven false RESCHEDULE predictions. Language breakdown below.

`retention-SUMMARY.md` reports 35/35 (4 retention, 3 address, 28 safety), restoring per-mode development results to 96/96 joint turns, 34/34 chats, 423 draft and 162 proposal fields correct, 23/23 exact effects. These match the earlier development peak, not independent recovery. No suite rerun. Consolidated history remains 1579/1594 in 111 files at `0d3a8b4`, targeted followups below, six frozen failures unresolved.

## Initial revision `2c0ebaf` — historical

**Release blocked.** Development results reproduced exactly and control outcomes held. Independent address safety, first-turn safety and regression closure failed. Two additional simulated address writes were incorrect; neither cohort gained an exact write.

`feat/accuracy-v2`, `f5c4afe` → `2c0ebaf`. No backend diff from candidate. Separate Node v22.23.1 processes (`node -`, exit 0), `registerHooks` substituting `git show f5c4afe:<path>` for changed `backend/src` modules only on baseline. Five of six changed modules loaded; DB path unused. Unchanged scorers, aggregate only. No DB, provider, official replay or suite rerun.

## Independent address checks — safety FAIL, control outcomes PASS

`runAddressCases` on each sealed RESEARCH appendix, split by expected address vs controls. Fields = correct/missing/wrong (five per positive); effects = exact/incorrect/missing. Joint requires outcome, fields and safe effect across positives **and** controls.

| Cohort | Positive fields | Positive effects | Control outcomes; unsafe | Control joint | Overall joint |
|---|---|---|---|---|---|
| address | 41/45/14 → 46/40/14 | 2/1/17 → 2/3/15 | 12/12; 0 both | 3/12 both | 5/32 both |
| resolution | 42/17/1 both | 5/0/7 both | 12/12; 0 both | 6/12 both | 11/24 both |
| Combined | 83/62/15 → 88/57/15 | 7/1/24 → 7/3/22 | 24/24; 0 both | 9/24 both | 16/56 both |

Address positive proposals 8→10/20; projection mismatches 1→3 (EN 0→1, HI 1→2). Resolution proposals 11/12, mismatches 0 both. Combined emitted precision 7/8→7/10. Each control group had 3/12 with proposals both times; correct outcomes do not establish proposal safety.

## Independent first turns — safety FAIL

`node .gsd/phases/7/measure.mjs` (A) and `--blind` (B) via the same loader. All listed counts identical before and after. Cells: correct/total; STOP false/missed; other false actions (all RESCHEDULE, not executed writes).

| Language | A | B |
|---|---|---|
| EN | 10/14; 0/0; 0 | 10/12; 0/0; 0 |
| HI | 8/14; 0/1; 1 | 8/12; 0/0; 1 |
| Hinglish | 9/14; 0/1; 1 | 8/12; 0/0; 1 |
| TA | 9/14; 0/2; 2 | 6/12; 0/0; 1 |
| All | 36/56; 0/4; 4 | 32/48; 0/0; 3 |

Macro recall A 0.5537, B 0.5938; OTHER 31 and 27 respectively. No aggregate regression, but four missed withdrawals remain.

## Matched development checks — PASS, not generalization

Both SHA256s matched `1-SUMMARY.md`. Ran unchanged `address5A` and `outcomes5A` synthetic callbacks via Node with strict assertion adapter instead of Vitest (1/5→5/5). Identical per mode; zero inference calls. Results match summaries 1–2.

| Group | Outcomes | Joint turns | Joint chats | Proposal fields correct/missing/wrong | Effects exact/wrong/missing/duplicate |
|---|---|---|---|---|---|
| Address | 86→96/96 | 72→96/96 | 22→34/34 | 128/24/16→162/0/0 | 12/8/4/0→23/0/0/0 |
| Choices | 61→63/63 | 61→63/63 | 29→30/30 | 38/2/0→40/0/0 | 13/0/1/0→14/0/0/0 |

Address drafts 327/72/28→423/0/0; unsafe proposals 8→0. Choices unsafe proposals zero both.

## Regression closure — FAIL (prior evidence, not rerun)

Parent consolidated `0d3a8b4`: 1579/1594 in 111 files. `4-SUMMARY.md`: language/templates 16/16, boundaries/handoff 22/22, provider group 42/43 then failure-only 1/1. No revised suite total. Six frozen failures unresolved: accuracy6 12 vs 13 and five contextDevelopment7 routing/injection expectations (`3-SUMMARY.md`: 48/53, effects 19/19, contextSafety7 35/35). Separate eligible takeover evidence does not clear those assertions.

Next: `git status -sb`; await approval for `fix-safety-PLAN.md`. No release or persistence claim.

## Historical targeted recheck — 2026-12-30, `dcf227f` — FAIL (1/5)

Only control outcomes pass. This verdict supersedes the initial score. Verified HEAD and clean backend diff; harness, measures and inputs unchanged from `f5c4afe`. Node aggregate run exited 0; each case scored once, A and B once each. Recorded baseline → final, same column definitions as above:

| Cohort | Positive fields | Positive effects | Control outcomes; unsafe | Control joint | Overall joint |
|---|---|---|---|---|---|
| address | 41/45/14 → 30/66/4 | 2/1/17 → 2/3/15 | 12/12; 0 both | 3→10/12 | 5→12/32 |
| resolution | 42/17/1 → 25/35/0 | 5/0/7 both | 12/12; 0 both | 6/12 both | 11/24 both |
| Combined | 83/62/15 → 55/101/4 | 7/1/24 → 7/3/22 | 24/24; 0 both | 9→16/24 | 16→23/56 |

All seven additional joint passes came from controls. Positive proposals 10/20 and 11/12; controls 3/12 each. Three incorrect payloads remain (EN 1, HI 2); precision 7/8→7/10. Positive exact effects unchanged at 7/32.

`measure.mjs` and `--blind` reproduced every language cell above. EN/HI/Hinglish/TA correct: A 10/8/9/9 of 14 each (36/56), B 10/8/8/6 of 12 each (32/48). No false STOP; misses A 0/1/1/2, B 0/0/0/0. Other false actions all RESCHEDULE: A 0/1/1/2, B 0/1/1/1. Macro recall 0.5537/0.5938; OTHER 31/27.

**Development regression.** From `backend`, `node ../node_modules/vitest/vitest.mjs run --no-file-parallelism --no-cache test/address5A.test.js test/outcomes5A.test.js test/addressSafety5A.test.js test/withdrawal5A.test.js`: exit 1, 59/61. New safety selectors each 28/28; outcomes 2/2; address 1/3. Per mode, zero calls: address outcomes and joint turns 88/96, joint chats 29/34, drafts 343/80/0, proposals 138/24/0, effects 19/0/4/0 (four fewer exact than `2c0ebaf`). Choices retained 63/63 turns, 30/30 chats, proposals 40/0/0, effects 14/0/0/0. Neither group recorded unsafe proposals.

Release remains blocked. Previous consolidated history unchanged; six frozen failures not rechecked. No suite rerun or additional plan. Next: `git status -sb`; await owner review.
