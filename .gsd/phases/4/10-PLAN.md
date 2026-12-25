---
phase: 4
plan: 10
wave: 4
depends_on: [7, 8]
gap_closure: false
autonomous: true
files_modified: [backend/src/routes/browser.js, backend/src/routes/chat.js, backend/src/routes/ops.js, backend/src/browser/services.js, backend/src/browser/limits.js, backend/test/chatApi.test.js, backend/test/opsApi.test.js]
must_haves:
  truths: [Anonymous ownership, Real shared turns, Scoped operator routes]
  artifacts: [backend/src/routes/chat.js, backend/src/routes/ops.js]
---
# Plan 4.10: Connect customer and console APIs
## Objective
REQ-CHAT-01/02/03/05/06, REQ-OPS-02–05, REQ-ANA-01: complete end-to-end routes on the shared runtime.
## Context
1-PLAN.md rules, .gsd/DECISIONS.md D-008/009, backend/src/runtime.js, backend/src/browser/projections.js, backend/src/demo/allocation.js.
## Tasks
<task type="auto">
<name>Own and limit demo starts</name>
<files>backend/src/routes/browser.js, backend/src/routes/chat.js, backend/src/browser/services.js, backend/src/browser/limits.js, backend/test/chatApi.test.js</files>
<action>Implement current, start and confirmed start-over under customer session. Accept only reason and safe request ID, never caller tenant/shipment. Resolve active generation server-side; fresh targeted eligibility check before sandbox orchestrator.init, quarantine mismatch or partial init. Apply persistent IP/session quotas separately for allocation, messages and reads, cap concurrency, reserve active capacity. Test all reasons, duplicate start, forged ownership, exhaustion, 429 recovery, concurrent restart and old-cookie access.</action>
<verify>npm test -w backend -- chatApi.test.js demoPool.test.js</verify>
<done>Only owned projection returned; denial does not break existing chat; restart gets distinct shipment.</done>
</task>
<task type="auto">
<name>Process customer turns through dispatch</name>
<files>backend/src/routes/chat.js, backend/src/browser/services.js, backend/test/chatApi.test.js</files>
<action>Serialize owner/generation-checked turn versus replacement and expiry. Validate synthetic text, dedupe request IDs, call shared orchestrator.turn, PIN validation, confirmation, real dispatch and read-back. Persist lifecycle including uncertain outcomes; return local revision with honest status. Test arbitrary native text varying outcome for same reason, STOP, unsafe details, outage, duplicate confirmation and lost-response reconciliation with production adapter over injected transport.</action>
<verify>npm test -w backend -- chatApi.test.js eval-contract.test.js recovery.test.js</verify>
<done>One synthetic confirmed effect on demo key only; uncertain action never shown successful; no provider sees sensitive data.</done>
</task>
<task type="auto">
<name>Serve protected console capabilities</name>
<files>backend/src/routes/browser.js, backend/src/routes/ops.js, backend/src/browser/services.js, backend/test/opsApi.test.js</files>
<action>Mount queue, detail, health and metrics reads plus CSRF-protected takeover and reply using scoped aliases, owner proof, shared handoff and projections. Validate bounded filters and windows. Test each route as unauthenticated, demo, allowed private and unauthorized private; compare foreign and absent responses. Exercise same conversation from customer and operator agents with revision changes.</action>
<verify>npm test -w backend -- opsApi.test.js metrics.test.js handoff.test.js</verify>
<done>Only authorized tenant returned, reads cause zero upstream calls, operator reply visible to customer once.</done>
</task>
## Must-Haves
- [ ] Browser clients cannot use official IDs to bypass ownership or vice versa.
## Success Criteria
- [ ] Full route matrix and transport assertions pass.
