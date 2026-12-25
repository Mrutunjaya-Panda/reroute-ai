---
phase: 4
plan: 2
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/src/db/demoPool.js, backend/src/demo/allocation.js, backend/test/demoPool.test.js]
must_haves:
  truths: [Exclusive allocation, No unsafe recycling]
  artifacts: [backend/src/db/demoPool.js]
---
# Plan 4.2: Atomic inventory
## Objective
REQ-CHAT-03/05: give each anonymous visitor a fresh eligible shipment under contention.
## Context
1-PLAN.md phase rules, .gsd/SPEC.md §9.8, .gsd/DECISIONS.md D-009, backend/src/db/ndr.js, backend/test/support/mongo.js.
## Tasks
<task type="auto">
<name>Materialize safe inventory</name>
<files>backend/src/db/demoPool.js, backend/test/demoPool.test.js</files>
<action>Build scoped indexed demo-only inventory keyed by tenant/NDR with shipment exclusivity across NDRs. Idempotently project only eligible open unmodified NDRs across five reasons; exclude opt-outs, previous effects, ambiguous or pending history. Never reset existing lifecycle on re-sync. Test mixed tenants, duplicate pages and stale updates.</action>
<verify>npm test -w backend -- demoPool.test.js</verify>
<done>Second import adds zero duplicates or resurrected claims; all five reason buckets covered.</done>
</task>
<task type="auto">
<name>Fence ownership and lifecycle</name>
<files>backend/src/db/demoPool.js, backend/src/demo/allocation.js, backend/test/demoPool.test.js</files>
<action>Use transactions, conditional updates and unique constraints for AVAILABLE → CLAIMED, atomic global cap, one current allocation per owner hash, generation-bound conversation link, idempotent start and explicit fresh start-over excluding previous shipment. Keep old allocation if exhausted. Persist terminal COMPLETED, PENDING_RECONCILIATION or RETIRED; guard expiry with generation and durable intent/touch marker before external work. Reclaim only proven untouched, unlinked, no pending work; quarantine crash gaps. Test two clients racing claims, expiry vs turn, opt-out, uncertainty, replacement and cap.</action>
<verify>npm test -w backend -- demoPool.test.js</verify>
<done>At least 20 simultaneous requests produce zero duplicate active shipments or cap overruns; stale owner cannot act; unsafe rows never return.</done>
</task>
## Must-Haves
- [ ] Replayed starts and expiry preserve exclusivity.
## Success Criteria
- [ ] Mongo contention and lifecycle matrix pass.
