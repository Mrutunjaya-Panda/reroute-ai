---
phase: 2
plan: 3
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/src/config/tms.js, backend/src/tms/retry.js, backend/test/tmsConfig.test.js, backend/test/retry.test.js, .env.example]
must_haves:
  truths: [Deadlines and retry bounds override throughput]
  artifacts: [backend/src/tms/retry.js]
---
# Plan 2.3: Bounded operational policy
## Objective
REQ-TMS-03/04, REQ-AUTH-03. Supply validated settings and a single attempt policy, not a second transport.
## Context
.gsd/SPEC.md §10; .gsd/DECISIONS.md D007 and Phase 2; backend/src/config/index.js. Inject synthetic settings only.
## Tasks
<task type="auto">
<name>Validated settings — medium / economical coding</name>
<files>backend/src/config/tms.js, backend/test/tmsConfig.test.js, .env.example</files>
<action>Extend configuration via a pure module; document blank placeholders only. Default integration off; require separate high-entropy 32-byte encryption and fingerprint keys when enabled, DEMO_TMS_API_KEY for demo only. Validate bounded batches, leases, 25s caller budget, 8s timeout, five total attempts, 1s base/30s cap and 28 total/14 bulk per rolling minute below hard 30. No host override or secret-bearing diagnostics.</action>
<verify>npm test -w backend -- tmsConfig.test.js</verify>
<done>Disabled startup works; missing, reused, malformed secrets and unsafe overrides rejected without echo.</done>
</task>
<task type="auto">
<name>Deadline policy — high / strong reasoning</name>
<files>backend/src/tms/retry.js, backend/test/retry.test.js</files>
<action>Implement pure attempt decisions using absolute deadline, persisted attempt count, injected clock/RNG, remaining call and cleanup budget. Exponential ×2 jitter capped at 30s, respect longer Retry-After seconds/date, conservative fallback. Only network, timeout, 429 and 5xx eligible; distinguish ambiguous POST for reconciliation, never independently loop writes.</action>
<verify>npm test -w backend -- retry.test.js</verify>
<done>Virtual-time cases prove exact bounds, long/missing headers, exhausted queue budget, zero retries on schema/auth/404/422, no sixth attempt.</done>
</task>
## Must-Haves
- [ ] AC2/3: policy cannot relax caps or shorten server waits.
## Success Criteria
- [ ] Both checks green; preserve Phase 1 defaults.
