# Phase 2 boundary evidence — 2026-12-25

Deterministic regression (before recovery fix): Node 22.23.1, local single-member `rerouteTest`, synthetic transport. Sanitized excerpts from root `npm test` (pretest builds the frontend):

```text
vite v8.4.5 building client environment for production...
✓ 16 modules transformed.
✓ built in 402ms
RUN v5.1.2
Test Files  33 passed (33)
Tests  326 passed (326)
Duration  90.43s (tests 71%, import 27%, transform 1%)
```

No skips. Previous run: 256 passed, 70 failed. One stale example-file assertion rejected blank TMS settings; 69 failures clustered in 18 replica-set files with timeouts and a missed waiter. Serializing files removed cross-file database contention without changing test deadlines, isolation or concurrent clients. Smoke file time fell from 32.53 to 3.88 s. The harness checks the local primary and unique database before use, rechecks before dropping its own database and destroys both clients in `finally`. Focused hygiene, contention and smoke: 27/27 in 12.17 s.

## Architecture and observed behavior

TMS and demo default off. Verified tenant bindings separate identity from encrypted credentials. A fixed-host adapter shares a durable per-key rolling budget across foreground calls, retries and bulk jobs. Defaults: 28 total and 14 bulk per 60 s, 25 s caller budget, 8 s call timeout, five attempts, 1–30 s backoff, batches of ten and 60 s leases. Lease ownership fences stale workers. Persisted intents precede dispatch; acknowledgement alone cannot verify an effect.

- `contention` stdout: `total: 28, bulk: 14, counts: { bulk: 45, lookup: 23, pin: 22, write: 3, readback: 3 }, retryMs: 3000`. These are sliding maxima and whole-test counts respectively. Bulk woke first but yielded: write → read-back → bulk.
- `sync` assertions: checkpoint page 1 → 2 after restart → null at completion. Each full pass requested 40 × 50; two tenants retained 2,000 each, 4,000 total, zero additions on repeat. Targeted refresh left bulk progress unchanged.
- `races` assertions: competing ticks claimed one job; one POST, one simulated effect. Concurrent confirmations without upstream deduplication produced one action and one job. Sample history: Pending → Submitted → Acknowledged → Verified. `dispatch` checked all five operations; stale GET produced Uncertain and pending reconciliation.

## Traceability and security checks

AC numbers follow ROADMAP lines 124–133. Names refer to `backend/test/<name>.test.js`.

| AC | Requirements | Named suites and checks |
|---|---|---|
| 1 | REQ-TMS-02 | sync, contracts: pagination, restart, targeted refresh and query shape |
| 2 | REQ-TMS-03 | budget, contention: FIFO foreground priority, cooldown and rolling caps |
| 3 | REQ-TMS-04 | retry, adapter, recovery: transient vs terminal errors, deadlines and persisted retry delay |
| 4 | REQ-TMS-05, REQ-WB-01, REQ-WB-06 | contracts, intent, dispatch: PIN format, validity, serviceability and mismatch gates |
| 5 | REQ-WB-02, REQ-WB-03 | actions, races, recovery: immutable confirmation, takeover, original key and bytes |
| 6 | REQ-WB-01, REQ-WB-04, REQ-WB-05, REQ-WB-07 | evidence, dispatch, recovery, timeline: read-back, uncertain outcomes, escalation and ordered history |
| 7 | REQ-AUTH-03, REQ-AUTH-04, REQ-WB-07 | identity, vault, isolation, boundaries: encryption, rotation, scoped queries, foreign access denied before I/O |
| 8 | REQ-TMS-01, REQ-TMS-07, REQ-AUTH-03 | adapter, registration, runtime: fixed transport, proof before registration, restart and shared quota |
| 9 | REQ-TMS-06, REQ-WB-06, REQ-WB-07 | privacy, hygiene, timeline: synthetic leak markers, safe reasons, projections, tracked paths and exact blank placeholders |
| 1–10 | REQ-EVAL-02 | Root regression above and separate owner evidence below. |
| 10 | REQ-TMS-01, REQ-WB-01 | smoke: injected transport, competing clients and restart guard; owner-verified synthetic reattempt below. |

## AC10 — owner-run sandbox checkpoint (UTC)

The owner confirmed completion of the read, review and separately approved write. Sanitized results:

```text
2026-12-25T01:18:31.495Z negative target-validated attempts 5 posts 0
2026-12-25T01:19:21.793Z read-back verified attempts 4 posts 1
```

One earlier failed list attempt (HTTP status unknown) brings the guarded smoke total to **10 attempts, 1 POST**, with one synthetic reattempt verified by read-back. Two separate owner diagnostic GETs returned HTTP 200 and showed object items; neither establishes the failed request's status. Diagnostics and provisioning are outside the smoke count. The object-item and guard recovery fix (`d3c5982`) passed 55/55 affected tests.

Manual review: the supplied output contains only timestamps, categories and counts. The read stage made no POST; the write stage reported verified, not merely acknowledged. The limiter maxima and priority, lease fencing and single claim, audit history and privacy checks above and in the [runtime review](../.gsd/phases/2/10-SUMMARY.md) are deterministic evidence, not live telemetry. No private logs, ledger, leases or audit rows were inspected here. No claim about live replay or throttling. Preserve the [guard](tms-smoke.md); independent `/verify 2` must not repeat the session.
