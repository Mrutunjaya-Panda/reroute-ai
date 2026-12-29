# Phase 7 Batch 1 — deterministic multilingual understanding

2026-12-29, `feat/accuracy-v2`, starting `d41ae31` (independent freeze confirmed by commit history only). Both tasks complete. No scope deviations. Parent retains independent verification, documentation commit, state and push.

1. `50517f9` froze `backend/test/support/understanding7.js` before source edits: 112 synthetic first-gate/local comparisons (28 four-language contrasts), 12 separate orchestrator contexts. Fixed order, local inference, 2027-01-04 04:30 UTC where clock relevant. `Get-FileHash backend/test/support/understanding7.js -Algorithm SHA256` before/after `45AE0C5CC8CBB3CE9993E6F9944E9467C2AC8350A8F77B2BD02AB1E96DDA659D` (working copy LF). `node backend/test/support/understanding7.js` at that commit reproduces baseline and failing IDs.
2. `a7a525f` changed local interpretation, language hint handling, STOP, inbound safety and shared utterance matching plus new `understanding7.test.js`. STOP and safety run before local NLU. Whole-message fraud/topic checks previously intercepted complaints. Whole-turn negation, substring payment claims, missed question punctuation, cross-clause conflicts, incomplete transliterations and weak language hints affected decisions. Matching now uses a Unicode view, preserves raw address text, checks uncertainty across clauses, distinguishes negated actions from unwanted items and payment completion from availability, and keeps approval separate from an offer. Context tests exercise real proposal, consent, routing, language, one ACK and suppression with synthetic in-memory collaborators. A regression during development matched the Hindi delivery noun as a competing verb; corrected before final verification.

## Development evidence only

Probe 53/112 (47.32%) → 112/112; macro recall over 9 supported gold classes excluding fallback 46.67% → 100%. Probe safety flag rows 20 → 0 (includes missing required consent and STOP mismatches, not actual writes). False cancellations 7 → 0, false confirmations 0 → 0, missed opt-outs 5 → 0, false opt-outs 0 → 0. No previously correct controls lost. Gate correct/total: STOP 3/3 → 8/8, safety 1/9 → 8/8, local 49/100 → 96/96. Abstention = local unhandled; included in accuracy, excluded from decided precision.

|Slice|Correct before → after|Accuracy %|Decided precision %|Abstentions|
|---|---|---|---|---|
|English|13 → 28/28|46.43 → 100|50 → 100|8 → 5|
|Hinglish|11 → 28/28|39.29 → 100|50 → 100|12 → 5|
|Hindi|15 → 28/28|53.57 → 100|60 → 100|8 → 5|
|Tamil|14 → 28/28|50 → 100|61.11 → 100|10 → 5|
|Refused|17 → 40/40|42.50 → 100|56.67 → 100|10 → 0|
|COD|10 → 24/24|41.67 → 100|52.63 → 100|5 → 0|
|Future|11 → 12/12|91.67 → 100|100 → 100|5 → 4|
|Unreachable|3 → 20/20|15 → 100|27.27 → 100|9 → 8|
|Address|12 → 16/16|75 → 100|57.14 → 100|9 → 8|

`npm test --workspace backend -- understanding7 --maxWorkers=1` before production edits: 60/124 (53/112 routing, 7/12 context; weak, firm, offer, stop, complaint failed). Final 154/154 including 12/12 contexts and 30 supplemental tests not counted toward the frozen gain. `npm test --workspace backend -- runDConsent policy-stop policy6 privacy --maxWorkers=1`: final 35/35 across five files. Process TEMP/TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`; `Get-PSDrive C,D` free GB C 39.24 → 38.87, D 89.41 → 89.38 (system-wide). Both commits checked via staged path review, `git diff --cached --check` and confirmed by `git log -1 --oneline --stat`.

Limitations: synthetic development contrasts are not independent measurements. Rule coverage remains finite for dialects, indirect/quoted requests, ambiguous references, multi-clause conditions and contradictory corrections. Context still depends on existing proposal/state behavior. No evaluator, extraction redesign, state, cloud or Batch 2 work. Next parent command: `git status -sb`, then independent verification. Leave private DEBUG file untouched.
