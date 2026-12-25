---
phase: 4
plan: 15
wave: 7
depends_on: [13]
gap_closure: false
autonomous: true
files_modified: [backend/eval/public-summary.json, backend/src/browser/report.js, backend/src/routes/ops.js, backend/test/report.test.js, frontend/src/Console.jsx, frontend/src/Report.jsx, e2e/report.spec.js]
must_haves:
  truths: [Authenticated aggregate-only evaluation without inference]
  artifacts: [backend/src/browser/report.js, frontend/src/Report.jsx]
---
# Plan 4.15: Protected evaluation view · P1
## Objective
REQ-OPS-06, REQ-SAFE-05: present recorded evaluation results without exposing examples or running replay on demand.
## Context
1-PLAN.md rules, UI-SPEC.md, .gsd/SPEC.md §9.10, backend/eval/report.js, backend/eval/scorer.js, backend/test/replay.test.js. No automatic deferral.
## Tasks
<task type="auto">
<name>Publish a strict server-side aggregate</name>
<files>backend/eval/public-summary.json, backend/src/browser/report.js, backend/src/routes/ops.js, backend/test/report.test.js</files>
<action>Use buildReport sections officialDeterministic, publicDeterministic and publicHybrid. Accept only already-approved sanitized aggregate artifacts; if absent generate measured public synthetic deterministic summary offline through shared engine and scorer, not gold-as-prediction. No pilot access or model calls. Store outside static bundle. Validate strict numeric schema, finite ranges, enum breakdown keys, provenance, date, cohort, coverage and safe limitation codes; reject unknown free text. Serve via profile/tenant-authorized read only; no private results in demo. Test denial, missing/corrupt artifact, nested leak canaries and zero inference.</action>
<verify>npm test -w backend -- report.test.js replay.test.js</verify>
<done>At least one real measured aggregate matches source; invalid data fails closed; no raw record returned.</done>
</task>
<task type="auto">
<name>Render secondary comparison</name>
<files>frontend/src/Console.jsx, frontend/src/Report.jsx, e2e/report.spec.js</files>
<action>Fetch only on authorized navigation. Show window, sample sizes, outcome/field accuracy, language/intent, safety, deterministic vs hybrid, invalid-model/fallback rates, latency, estimated cost, model/privacy coverage and sanitized failure categories. Separate incomparable cohorts; label unavailable metrics N/A with reason. Test both profiles, denied visitor, missing sections, narrow layout and network silence toward providers.</action>
<verify>npm run test:e2e -- report.spec.js</verify>
<done>Visible values match recorded payload, no fabricated comparisons or utterances in DOM/network.</done>
</task>
## Must-Haves
- [ ] Report unavailable before authentication and outside approved scope.
## Success Criteria
- [ ] Browser and API checks demonstrate read-only behavior.
