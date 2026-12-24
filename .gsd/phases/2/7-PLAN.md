---
phase: 2
plan: 7
wave: 3
depends_on: [4, 5, 6]
gap_closure: false
autonomous: true
files_modified: [backend/src/security/registration.js, backend/test/registration.test.js, backend/src/db/ndr.js, backend/src/jobs/sync.js, backend/test/sync.test.js, backend/test/support/pages.js]
must_haves:
  truths: [Verified local binding only, Restarted imports converge without duplicates]
  artifacts: [backend/src/security/registration.js, backend/src/jobs/sync.js]
---
# Plan 2.7: Verified bootstrap and polling
## Objective
REQ-TMS-02/07, REQ-AUTH-03/04, REQ-EVAL-02. Secure registration and recover interrupted imports.
## Context
.gsd/DECISIONS.md D004–6 and Phase 2; docs/tms-contract-notes.md; plans 4–6. Use real isolated DB and adapter with synthetic transport and clock.
## Tasks
<task type="auto">
<name>Bind verified principals — high / strong reasoning</name>
<files>backend/src/security/registration.js, backend/test/registration.test.js</files>
<action>Bind plan 4 private callbacks to plan 6 authenticated reads. For evaluator require valid shipment matching requested AWB before any local registration; demo only via pre-provisioned DEMO_TMS_API_KEY and verified list; idempotently reuse. Rotation requires trusted owner authorization and verified new credential, never automatic reassignment. Preserve budget token before/after binding. No remote provisioning, research keys or evaluator HTTP.</action>
<verify>npm test -w backend -- registration.test.js</verify>
<done>401, missing/mismatched shipment, malformed response and role collision create no records; concurrent success converges, rotation retains history, request spy sees only allowed reads.</done>
</task>
<task type="auto">
<name>Checkpointed page jobs — high / strong reasoning</name>
<files>backend/src/db/ndr.js, backend/src/jobs/sync.js, backend/test/sync.test.js, backend/test/support/pages.js</files>
<action>Generate 40 synthetic pages of 50. Run bounded bulk page jobs using open/page/per_page=50, follow validated next_page until null. Transactionally fence by job lease and run/page version, upsert minimum scoped fields unique (tenantId, ndr_id), commit checkpoint and enqueue continuation. Reject looping/skipped/wrong pages; no guessed cursors or endless full scans. Protect newer local state. Allow explicit repeat run.</action>
<verify>npm test -w backend -- sync.test.js -t pagination</verify>
<done>Two tenants each reach 2,000 unique events; crash before/after page commit, fresh clients, duplicate runners and repeat import add zero duplicates; assert exact requests and saved resume page. Set realistic integration timeout.</done>
</task>
<task type="auto">
<name>Targeted refresh — medium / economical coding</name>
<files>backend/src/jobs/sync.js, backend/test/sync.test.js</files>
<action>Expose scoped refresh via only ?awb= lookup and matching shipment read. Reuse upserts without moving bulk checkpoint. Test empty, mismatch, foreign context and changed status.</action>
<verify>npm test -w backend -- sync.test.js -t refresh</verify>
<done>Only requested tenant event updates; wrong results fail closed; no full scan, extra parameters or tenant creation.</done>
</task>
## Must-Haves
- [ ] AC1/7/8: exact traversal, dedupe and verified local onboarding.
## Success Criteria
- [ ] Three checks green; record page totals, resume and call counts only.
