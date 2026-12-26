---
phase: 5
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
---
# Plan 5.1: Evaluation scoring, cost and report schema foundation
## Objective
Extend the evaluation core so deterministic official/public sections and the optional public-hybrid section carry exact denominators, per-language/reason/intent/action slices, safety/privacy/fallback/invalid-response/latency/failure metrics and honest G1 cost metadata, while keeping the precomputed report strict, privacy-safe and compatible with the current two-fixture public summary.
## Context
- `.gsd/SPEC.md` (privacy, evaluation and cost policy)
- `.gsd/phases/5/RESEARCH.md` §1.4, §3.1–§3.2, §5 (G1)
- `.gsd/REQUIREMENTS.md` `REQ-EVAL-06`, `REQ-GTH-01`
- `backend/eval/scorer.js`, `backend/eval/report.js`, `backend/src/browser/report.js`, `backend/eval/public-summary.json`
- `backend/test/report.test.js`, `backend/test/replay.test.js`, `backend/test/opsApi.test.js`
## Tasks
<task type="auto">
  <name>Extend scorer and add G1 cost helper</name>
  <files>backend/eval/scorer.js, backend/eval/cost.js, backend/test/scorer.test.js</files>
  <action>Add `backend/eval/cost.js` with `computeCostSummary({ usageRows = [], pricing = null, verifiedRecoveries = 0, actualDeliveryRescues = 0 } = {})`: free-tier actual charge is always `0`; only compute `paidEquivalentInr` (2 decimals, USD token rates × FX) when complete valid dated pricing (`model`, `date`, `input`, `output`, `fx` all present) and all usage rows have input/output token coverage, otherwise return `null` with a reason (never zero); expose `pricingAssumptions` or null, `verifiedRecoveries`, `costPerVerifiedRecoveryInr` or null, `rescueLabel: 'VERIFIED_RECOVERY_PROXY'`, `actualDeliveryRescue: { count: actualDeliveryRescues, costPerActualRescueInr: null, label: 'ACTUAL_DELIVERY_RESCUE' }`, coverage counts. Extend `computeScores({ runtimeSummaries = [], gold = new Map(), pricing = null, usageRows = [], actualDeliveryRescues = 0 } = {})` while preserving existing fields: score outcome accuracy only where gold has an `outcome` (denominator = scored conversations, plus `totalConversations`, `unscoredConversations`); add optional `actionAccuracy` and `fieldAccuracy` (zero-denominator becomes `{numerator:0,denominator:0,rate:null}`, never 0 accuracy); add outcome-accuracy slices `languages`, `reasons`, `intents`, `actions` keyed by observed values; add `fallbacks {count, rate}` and `invalidModelResponses {count, rate}` (rate denominator totalTurns, null if zero turns), `latencyMs {count, p50, p95}` (nearest-rank, null when no samples), `safetyViolations`, `privacyGate` (existing shape), `failureCategories {total, byLanguage, byReason}` with categories `outcome_mismatch|safety_violation|privacy_bypass|fallback|invalid_model_response|unresolved`, and `cost` from `computeCostSummary` plus legacy `actualChargeInr:0`, `estimatedPaidEquivalentInr: cost.paidEquivalentInr`. Freeze all returned objects. AVOID hardcoded pricing defaults or counting missing gold fields as correct because that would fabricate measured accuracy/cost.
  Steps:
  1. Implement validation-free numeric helpers and cost helper; reject malformed pricing by treating it as unavailable, not throwing on summary rows.
  2. Implement slices/failure categories and deterministic p50/p95 calculation; keep the existing two-fixture output fields valid.
  3. Add `scorer.test.js` covering exact fractions/rounding, zero denominators returning null/N/A, zero turns, mismatched outcome/safety/privacy/fallback/invalid categories by language/reason, missing gold fields, dated pricing math vs unavailable cost, proxy-vs-actual labels, and immutable outputs.</action>
  <verify>npm test --workspace backend -- scorer.test.js replay.test.js</verify>
  <done>Scorer tests pass; all old scalar fields remain stable; zero-denominator metrics are null/N/A; cost is exact when priced and null/with reason when unpriced; slices/failures reconcile with totals.</done>
