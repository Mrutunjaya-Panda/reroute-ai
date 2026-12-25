---
phase: 4
plan: 20
completed_at: 2026-12-25
---

# Owned shared engine — local gap checks

| Task | Commit | Evidence (`npm test -w backend --` with named suites) |
|---|---|---|
| Demo allocation, sync, limits, replenishment | 4556e30 | demoPool, demoMaintenance, adapter, registration, sync, budget: 26 passed. 30 claims across two replica clients yielded exactly five distinct allocations at cap five. A crash after synthetic creation froze the reservation. |
| Conversation partitions and handoff | af638be | channel, handoff, races: 8 passed after correcting two test tenant IDs to valid synthetic 24-hex IDs. conversation-store, orchestrator-core, jobs, dispatch, policy-stop, eval-contract: 30 additional passed. Leased reminder invalidated, blocked NLU produced no reply, owner submission deduplicated, STOP dispatched during takeover. |
| Runtime composition and HTTP | 8425642 | browserRuntime, chatApi, eval-contract, runtime, server-lifecycle, isolation, recovery: 35 passed. After final integration guards, browserRuntime, chatApi, eval-contract, demoPool, dispatch: 26 passed. Real cookie/CSRF HTTP 200 start, 409 replacement denial, 200 capture/confirm/replay. One injected POST per scenario: matching GET VERIFIED, lost response without evidence UNCERTAIN. Five reasons, stale owner denial and both simulated-clock worker ticks exercised. |

## Deviations and integration

- Maintenance uses the runtime worker drain and existing durable sync/recovery jobs rather than a new maintenance job type. Bulk open rows are candidates; allocation requires fresh matching lookup and clean shipment timeline before linking. Replenishment is off unless explicitly enabled by trusted composition (`browser.replenish`); no production flag enabled. Unknown creation requires manual reconciliation. Touched inventory is never recycled.
- Existing app routing from plan 19 retained. Plan 21 must bind operator aliases and owner identity to `services.detail(id)`, `takeover(id,{operatorId})`, `reply(id,{operatorId,requestId,text})`; never return raw service rows. Add queue, worker health, metrics and UI evidence there. Customer endpoints use session alias, optional requestId (8–80 word/hyphen chars), reasonCode/startOver, text/addressAlias; poll GET messages for revision/status. Browser e2e including native text, PIN and dual-view proof remains for plan 21 and the parent regression.

Only disposable rerouteTest and injected synthetic transports were used. No live proof, consolidated build, push or phase acceptance. Next: plan 21; retain owner gate.
