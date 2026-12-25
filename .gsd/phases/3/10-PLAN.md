---
phase: 3
plan: 10
wave: 5
depends_on: [8, 9]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/conversation/orchestrator.js, backend/test/orchestrator-stop.test.js, backend/test/orchestrator-reminders.test.js, backend/test/orchestrator-takeover.test.js]
must_haves:
  truths:
    - STOP durably suppresses the conversation first, cancels pending reminder/handoff/automation, attempts TMS opt-out synchronously, acknowledges once, and returns an empty messages array for later turns including restarts, delayed jobs and failures without claiming undo.
    - Reminder/handoff jobs send exactly one reminder after configured silence, schedule handoff after configured additional silence, cancel on reply and escalate without a stale reminder after overdue downtime.
    - Human takeover cancels queued sends and jobs and suspends automation so subsequent evaluator turns return an empty messages array.
  artifacts: [backend/src/conversation/orchestrator.js, backend/test/orchestrator-stop.test.js, backend/test/orchestrator-reminders.test.js, backend/test/orchestrator-takeover.test.js]
  key_links:
    - orchestrator uses jobs.enqueue/cancelByRef, runner eligibility guards, store suppression/takeover flags and action dispatch opt-out.
    - delivery sink is injected; the default records only encrypted outbound state plus sanitized log metadata without any external network or channel claim.