</task>
<task type="auto">
  <name>Extend report builder and strict browser schema; regenerate two-fixture public summary</name>
  <files>backend/eval/report.js, backend/src/browser/report.js, backend/eval/public-summary.json, backend/test/report.test.js, backend/test/replay.test.js</files>
  <action>Update `buildReport({officialDeterministic=null, publicDeterministic=null, publicHybrid=null, metadata={}})`: emit metadata (`date` default fixed or ISO, `generatedAt`, `referenceClock`, `cohort`, `provenance`, `limitations`) and a JSON summary where each non-null section includes all scorer metrics (`outcomeAccuracy`, `actionAccuracy`, `fieldAccuracy`, `safetyViolations`, `privacyGate`, `fallbacks`, `invalidModelResponses`, `latencyMs`, `cost`, `actualChargeInr`, `estimatedPaidEquivalentInr`, `slices {languages,reasons,intents,actions}`, `failureCategories`), plus root compatibility aliases `languages`/`intents`/`reasons`/`actions` equal to the public deterministic slices. Markdown heading becomes `# ReRoute AI Evaluation Report` and must show provenance, limitations, exact numerators/denominators, N/A reasons, privacy gate zero claims only when measured, cost definitions/caveats and failure categories without raw utterances/IDs. Update strict zod schema in `backend/src/browser/report.js`: strict objects throughout; score shape allows zero-denominator `{0,0,null}` only when denominator is 0 and requires ratio rounding otherwise; allow `cohort` enum `['PUBLIC_SYNTHETIC_V1','PUBLIC_AND_OWNER_AGGREGATE_V1']`, `provenance` enum `['OFFLINE_ENGINE_REPLAY','OFFLINE_AND_OWNER_AGGREGATE']`, and `limitations` array of allowlisted tokens `NO_MODEL|LOCAL_TMS|OWNER_SANITIZED_AGGREGATE|OFFICIAL_DETERMINISTIC_ONLY|PUBLIC_HYBRID_OPTIONAL`; `officialDeterministic`/`publicHybrid` nullable sections; keep `publicDeterministic` required; require deterministic sections' privacy numerators to be 0 and public hybrid privacy rates internally consistent (no denominator/numerator violations); require slice denominators reconcile to outcome accuracy and root aliases equal public deterministic slices. Update `public-summary.json` to the new strict shape using the real two-fixture measured values from `computeScores`/`buildReport` (update `report.test.js` summaries to include language/reason and assert measured equality plus strict rejection of extra keys/unsafe fields); update `replay.test.js` for the new markdown heading/fields. AVOID loosening the strict schema with passthrough objects or letting raw fixture text/IDs appear because the endpoint is authenticated but sanitized-aggregate only.
  Steps:
  1. Implement `buildReport` JSON/markdown changes.
  2. Replace/update `backend/src/browser/report.js` schema and refinements.
  3. Regenerate `backend/eval/public-summary.json` from the real two-fixture measurement and update tests.
  4. Re-run focused scorer/report/replay/ops tests.</action>
  <verify>npm test --workspace backend -- scorer.test.js report.test.js replay.test.js opsApi.test.js</verify>
  <done>Strict schema rejects unknown/mutated keys; official/public deterministic sections enforce zero privacy attempts; `/api/ops/evaluation` still parses the stored summary; report markdown/JSON match measured values for the two fixtures with no fixture text or IDs.</done>
</task>
## Must-Haves
- [ ] Scoring/reporting uses exact numerators/denominators, returns honest N/A/null for zero-denominator or missing data, and never invents gold fields.
- [ ] G1 cost metadata distinguishes actual free-tier ₹0, paid-equivalent estimate only under dated assumptions, verified-recovery proxy and unobserved actual rescue.
- [ ] The served evaluation aggregate remains strict, privacy-safe, aggregate-only and backward compatible with existing ops/evaluation consumers.
## Success Criteria
- [ ] All tasks verified passing; no regressions in focused eval/ops tests.
- [ ] No raw fixture text, identifiers, secrets or PII in report JSON/markdown.
