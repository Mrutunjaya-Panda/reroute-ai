---
phase: 2
plan: 10
wave: 5
depends_on: [9]
gap_closure: false
autonomous: true
files_modified: [backend/src/server.js, backend/src/config/index.js, backend/src/runtime.js, backend/test/runtime.test.js, backend/test/privacy.test.js, backend/src/utils/logger.js, backend/src/middleware/errorHandler.js, backend/test/boundaries.test.js]
must_haves:
  truths: [One production composition enforces tenant and transport policies]
  artifacts: [backend/src/runtime.js, backend/test/boundaries.test.js]
---
# Plan 2.10: Runtime and security audit
## Objective
REQ-AUTH-03/04, REQ-TMS-01/03/06/07, REQ-WB-01/07. Verify all callers share one recovery system.
## Context
.gsd/SPEC.md §9.3/5/6/11; .gsd/DECISIONS.md Phase 2; backend/src/db/mongoose.js; plans 7–9. Synthetic inputs, disposable DB and fake transport only.
## Tasks
<task type="auto">
<name>Compose service — high / strong reasoning</name>
<files>backend/src/server.js, backend/src/config/index.js, backend/src/runtime.js, backend/test/runtime.test.js</files>
<action>Load validated config at startup. When enabled await DB and indexes, bind scoped services and middleware factories, private registration, one adapter/scheduler and handler registry. Start bounded tenant drains on boot, ticks and reconnect; stop cleanly. Enable demo bootstrap and initial sync only explicitly, not per restart. Expose backend facades, not future HTTP/UI. Preserve disabled health behavior.</action>
<verify>npm test -w backend -- runtime.test.js</verify>
<done>Boot twice with independent clients, reconnect, recover overdue jobs and observe no duplicate sync/effect. Demo, console and evaluator share adapter policies, not identities. Disabled mode makes zero calls; all flows make zero provisioning calls.</done>
</task>
<task type="auto">
<name>Leak resistance — high / strong reasoning</name>
<files>backend/test/privacy.test.js, backend/src/utils/logger.js, backend/src/middleware/errorHandler.js</files>
<action>Capture real configured logs, stderr, application errors, public DTOs and job/timeline metadata on successful, rejected, malformed and interrupted flows. Seed unique synthetic key/fingerprint, authorization, AWB, customer/address, courier_remark, timeline detail, payment URL, body and upstream exception canaries. Allowlist safe categories and counts; prevent nested exception, path/query and stack leaks.</action>
<verify>npm test -w backend -- privacy.test.js</verify>
<done>Expected sanitized diagnostics present, zero canaries or raw bodies outside required private processing/storage; no sensitive outbound note/reason.</done>
</task>
<task type="auto">
<name>Boundary guards — medium / economical coding</name>
<files>backend/test/boundaries.test.js</files>
<action>Check production import/call paths for HTTP clients, fixed host, direct model access, unscoped domain queries, unauthenticated runtime exports and tenant creation. Narrow exceptions to infrastructure, exact credential bootstrap and worker ID enumeration; seed violation snippets so guard regressions fail. Exercise cross-tenant jobs, credentials, action/timeline, quota, NDR and representative conversation/evaluation access via runtime or scoped harness.</action>
<verify>npm test -w backend -- boundaries.test.js</verify>
<done>Forbidden samples detected, authorized controls succeed and foreign operations leave rows and budgets unchanged. Save sanitized review notes for independent audit.</done>
</task>
## Must-Haves
- [ ] AC2/5/7–9: production wiring enforces isolation, no secret or transport bypass.
## Success Criteria
- [ ] Three focused checks green; no new public routes.
