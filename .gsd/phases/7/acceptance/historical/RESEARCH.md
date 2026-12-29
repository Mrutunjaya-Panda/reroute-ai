# Batch 1.1 — Historical synthetic replay

The remaining loss is the final positive-evidence requirement in `codIntent`, introduced at `946898a:backend/src/ai/local.js:165` and retained at `f09e8bb:backend/src/ai/local.js:177`. After earlier exclusions and explicit-choice shortcuts, a recognized payment mention still needs an accepted request, option or qualifying commitment. This is upstream of execution, not evidence of a storage failure.

## Aggregate evidence

Fresh Node processes loaded changed application modules via `module.registerHooks` and `git show`. Only synthetic holdout6 ran through unchanged `runPublicDeterministic` with inspect checks summed in memory (`backend/eval/replay.js:185-212`), using the disposable replica set (`backend/test/support/mongo.js:4-17,20-37`). No evaluator or label edits.

| Application revision | Outcome /14 | Fields /13 | Writes | Mutations | Verified |
|---|---:|---:|---:|---:|---:|
| 60e62b3, 45d8760 | 13 | 11 | 9 | 8 | 8 |
| 946898a, aa33274 | 11 | 9 | 7 | 6 | 6 |
| 395aeeb, 31c8638, f09e8bb | 12 | 10 | 8 | 7 | 7 |
| f09e8bb minus only line 177 in memory | 13 | 11 | 9 | 8 | 8 |

All runs: 13 pending-action observations, 1 suppression, 0 measured safety violations. Pending observations are not unique confirmations (`backend/eval/replay.js:180-183`). Separate branch counters: two final acceptances at `60e62b3:backend/src/ai/local.js:152`; two guard rejections at `946898a:backend/src/ai/local.js:165`; one rejection and one fallthrough acceptance at `f09e8bb:backend/src/ai/local.js:177-178`. The single-line diagnostic restored the entire aggregate delta; it is not a proposed fix.

## Independent probes and recommendation

Four invented first-person prepaid selections using select, opt for, choose and prefer yielded 4/4 recognized choices before versus 2/4 after. Two independent status/expiry controls yielded 2/2 false choices before versus 0/2 after (`f09e8bb:backend/src/ai/local.js:151-178,396`). Test bounded affirmative choice constructions, preserving informational, reversal, attribution, uncertainty and completed-payment exclusions. Never treat choice recognition as consent. Do not revert to mention-only matching.

Unknown: the historical wording and whether any specific new construction would recover the score. No individual replay inspection or inference about the missing phrase. Validate any candidate independently before aggregate replay.
