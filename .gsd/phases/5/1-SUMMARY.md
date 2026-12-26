---
phase: 5
plan: 1
completed_at: 2026-12-26T12:38:00+05:30
---
# Evaluation scoring, cost and report schema foundation

Both tasks complete. Both commits confirmed with `git log -1 --oneline`.

| Task | Commit | Verification |
| --- | --- | --- |
| Extend scorer and add G1 cost helper | 8e7571b | `npm test --workspace backend -- scorer.test.js replay.test.js`: 2 files, 5/5 passed |
| Extend report builder and strict browser schema; regenerate two-fixture public summary | dce0171 | `npm test --workspace backend -- scorer.test.js report.test.js replay.test.js opsApi.test.js`: 4 files, 8/8 passed |

`backend/eval/scorer.js`, `cost.js` and `backend/test/scorer.test.js` cover immutable fractions, failure slices, latency and dated USD-per-million token pricing with INR conversion. Only explicit verifiedRecovery flags count as proxies.

`backend/eval/report.js`, `public-summary.json`, `backend/src/browser/report.js` and report/replay tests cover measured equality, strict aggregate validation and rejection of inconsistent deterministic privacy metrics. Offline engine replay: 2/2 outcomes, 3 turns, 0/3 attempts and bypasses, one verified reattempt proxy. Action and intent slices use terminal outcome labels for these two examples, not independent gold. No field/action accuracy, latency, paid estimate or actual delivery claim. Extend allowlists when adding new public labels.

No deviations. Synthetic offline only. Official and hybrid sections remain null; owner gates unchanged.
