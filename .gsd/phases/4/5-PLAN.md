---
phase: 4
plan: 5
wave: 2
depends_on: [2, 3]
gap_closure: false
autonomous: true
files_modified: [backend/src/browser/projections.js, backend/src/browser/input.js, backend/src/db/operations.js, backend/src/jobs/runner.js, backend/test/projections.test.js, backend/test/operations.test.js]
must_haves:
  truths: [Separate masked views, Evidence-only badges, Deadline ordering]
  artifacts: [backend/src/db/operations.js]
---
# Plan 4.5: Read models and public privacy
## Objective
REQ-OPS-02/03/05, REQ-CHAT-05, REQ-SAFE-05: expose useful local data, not source documents.
## Context
1-PLAN.md rules, UI-SPEC.md, .gsd/SPEC.md §§9.8–9.11, backend/src/db/timeline.js, backend/src/actions/evidence.js, backend/src/ai/privacy.js, backend/src/config/brand.js.
## Tasks
<task type="auto">
<name>Enforce synthetic input and role projections</name>
<files>backend/src/browser/input.js, backend/src/browser/projections.js, backend/test/projections.test.js</files>
<action>Allow multilingual free text but block suspected real identifiers, contacts and unsafe address text before storage, provider or logs; offer approved synthetic examples/aliases mapped locally for PIN/address checks. Fail closed on ambiguity. Apply to operator sends too. Map separate customer/operator DTOs with opaque aliases, masked message history, sender/time, language, handoff, permitted brand actions, localized confirmation and PIN state; operator adds sanitized intent, shipment and decision details only. Test nested canaries, native scripts and STOP.</action>
<verify>npm test -w backend -- projections.test.js ai-privacy.test.js</verify>
<done>No credential, carrier ID, raw sensitive value or internal payload survives either projection; safe arbitrary text works.</done>
</task>
<task type="auto">
<name>Build scoped queue and evidence detail</name>
<files>backend/src/db/operations.js, backend/src/browser/projections.js, backend/test/operations.test.js</files>
<action>Use scoped indexed Mongo reads for bounded queue and detail by opaque alias. Sort attempted_at +30min ascending with stable ties; derive overdue until first contact, filters for language/status/reason. Join local history and action timeline with revision reflecting async updates. Map confirmation, dispatch, retries, pending, uncertain, failure, requires-human, verified only with matching external read-back. Payment link never paid. Seed two tenants and conflicting evidence.</action>
<verify>npm test -w backend -- operations.test.js timeline.test.js evidence.test.js</verify>
<done>Known ordering and filters match; foreign alias missing; unsubstantiated verified flags never yield badges.</done>
</task>
<task type="auto">
<name>Record worker health</name>
<files>backend/src/jobs/runner.js, backend/src/db/operations.js, backend/test/operations.test.js</files>
<action>Persist tenant-scoped last scheduler run/success/failure including interrupted ticks via injected recorder; expose safe codes, last successful sync, pending/failed/overdue jobs and retry counts. Test failed, empty, recovered and restarted runs; distinguish unknown from healthy.</action>
<verify>npm test -w backend -- operations.test.js runner.test.js</verify>
<done>Persisted health matches seeded clock and failures without raw exception detail.</done>
</task>
## Must-Haves
- [ ] Reads require scope and never trigger upstream requests.
## Success Criteria
- [ ] All privacy, queue and evidence assertions pass.
