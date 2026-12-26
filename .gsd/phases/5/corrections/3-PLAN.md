---
phase: 5
plan: 3
wave: 3
depends_on: [2]
gap_closure: false
autonomous: true
files_modified: [backend/src/policies/address.js, backend/src/runtime.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/test/runDAddress.test.js, backend/src/policies/cod.js, backend/src/policies/refusal.js, backend/src/ai/local.js, backend/test/runDChoices.test.js]
must_haves:
  truths: [PIN evidence belongs to the current draft, Interest and denial are not authorization]
  artifacts: [backend/test/runDAddress.test.js, backend/test/runDChoices.test.js]
  key_links: [Local draft to scoped PIN adapter to confirmation, COD and refusal policy to verified effects]
---
# Plan 5.10 Run D correction 3: Address, prepaid and refusal

## Objective
Make text-only turns use the same validation, authorization and evidence as structured flows without letting expectations drive runtime decisions.

## Context
- `.gsd/SPEC.md` §§7.4–7.5, 9.4–9.5; `.gsd/STATE.md` Run D investigation; `.gsd/phases/5/10-PLAN.md`; `1-PLAN.md` binding execution rules; `2-PLAN.md` shared multilingual edits. Use `backend/eval/deterministicTms.js` as the test adapter. Synthetic offline checks and separate verified commits in order.

## Tasks
<task type="auto">
  <name>C5 — Capture private address edits and validate the supplied PIN</name>
  <files>backend/src/policies/address.js, backend/src/runtime.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/test/runDAddress.test.js</files>
  <action>Parse locally in address context, including split house/line1, landmark and PIN turns, single-field corrections, mixed scripts and affirmative-prefixed replacements. Preserve compatible components, never restore invalidated ones from shipment defaults; reuse city only if uncontradicted, otherwise ask. Keep sensitive turns out of inference, logs and reports. Validate six digits locally; use the tenant-scoped deadline-aware adapter only for customer-supplied valid candidates. Bind serviceability to the exact current PIN and draft, invalidate stale evidence on changes and recheck before write. Fake serviceability must be fixed independently of gold; never derive lookup, fixture, response or rejection from expected PIN, rejection flag, ID or row order. Distinguish malformed, unavailable, unknown and explicitly unserviceable; re-ask or fail safely, never count ignored text as rejection. Record structured rejection separately from later recovery. Privately summarize complete validated details, require fresh consent. Test all four modes, PIN-only edits, rejected then corrected PIN, malformed/timeout, city conflict, stale lookup, missing landmark, provider isolation and unchanged requests under gold permutation.</action>
  <verify>node --test backend/test/runDAddress.test.js backend/test/runDMetrics.test.js</verify>
  <done>Only the confirmed serviceable revision writes once; negative cases have no address POST. Lookup counts, rejection events, strict field results and leakage checks match synthetic expectations.</done>
</task>
<task type="auto">
  <name>C6 — Distinguish prepaid offers, refusal and return consent</name>
  <files>backend/src/policies/cod.js, backend/src/policies/refusal.js, backend/src/ai/local.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/test/runDChoices.test.js</files>
  <action>Represent an explicit eligible prepaid confirmation offer as a current proposal so one clear acceptance suffices; otherwise summarize first. Never convert generic interest, payment claims, ineligible COD, negation or ambiguous yes into consent. TMS sends the link; never assert payment. Distinguish rejecting a proposal from cancelling an order. Clarify ambiguous denial once, respect firm refusal, request explicit return confirmation under policy and safely exit unresolved ambiguity. Changes invalidate prior authority. Exercise four-mode direct acceptance, interest then confirmation, withdrawal, denial then correction, firm cancellation then consent, duplicate yes, disallowed actions and failed verification. Assert structured intent, summary sequence, exact effects and no false success.</action>
  <verify>node --test backend/test/runDChoices.test.js backend/test/runDConfirmation.test.js backend/test/runDAddress.test.js</verify>
  <done>One explicit acceptance of a valid offer produces one prepaid effect; only a confirmed firm return produces RTO. No extra affirmation loop or unsafe mutation.</done>
</task>

## Must-Haves
- [ ] No gold-directed lookup or model exposure. Rejected PIN and corrected write are independently observable.
- [ ] COD and refusal use C1 authorization and C2 evidence across four modes.

## Success Criteria
- [ ] Both focused gates and atomic commits confirmed; original evidence preserved.
