---
phase: 4
plan: 14
wave: 7
depends_on: [13]
gap_closure: false
autonomous: true
files_modified: [backend/src/runtime.js, backend/src/ai/usage.js, backend/src/db/usage.js, backend/src/config/browser.js, backend/src/browser/metrics.js, backend/test/cost.test.js, frontend/src/Metrics.jsx, e2e/cost.spec.js]
must_haves:
  truths: [Tenant-specific costs, No savings overclaim]
  artifacts: [backend/src/db/usage.js, frontend/src/Metrics.jsx]
---
# Plan 4.14: Paid-equivalent analytics · P1
## Objective
REQ-ANA-02: expose measured usage and assumptions, separate from actual charges and real outcomes.
## Context
1-PLAN.md rules, .gsd/SPEC.md §9.10, .gsd/RESEARCH.md §7.5, backend/src/ai/nlu.js, backend/src/db/metrics.js. No automatic deferral.
## Tasks
<task type="auto">
<name>Replace global attribution with scoped measurements</name>
<files>backend/src/runtime.js, backend/src/ai/usage.js, backend/src/db/usage.js, backend/test/cost.test.js</files>
<action>Bind recorder per trusted tenant, persist compact time-bucketed model route, token totals and missing-usage coverage; no prompts or text. Avoid counting retries of the same recording twice; distinguish genuine provider attempts. Preserve fallback, deadline and evaluator response shape even on recorder failure. Test mixed tenants, restart, missing tokens and recorder outage.</action>
<verify>npm test -w backend -- cost.test.js ai-nlu.test.js eval-contract.test.js</verify>
<done>Recorded totals match scoped attempts across restart, unknown usage is not treated as zero.</done>
</task>
<task type="auto">
<name>Deliver auditable estimates</name>
<files>backend/src/config/browser.js, backend/src/browser/metrics.js, frontend/src/Metrics.jsx, backend/test/cost.test.js, e2e/cost.spec.js</files>
<action>Join scoped usage to same metrics window. Validate configurable dated input/output prices, units, model, FX and optional freight assumptions. Show free-tier actual ₹0 under stated conditions vs paid-equivalent INR, per verified recovery denominator from 8, coverage, above-₹10 explanation, hypothetical freight range only if justified. Zero denominator, incomplete usage or absent rates → applicable N/A reason. Test hand-calculated example, precision, changed FX and empty window through protected API and UI.</action>
<verify>npm test -w backend -- cost.test.js metrics.test.js
npm run test:e2e -- cost.spec.js</verify>
<done>Totals and per-action values match fixture to ₹0.01; no estimated savings presented as realized.</done>
</task>
## Must-Haves
- [ ] Price source/date, assumptions and sample denominators visible.
## Success Criteria
- [ ] Cost math and browser assertions green.
