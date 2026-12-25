---
phase: 4
plan: 19
wave: 1
depends_on: []
gap_closure: true
---
# Plan 4.19: Close identity and projection boundaries
## Objective
Close R1–2 and security prerequisites of R12 before enabling browser data.
## Context
VERIFICATION.md A/B; original plans 1, 5, 7, 9, 15 including their file scopes and checks. Synthetic offline fixtures and disposable withMongo only throughout gap execution. No live access.
## Tasks
<task type="auto">
<name>Gate every operator handler and persist identity</name>
<files>backend/src/app.js, backend/src/config/browser.js, backend/src/security/browser.js, backend/src/routes/session.js, backend/src/routes/ops.js, backend/src/routes/lab.js, backend/test/browserAuth.test.js</files>
<action>Remove public lab path and fallback. Fail closed when disabled. Restore plan 1 validation, separate Mongo stores, absolute expiry, atomic account/IP throttles, trusted role scope, origin and CSRF rejection with safe 403. Exercise actual app on two instances.</action>
<verify>npm test -w backend -- browserAuth.test.js config.test.js</verify>
<done>Anonymous report denied; both profiles scoped; sixth failure throttled across instances, stale cookies rejected, proxy and 8h tests pass.</done>
</task>
<task type="auto">
<name>Constrain browser input and outputs</name>
<files>backend/src/browser/input.js, backend/src/browser/projections.js, backend/src/routes/chat.js, backend/test/projections.test.js, backend/test/browserRuntime.test.js</files>
<action>Reject caller evidence and unsafe input before provider calls. Enforce plan 5 allowlists, opaque aliases and scoped ownership; keep official contract isolated.</action>
<verify>npm test -w backend -- projections.test.js browserRuntime.test.js eval-contract.test.js</verify>
<done>Foreign aliases rejected, no canary leakage, no evaluator cookies.</done>
</task>
## Must-Haves
- [ ] No unguarded operator data or shared identity store.
## Success Criteria
- [ ] Original security checks recorded against integrated app.
