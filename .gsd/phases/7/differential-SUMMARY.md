---
phase: 7
plan: differential
completed_at: 2026-12-29
---

# Batch 1 differential closure

Started at d1cd95e on feat/accuracy-v2. Three tasks completed. Synthetic memory tests use a fixed clock, offline NLU, actual orchestration and a dispatch spy.

| Task | Commit | Red → green |
|---|---|---|
| Payment reversals, language alternatives and schedule withdrawal before merging | 31c8638 | 12 failures including schedule fixture issues → 16/16 guards |
| Explicit prepaid commitments and live offer validation for bare methods | f9516b4 | 12 failures → 40/40 |
| Direct return complements and bounded STOP gratitude | this commit | 6 failures including two incorrect dispatch expectations → 57/57 |

Local and language parsing reject ambiguities before proposal creation. The orchestrator uses the existing validated replacement payload, not reason alone. Return and payment choices require a separate confirmation; repeated consent did not duplicate dispatch. STOP dispatched only opt-out and cleared the pending action. Corrected the harness to use a supported scheduling reason and in-window dates, and to expect opt-out itself.

Deviation: backend-local Vitest entry point missing; used the installed workspace runner from backend: `node ..\node_modules\vitest\vitest.mjs run test/batch1-differential.test.js --maxWorkers=1 --no-color` (task 1 added `-t guards`). Final: 1 file passed, 57 tests passed, none skipped.

Deferred to parent: remaining regression check, aggregate validation and Batch 1 disposition. No phase gate claim. Next: `git status -sb`.
