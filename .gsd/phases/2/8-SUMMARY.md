---
phase: 2
plan: 8
completed_at: 2026-12-24T22:32:30+05:30
duration_minutes: 6
---

# Action ledger and verification rules

3/3 tasks completed. All required checks passed with synthetic data and local disposable MongoDB; no external calls.

| Task | Commit | Verification (`npm test -w backend -- …`) |
|---|---|---|
| Encrypted scoped intent, atomic recovery, suppression and fenced adapter permission | aa6b99a | actions.test.js: 2/2 |
| Conditional states, transactional sequence and safe history | a780acc | timeline.test.js: 2/2 |
| Bind fresh same-target evidence for five operations | a9dba81 | evidence.test.js timeline.test.js: 8/8 |

Final combined run: `npm test -w backend -- actions.test.js evidence.test.js timeline.test.js` — 3 files, 10/10 passed, 1.28s. Two clients competed for confirmation/claim; rollback left no timeline gap. Tests covered stale permits, mismatched payload, foreign access, STOP, and absent or contradictory evidence.

## Files and handoff

- `backend/src/db/actions.js` and `backend/test/actions.test.js`: `confirm(actionsScope, jobsScope, {confirmationId, version, input, baseline})` enqueues `reconcile` or `optOut` by action ID. `claim` returns a local permit and decrypted canonical input. Bind `authorizeWrite` to the adapter. Do not log claims. Retry scheduled releases the lease; ambiguous Submitted claims need reconciliation before retry.
- `backend/src/db/timeline.js` and `backend/test/timeline.test.js`: sequence and suppression live on the shipment head. `history` requires timeline/read; `transition(permit, from, to, options)` uses fixed reason codes. Only definitive rejection should become Failed; human review retains the conflict lock.
- `backend/src/actions/evidence.js` and `backend/test/evidence.test.js`: pass decoded shipment data, not response envelopes. Supply a baseline or `captureBaseline(permit, shipment)` before dispatch, especially after immediate STOP. Missing baseline, changed prefix or multiple new events cannot verify. Pass decoded POST data as `acknowledgement` on Acknowledged and GET data as `readBack` on Verified. Plan 6 only exposes link presence on POST; missing link evidence remains unresolved, never paid.

## Deviations

None. Removed the temporary matcher injection from the timeline test when binding production evidence. Dispatch orchestration, job lifecycle and live validation remain outside this plan.
