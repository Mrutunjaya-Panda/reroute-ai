---
phase: 4
plan: 21
wave: 3
depends_on: [20]
gap_closure: true
---
# Plan 4.21: Deliver live views and measurements
## Objective
Close R1, R4, R6 and R8–11 implementation gaps.
## Context
VERIFICATION.md, UI-SPEC.md and original plans 5–6, 8–12, 14–15 including file scopes and checks. Offline only.
## Tasks
<task type="auto">
<name>Replace placeholder operations with scoped services</name>
<files>backend/src/db/operations.js, backend/src/jobs/runner.js, backend/src/routes/ops.js, backend/src/browser/services.js, backend/test/operations.test.js, backend/test/opsApi.test.js</files>
<action>Implement deadline order, filters, inbox, trusted evidence timeline, worker health, persisted takeover and operator replies under active scope. Never represent unavailability as zeros.</action>
<verify>npm test -w backend -- operations.test.js opsApi.test.js handoff.test.js</verify>
<done>Correct seeded order, truthful badges, no upstream reads or foreign access; reply visible once.</done>
</task>
<task type="auto">
<name>Calculate metrics and validate report</name>
<files>backend/src/db/metrics.js, backend/src/browser/metrics.js, backend/src/ai/usage.js, backend/src/db/usage.js, backend/src/browser/report.js, backend/eval/public-summary.json, backend/test/metrics.test.js, backend/test/cost.test.js, backend/test/report.test.js</files>
<action>Implement plans 8, 14 and 15: deduplicated windows, durable scoped usage, configurable estimates, reasoned N/A and strict precomputed measured aggregate behind auth.</action>
<verify>npm test -w backend -- metrics.test.js cost.test.js report.test.js</verify>
<done>Fixture math exact to INR 0.01; missing data not zero; no raw report passthrough.</done>
</task>
<task type="auto">
<name>Connect responsive browser journeys</name>
<files>frontend/src/App.jsx, frontend/src/api.js, frontend/src/useLive.js, frontend/src/pages/Landing.jsx, frontend/src/pages/Chat.jsx, frontend/src/pages/Ops.jsx, package.json, playwright.config.js, e2e/server.js, e2e/landing.spec.js, e2e/session.spec.js, e2e/chat.spec.js, e2e/console.spec.js, e2e/report.spec.js, e2e/cost.spec.js</files>
<action>Implement plan 6 harness and UI-SPEC, gated state clearing, revision-aware polling, honest restart and synthetic warning, brand/native/PIN transcript, inbox, live dashboard and labeled secondary views. Prepare specs for consolidated run.</action>
<verify>npm run test:e2e -- --list</verify>
<done>All specs discoverable; actual Chromium pass and screenshot acceptance required in 22.</done>
</task>
## Must-Haves
- [ ] No stale state, invented outcomes or unguarded report.
## Success Criteria
- [ ] Scoped APIs measured; UI proof carried through plan 22.
