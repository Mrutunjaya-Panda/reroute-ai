---
phase: 2
plan: 6
completed_at: 2026-12-24T22:22:00+05:30
duration_minutes: 6
---

# Single paced transport

Three tasks completed; 17/17 focused tests passed on disposable local Mongo with synthetic traffic and fake fetch only.

| Task | Commit | Verification |
|---|---|---|
| Mongo rolling ledger and scheduler (`backend/src/db/budget.js`, `backend/src/tms/scheduler.js`) | d443f5b | `npm test -w backend -- budget.test.js` 4/4 |
| Vault-bound fixed-host transport (`backend/src/tms/adapter.js`) | 7b8a79a | `npm test -w backend -- adapter.test.js` 12/12 |
| Cross-client timestamp proof (`backend/test/contention.test.js`) | eba47f5 | `npm test -w backend -- contention.test.js` 1/1 |

## Evidence

The two-client simulation recorded 96 fetch calls: 45 bulk, 23 lookup, 22 PIN, 3 guarded POST and 3 shipment read-back. Independent sliding-window maxima were 28 total and 14 bulk. The 429 retry and peer resumed at 3,000 ms; no earlier peer send. After adapter recreation the waiting foreground write preceded bulk in all three rounds. The budget and adapter tests also covered storage loss, stale holds, cancellation, malformed responses, deadline cutoffs and final-attempt cooldown.

## Integration and limitations

`createTmsAdapter` supplies `vault` for identity dispatch and `bootstrap` for access checks only. Dispatch accepts `{ input, deadlineMs, signal, permit }`. POST fails closed without the composition-time `authorizeWrite({ permit, input, fingerprint })` guard. The durable owner must validate the stored intent and fence, then return `{ persisted: true, idempotencyKey, previousAttempts }`. POST transport never retries itself. No live upstream behavior or production wiring verified here.

## Deviations

None. The first adapter run caught an order-sensitive JSON assertion in the test; comparing parsed bodies preserved exact field checks and the rerun passed.
