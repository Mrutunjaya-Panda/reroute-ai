---
phase: 7
plan: 2
base: e6d0f0f
backend_tree: 80280dde512dbf81cf21268784a5bd343792beda
---

# Batch 4 — execution and reconciliation

Three tasks completed on `feat/accuracy-v2`; candidate is the commit containing this summary. No release or push. Independent verification remains with the parent.

## Evidence

`npm.cmd test --workspace backend -- resolutionExecution7.test.js --maxWorkers=1` passed **27/27** in 42.17s. All cases use the disposable `withMongo` harness (direct local replica set, random database, target checks and finally cleanup), real runtime, indexes and adapter with synthetic fetch. Owner-managed MongoDB left running. No private evaluation, provider requests or full suite.

1. **Receipts — dcf2b47.** `-t receipts` passed 4/4. At base, concurrent start and approval each returned the intended reply to only 1/2 callers, retry returned no reply, and changed input was accepted. After: 2/2 each, stable replay, conflicting reuse rejected. The combined retry/conflict schedule recorded 3→1 customer turns and 1→1 simulated effects. Replaying an earlier affirmative against a later proposal added 2→0 messages and attempted 1→0 unauthorized writes. Independent tenants produced two separate keys. The encrypted message ledger holds scoped fingerprints, ownership and checkpoint/result records. Local writes commit with their receipt; duplicate publication aborts the transaction.
2. **Durability — 5c5c657.** `-t durability` passed 11/11. Four of the first eight probes failed before the fix. Interrupted insertion left UNCERTAIN without a job; rollback now preserves the proposal. After a simulated interruption just after commit, durable obligations increased 0→1, recovered with two workers and one exact POST/effect. A changed revision allowed 1→0 stale POSTs. Racing STOP changed suppression from false to true, opt-out effects 0→1, prior replies zero. Stale permit, takeover and corrupt payload remained unsent. A Submitted operation without proof stayed uncertain with one attempt and zero effects. Additional cases covered STOP recovery, edit fencing and exact encrypted address transport. The transaction binds conversation state, approval, action and job; the Submitted transaction checks live state and independently projected body. Network calls remain outside both transactions.
3. **Reconciliation — candidate.** Nine identical synthetic address schedules before/after: control, lost response, late read, delayed match, mismatch, unavailable read, competing timeline, interruption before reply, explicit rejection. POST attempts **9→9**; durable actions verified **5→5**, failed **1→1**, uncertain routed to review **3→3**. Simulated carrier effects correct/missing/incorrect/duplicate **8/1/0/0→8/1/0/0** (the rejection is the missing effect). Actual effects are recorded separately from deliberately distorted GET evidence. Conversation VERIFIED **2→5**, FAILED **1→1**, UNCERTAIN **4→3**, stranded DISPATCH **2→0**. Only two immediate successes both times. No false success on the three inconclusive cases, six evidence reads each including the initial check. Existing strict evidence matching needed no change. Recovery projects linked status before retirement, silently and idempotently. Three additional restart checks covered explicit retry, takeover and STOP. Incomplete receipts resume from proof, never by reinterpreting the approval.

## Scope and limitations

Two within-plan wiring adjustments: runtime passes transactional preparation in Task 2; the conversation repository retains the resumable checkpoint on unresolved replies in Task 3. No route, adapter contract or release evidence changes. Tests inject faults at driver/transport boundaries and recreate runtime instances, not OS process kills. Address checks compare transport to the approved projection, not correctness of interpretation. No migration of historical unlinked actions, no live carrier assurance, no claim of successful resolution when evidence is missing. Prior release blockers remain. Next parent check: `git rev-parse HEAD:backend` against the frozen tree above.
