---
phase: 2
plan: 6
wave: 2
depends_on: [1, 2, 3]
gap_closure: false
autonomous: true
files_modified: [backend/src/db/budget.js, backend/src/tms/scheduler.js, backend/src/tms/adapter.js, backend/test/budget.test.js, backend/test/adapter.test.js, backend/test/contention.test.js]
must_haves:
  truths: [Every network attempt spends shared capacity before send]
  artifacts: [backend/src/tms/adapter.js, backend/src/db/budget.js]
---
# Plan 2.6: Single paced transport
## Objective
REQ-TMS-01/03/04/05/06, REQ-WB-01, REQ-EVAL-02. Make bypass impossible at the production interface.
## Context
.gsd/SPEC.md §9.5; .gsd/DECISIONS.md D006–7 and Phase 2; docs/tms-contract-notes.md; plans 1–3. Disposable Mongo; fake HTTP at fetch boundary only.
## Tasks
<task type="auto">
<name>Shared rolling admission — high / strong reasoning</name>
<files>backend/src/db/budget.js, backend/src/tms/scheduler.js, backend/test/budget.test.js</files>
<action>Use one atomic Mongo ledger per internal key token including pre-registration, not per caller or tenant. Persist rolling sends, bounded expiring priority tickets, cooldown and in-flight reservations across restarts. Use shared DB time, interactive/evaluator FIFO before bulk, 28 total maximum, 14 bulk, no fixed-minute reset. Count held permits until send completion plus window conservatively; expire abandoned permits safely, never send stale permits. Fail closed on DB loss, cancel expired waiters.</action>
<verify>npm test -w backend -- budget.test.js</verify>
<done>Two schedulers on separate connections at window edges and restart respect limits, priority, cancellation and independent-key isolation.</done>
</task>
<task type="auto">
<name>Fixed-host adapter — high / strong reasoning</name>
<files>backend/src/tms/adapter.js, backend/test/adapter.test.js</files>
<action>Bind internal credential provider, closed codecs and scheduler to sole HTTPS fetch at https://d2fx6o52qv8n2b.cloudfront.net, reject redirects/host overrides and invalid Bearer before dispatch. Require persisted write permit/key plus final dispatch guard for POST. Reacquire for every read retry including PIN, shipment and bootstrap. Abort through body read; enforce deadline including waits. Apply plan 3, persist shared 429 cooldown before release even on final attempt. Single POST attempt returns classified result to durable dispatcher. Sanitize parse/network/abort errors.</action>
<verify>npm test -w backend -- adapter.test.js</verify>
<done>Wire assertions cover every operation/header, unknown path, malformed JSON, redirect, 401/404/422 once, 429 wait, 500/network/hung body recovery, attempt/deadline cutoffs and no raw errors.</done>
</task>
<task type="auto">
<name>Contention proof — medium / economical coding</name>
<files>backend/test/contention.test.js</files>
<action>Use two real adapter instances and DB clients with deterministic shared test clock seam. Queue mixed bulk pages, foreground lookup, PIN, guarded writes, read-back and retries across several minutes. Independently scan actual transport timestamps for every sliding 60s window, not internal counters. Inject 429 across callers and restart mid-window.</action>
<verify>npm test -w backend -- contention.test.js</verify>
<done>Nonempty traffic of each class, maxima ≤28 and ≤14 bulk, priority order and no dispatch during cooldown evidenced by sanitized counts.</done>
</task>
## Must-Haves
- [ ] AC2/3/9: one bounded path even on retry, no real upstream calls.
## Success Criteria
- [ ] Three checks green; retain maxima and retry timing evidence.