---
# Plan 3.10: STOP suppression, reminders/handoff and takeover semantics
## Objective
REQ-POLICY-05, REQ-SAFE-04, REQ-SAFE-03. Extend the orchestrator with durable opt-out override, controllable-clock reminder/handoff automation and human takeover cancellation on top of Phase 2 jobs and reconciliation.
## Context
.gsd/SPEC.md §7.5, §9.6, §10.1; .gsd/DECISIONS.md D-007, D-009, D-010; plans 7, 8, 9; backend/src/db/jobs.js; backend/src/jobs/runner.js; backend/src/actions/{dispatch,recover}.js; backend/test/support/mongo.js. Tests use controllable clock/jobs, mocked TMS and synthetic sinks; never real-time waits or outbound messaging.
## Tasks
<task type="auto">
<name>Implement durable STOP override and TMS opt-out synchronization</name>
<files>backend/src/conversation/orchestrator.js, backend/test/orchestrator-stop.test.js</files>
<action>Run stop.js before other intent handling on every turn. On first STOP, atomically persist durable conversation suppression plus opt-out state in the encrypted store before any remote call, cancel pending reminder/handoff/automation jobs via jobs.cancelByRef(conversationId), clear any local queued sends, and invoke the existing dispatch opt-out action synchronously with a stable confirmation id/version and the remaining turn deadline. Verified opt-out yields one immediate acknowledgement; future turns, delayed jobs and restarts return messages: [] with no repeated acknowledgement. When opt-out is failed, lost or deadline-exhausted, keep durable local suppression, rely on the existing internal optOut job retry/reconciliation, never claim the opt-out was undone, and return sanitized non-success only for that required unresolved write turn. Re-read durable state at each turn start so suppression works with a cold process. Tests cover STOP at greeting, capture, confirm, pending, after reminder and before handoff, restart between turns, delayed/overdue jobs, lost-response/failed opt-out with internal retry, duplicate STOP, one-ack maximum, zero later sends or provider calls, opted_out reconciliation and absence of undo/paid/free promises.
Steps: 1. Add suppression-first STOP handling. 2. Wire stable opt-out dispatch and scoped job cancellation. 3. Add every-stage, restart, failure and retry tests.
AVOID: waiting for TMS before local suppression, allowing queued reminders after STOP, or classifying STOP with a model because durable precedence, zero inference and honest retries are explicit requirements.
USE: encrypted suppression flags, deterministic stop policy, existing optOut recovery job and stable confirmation identity because Phase 2 already reconciles opt-out truthfully.</action>
<verify>npm test -w backend -- orchestrator-stop.test.js</verify>
<done>STOP tests pass at every stage: one acknowledgement then silence, durable empty messages, jobs cancelled, synchronous opt-out with internal retry/reconciliation, no false undo and restart persistence.</done>
</task>
<task type="auto">
<name>Implement controllable-clock reminder and handoff jobs with stale-delivery guards</name>
<files>backend/src/conversation/orchestrator.js, backend/test/orchestrator-reminders.test.js</files>
<action>Schedule durable reminder and handoff jobs using the existing job store and runner. When a conversation becomes silent after an outbound turn and is not confirmed, suppressed, opted out or taken over, enqueue one reminder due at now + conversation.reminderDelayMs (default 10 minutes) keyed by conversation and NDR; on reminder delivery at most once per conversation, send a localized template and enqueue the handoff job due at reminder delivery time + conversation.handoffDelayMs (default total 20 minutes). Any customer reply marks the reply time and cancels obsolete pending reminder/handoff jobs through jobs.cancelByRef; later silence may schedule only a remaining allowed reminder if policy permits and never more than one reminder per NDR conversation. Every runner handler rechecks persisted state, suppression, takeover, active NDR and cancellation under the existing guard immediately before delivering. If a process was down past the handoff deadline, suppressed or already overdue jobs must not emit a stale reminder; instead record an escalation/missed-reminder event and enqueue handoff/escalation according to policy. Use injected now, wait/advance helpers, due-job pump and fake delivery sink; no real timers or sleeps. Tests advance a controllable clock through 10 and 20 minutes, reply before and after reminder, duplicate job ticks, restart with overdue jobs, suppressed/takeover state and cancelled jobs, asserting one reminder maximum, exact due ordering, no stale sends and valid runner outcomes.
Steps: 1. Add reminder/handoff scheduling and reply cancellation. 2. Wire guarded runner handlers with overdue escalation. 3. Add deterministic timing, duplicate and downtime tests.
AVOID: interval sleeps, wall-clock waits, more than one reminder or sending a stale reminder after overdue downtime because deterministic clock and honest escalation are required.
USE: jobs.enqueue/cancelByRef, runner eligibility/guard and injected clock because Phase 2 already provides lease-fenced durable execution.</action>
<verify>npm test -w backend -- orchestrator-reminders.test.js</verify>
<done>Reminder/handoff tests pass: reminder at 10 minutes, handoff at 20, one-reminder cap, reply cancellation, duplicate-tick safety, overdue suppression/escalation and no real-time waits.</done>
</task>
<task type="auto">
<name>Implement human takeover cancellation and automation suspension</name>
<files>backend/src/conversation/orchestrator.js, backend/test/orchestrator-takeover.test.js</files>
<action>Add an internal takeover entry on the conversation orchestrator that atomically persists takeover state for one conversation, cancels pending reminder/handoff/automation jobs via cancelByRef, clears locally queued automated sends, and marks automation suspended as if an operator had assumed control. Any in-flight handler must observe takeover via the existing guard/recheck and deliver nothing. Subsequent evaluator customer turns while takeover is active persist the inbound message as internal history but return messages: [] and produce no automated response; a human operator message path may record an operator-authored message in the same conversation without invoking automation. Tests toggle takeover during capture, after confirmation, while reminder/handoff pending and during concurrent turn processing; assert queued sends/jobs cancelled, no automation after takeover, empty evaluator responses, operator message present internally, state surviving restart and no false status claims. Integration seam for Phase 4 console is the orchestrator method only; no UI routes are added here.
Steps: 1. Add durable takeover transition and cancellation. 2. Respect takeover in turns and runner guards. 3. Add operator-record and concurrency/restart tests.
AVOID: UI/operator session work, re-enabling automation automatically or letting a queued handler fire after takeover because Phase 3 owns only shared semantics and durable cancellation.
USE: the same encrypted state flags and cancelByRef seam as STOP so takeover behaves consistently across runtime and future console.</action>
<verify>npm test -w backend -- orchestrator-takeover.test.js</verify>
<done>Takeover tests pass: state persists, queued sends/jobs cancelled, in-flight guards suppress delivery, subsequent evaluator turns return empty messages and operator record path works without UI scope creep.</done>
</task>
## Must-Haves
- [ ] AC6/AC10/AC11: STOP one-ack silence, durable suppression, opt-out retry and truthful outcomes pass across stages/restarts.
- [ ] AC9: 10-minute reminder, 20-minute handoff, one-reminder maximum, reply cancellation, overdue suppression/escalation and takeover cancellation pass with controllable clock.
- [ ] REQ-SAFE-03/04, REQ-POLICY-05: no stale automation, duplicate sends or false undo/paid claims.
## Success Criteria
- [ ] All three orchestrator suites pass with zero real waits/network calls; runtime plan 11 can expose the shared conversation entry.
