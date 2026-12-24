---
phase: 2
plan: 8
wave: 3
depends_on: [4, 5, 6]
gap_closure: false
autonomous: true
files_modified: [backend/src/db/actions.js, backend/src/db/timeline.js, backend/src/actions/evidence.js, backend/test/actions.test.js, backend/test/timeline.test.js, backend/test/evidence.test.js]
must_haves:
  truths: [Each confirmation binds one immutable intent, Only positive evidence permits Verified]
  artifacts: [backend/src/db/actions.js, backend/src/actions/evidence.js]
---
# Plan 2.8: Action ledger and verification rules
## Objective
REQ-WB-02/03/04/05/07, REQ-AUTH-04. Make safe dispatch and honest history durable.
## Context
.gsd/SPEC.md §9.2/5; .gsd/DECISIONS.md D009–10 and Phase 2; sanitized .gsd/RESEARCH.md §3.3; plans 4–6. Synthetic isolated tests only.
## Tasks
<task type="auto">
<name>Atomic intent — high / strong reasoning</name>
<files>backend/src/db/actions.js, backend/test/actions.test.js</files>
<action>Persist scoped action ID, unique confirmation and stable random idempotency key, bound credential version, immutable canonical operation/target/payload and digest before network. Transactionally enqueue recovery with creation; protect sensitive payload using vault. Serialize unresolved shipment intents, permit genuinely new confirmations only after resolution. STOP persists immediate suppression independently, supersedes unsent work and enqueues opt-out without blocking on prior ambiguity. Use conditional fenced claims and digest recheck to issue adapter permits.</action>
<verify>npm test -w backend -- actions.test.js</verify>
<done>Real two-client competing confirmations yield one intent/key/job and one claim; changed payload, foreign scope, tampering, stale claims and conflicting writes rejected; STOP survives restart.</done>
</task>
<task type="auto">
<name>Truthful transitions and timeline — high / strong reasoning</name>
<files>backend/src/db/actions.js, backend/src/db/timeline.js, backend/test/timeline.test.js</files>
<action>Implement conditional Pending, Submitted, Acknowledged, Verified, Retry scheduled, Uncertain, Failed and Requires human intervention transitions. Atomically append per-tenant shipment sequence for confirmation/decision, each dispatch attempt, result, retry, read-back and failure with safe reason codes and UTC times. Expose authorized console service DTO with verified flag, no raw details, payloads, identifiers from upstream or keys. Require positive matcher for Verified.</action>
<verify>npm test -w backend -- timeline.test.js</verify>
<done>Ordered history covers all states, rollback leaves no phantom event, stale regression/foreign access denied; only matched state shows verified flag. Use injected matcher until next task.</done>
</task>
<task type="auto">
<name>Bind read-back matcher — high / strong reasoning</name>
<files>backend/src/actions/evidence.js, backend/src/db/actions.js, backend/test/evidence.test.js</files>
<action>Bind production matcher to plan 6 decoded same-target read-back. Compare fresh timeline against persisted pre-write baseline plus REATTEMPT_SCHEDULED and exact date/slot, ADDRESS_UPDATED and all address fields, PAYMENT_LINK_SENT with PREPAID_PENDING and link presence only, RTO_CONFIRMED status/event, or CUSTOMER_OPTED_OUT plus true flag and durable local suppression even under NDR. Persist minimal evidence codes only; ambiguity never verifies.</action>
<verify>npm test -w backend -- evidence.test.js timeline.test.js</verify>
<done>All five positive fixtures verify; stale, incomplete, wrong shipment and contradictory cases do not. Never infer paid.</done>
</task>
## Must-Haves
- [ ] AC5/6/7/9: immutable guarded intent, scoped evidence history.
## Success Criteria
- [ ] Three checks green; no direct transport in ledger.
