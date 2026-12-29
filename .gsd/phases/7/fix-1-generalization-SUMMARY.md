# Phase 7 · Batch 1 generalization — 2026-12-29

Two tasks completed on `feat/accuracy-v2`, no deviations. Both commits confirmed with `git log -1 --oneline`.

1. `2faaa41` froze `backend/test/generalization7.test.js` against `da3f641`. The verbose single-worker development run produced 66 passes and 38 semantic failures (104 tests). `Get-FileHash` before and after implementation: SHA256 `B89EBFEC323D59DA927326F9FB7681966A3A288C696A83E2AB7590764DEDDD90`.
2. `3705ca2` changed matching-only report and quotation handling in `utterance.js`, shared channel withdrawal in `stop.js`, explicit target selection in `language.js`, request and explanation classification in `safety.js`, and full-turn assent in `local.js`. No proposal, storage, entity or provider changes.

## Paired development counts

Each cell shows RED passes/failures → GREEN passes/failures on identical rows.

|Language|Withdrawal|Language request|Safety|Consent|
|---|---|---|---|---|
|English|6/2 → 8/0|4/3 → 7/0|4/3 → 7/0|10/0 → 10/0|
|Hinglish|4/2 → 6/0|2/3 → 5/0|2/3 → 5/0|6/2 → 8/0|
|Hindi|4/2 → 6/0|1/4 → 5/0|2/3 → 5/0|7/1 → 8/0|
|Tamil|5/1 → 6/0|1/4 → 5/0|2/3 → 5/0|6/2 → 8/0|

`npm test --workspace backend -- generalization7.test.js understanding7 runDIntent runDConsent policy-stop policy6 privacy hybridPolicy brandPolicy --maxWorkers=1`: 336/336 passed across 10 files, including 104/104 unchanged contrasts. Zero withdrawal, false approval or cancellation errors on those controls. `git diff --check` emitted line-ending notices only. Disposable loopback 127.0.0.1:37127 isolation harness: 3 passed, 4 unrelated filtered. Free C/D GB before RED 31.70/88.99, between stages 31.70/88.98, after GREEN 31.61/88.98. TEMP/TMP and npm cache used the requested D: paths.

## Limits and handoff

English list coordination does not resolve arbitrary nested reports. Hinglish spelling variation, Hindi light-verb order and Tamil case endings remain bounded. Across languages, switches rely on recognizable phrase boundaries, safety on explicit frames rather than open-domain understanding, and consent on known complete acts with recognized courtesy. Unknown wording may require clarification. These are development checks only. Next: `git status -sb`, then separate roadmap verification of per-language macro recall, precision and abstention. No phase verdict or batch advancement.
