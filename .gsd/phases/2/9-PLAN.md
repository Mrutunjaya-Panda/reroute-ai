---
phase: 2
plan: 9
wave: 4
depends_on: [7, 8]
gap_closure: false
autonomous: true
files_modified: [backend/src/actions/dispatch.js, backend/src/actions/recover.js, backend/test/dispatch.test.js, backend/test/recovery.test.js, backend/test/support/upstream.js, backend/test/races.test.js]
must_haves:
  truths: [No blind resend after ambiguity, Unconfirmed effects never return success]
  artifacts: [backend/src/actions/dispatch.js, backend/src/actions/recover.js]
---
# Plan 2.9: Dispatch, reconcile and recover
## Objective
REQ-WB-01/02/03/04/05/06/07, REQ-TMS-03/04/05, REQ-EVAL-02. Join durable claims to real adapter policy.
## Context
.gsd/DECISIONS.md D006–10 and Phase 2; docs/tms-contract-notes.md; plans 7–8. Real disposable Mongo and adapter, synthetic upstream only.
## Tasks
<task type="auto">
<name>Guarded foreground path — high / strong reasoning</name>
<files>backend/src/actions/dispatch.js, backend/test/dispatch.test.js, backend/test/support/upstream.js</files>
<action>Expose one trusted demo/operator/evaluator service. Validate locally before I/O, persist and claim, capture shipment baseline, require matching valid+serviceable PIN before address POST. After admission immediately recheck lease, active credential, suppression, takeover/eligibility, IST date and digest; atomically persist Submitted and attempt before sending. No DB transaction across HTTP. Record acknowledgement then require read-back via matcher within caller deadline including waits. Return sanitized non-success and durable follow-up unless verified.</action>
<verify>npm test -w backend -- dispatch.test.js</verify>
<done>All five verified paths and mismatches checked; independent DB reader at transport proves persistence order. Invalid inputs/changed intent make zero calls; PIN failures, midnight rollover, STOP and lost eligibility prevent mutation.</done>
</task>
<task type="auto">
<name>Recover uncertain work — high / strong reasoning</name>
<files>backend/src/actions/recover.js, backend/src/actions/dispatch.js, backend/test/recovery.test.js</files>
<action>Wire retry, reconciliation and opt-out handlers using same claims, persisted total attempts, deadline and backoff. Treat expired Submitted, lost response, malformed success, 5xx, timeout and interrupted acknowledgements as ambiguous: read first; mismatch or unavailable evidence stays unverified, schedule bounded reconciliation then human intervention. Only replay on established safe non-application (e.g. explicit rate rejection), identical stored key/bytes and credential, never infer safety from absent timeline or undocumented retention. No blind terminal retries. Keep suppression on all failures.</action>
<verify>npm test -w backend -- recovery.test.js</verify>
<done>Lost accepted response verifies from GET only; rejected 429 then restart retries identical bytes/key after wait. 500, network loss, deadline, revoked credential, stale evidence and opt-out failures produce durable truthful history without fresh keys or false success.</done>
</task>
<task type="auto">
<name>Crash and contention proof — high / strong reasoning</name>
<files>backend/test/races.test.js, backend/test/support/upstream.js</files>
<action>Use independent Mongo clients/service graphs and barriers, recreate after disconnect at pre-send, post-send/pre-save and post-read boundaries. Race duplicate confirmations, evaluator versus worker, duplicate ticks, delayed old owner and expired leases. Count actual POSTs separately from effects with a stateful synthetic upstream that can apply every send, lose responses or replay original result.</action>
<verify>npm test -w backend -- races.test.js</verify>
<done>Exactly one POST and effect in applied races even without server dedupe; stale owners cannot commit, unresolved pre-send gap escalates safely, zero changed-payload sends. Record sanitized counts.</done>
</task>
## Must-Haves
- [ ] AC3–6: foreground and recovery share enforcement; no upstream exactly-once assumption.
## Success Criteria
- [ ] All checks green including durable queue and timeline assertions.
