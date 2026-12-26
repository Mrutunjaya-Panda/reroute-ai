---
phase: 5
plan: 7
wave: 3
depends_on: [1, 2, 4]
gap_closure: false
autonomous: true
---
# Plan 5.7: Evaluation Lab UI and judge-facing UX polish
## Objective
Present the real aggregate evaluation sections honestly in the Ops Evaluation tab (official deterministic, public deterministic, optional public hybrid, provenance, exact denominators, slices, failure categories, privacy, latency and G1 cost labels), add concise judge quick-start and chat guidance within the existing React/Tailwind architecture, and update targeted E2E specs to the real report values while preserving accessibility, mobility and existing selectors.
## Context
- `.gsd/SPEC.md` §9.10, §10.2; `.gsd/phases/4/UI-SPEC.md`
- `.gsd/phases/5/RESEARCH.md` §4, §5 (G1), §3.2(d)
- `.gsd/REQUIREMENTS.md` `REQ-EVAL-06`, `REQ-GTH-01`, `REQ-ENG-07`
- Plan 5.1 report schema and public summary (`backend/eval/public-summary.json`, `backend/src/browser/report.js`), plan 5.2 brand `allowedLanguages`, plan 5.4 expanded fixtures and measured aggregate
- `frontend/src/pages/Ops.jsx`, `frontend/src/pages/Landing.jsx`, `frontend/src/pages/Chat.jsx`, `frontend/src/index.css`
- `e2e/report.spec.js`, `e2e/accessibility.spec.js`, `e2e/landing.spec.js`, `e2e/chat.spec.js`, `e2e/bonus.spec.js`, `e2e/fixture.js`
## Tasks
<task type="auto">
  <name>Render full Evaluation Lab sections and cost/provenance details in Ops</name>
  <files>frontend/src/pages/Ops.jsx</files>
  <action>Replace the minimal `Report` component in `frontend/src/pages/Ops.jsx` with an honest Evaluation Lab rendering data returned by `ops/evaluation` (`report` JSON from plan 5.1): read root metadata (`date`, `generatedAt`, `referenceClock`, `cohort`, `provenance`, `limitations`) and sections `officialDeterministic`, `publicDeterministic`, `publicHybrid`; keep the `Evaluation` tab label and the phrase `outcomes matched` with exact `numerator / denominator` counts (show `N/A · {reason}` when a denominator is 0/null rather than `0` accuracy). For each non-null section show: outcome/action/field accuracy; `safetyViolations`; `privacyGate` attempt/bypass numerators, denominators and rates; `fallbacks`; `invalidModelResponses`; `latencyMs` p50/p95/count or N/A when null; exact `slices.languages/reasons/intents/actions` values; `failureCategories` totals and by-language/by-reason breakdowns; and cost labels explicitly distinguishing `VERIFIED_RECOVERY_PROXY` (cost per verified recovery; N/A when denominator/value null) from `ACTUAL_DELIVERY_RESCUE` (unobserved actual rescue/per-actual-rescue N/A), `actualChargeInr` actual free-tier `₹0` and `estimatedPaidEquivalentInr`/paid-equivalent `N/A` with reason unless dated assumptions exist, plus pricing assumptions when present. For null sections show honest N/A reasons (official deterministic: no approved aggregate / pending owner aggregate; public hybrid: no model run / optional public-only comparison; public deterministic is normally present). Keep public deterministic language/intent/action/reason labels readable and preserve empty/loading/error states. Do NOT render raw utterances, conversation IDs, AWB/NDR, gold values, secrets or unescaped HTML; do NOT invent or hardcode numbers; keep 360px layout fitting (cards wrap, no horizontal overflow). Steps: 1) build small presentational helpers inside Ops.jsx; 2) render metadata, sections, slices, failures, cost and null reasons; 3) build bundle.</action>
  <verify>npm run build</verify>
  <done>Evaluation tab renders all available aggregate sections with exact denominators, provenance/limitations/cohort, slices, failure categories, privacy, latency and honest cost/proxy labels; null sections show explicit N/A reasons; no raw text/IDs; production build succeeds.</done>
</task>
<task type="auto">
  <name>Add judge quick-start, chat guidance and responsive/reduced-motion polish</name>
  <files>frontend/src/pages/Landing.jsx, frontend/src/pages/Chat.jsx, frontend/src/index.css</files>
  <action>On `Landing.jsx` add a concise judge quick-start (3 steps: try the customer chat sample; open `/ops` and sign in with demo credentials provided out of band; take over/reply in a second tab or inspect the Evaluation tab) plus a clear synthetic/limits note (synthetic data only, no real PII, deterministic-first engine with optional sanitized model assistance, small synthetic evaluation not pilot performance, owner live checks documented separately). Preserve the heading `Resolve a missed delivery`, link labels `Try Customer Chat` and `Open Operations Console`, and keyboard Tab-Tab focus on `Try Customer Chat` (no new focusable element before the action links; Brand remains non-focusable first). On `Chat.jsx` add compact guidance/legend explaining that `Sample PIN A` is serviceable and `Sample PIN B` is unserviceable (synthetic examples), and clarify confirmation/verified/pending/uncertain meanings alongside the existing banners; preserve exact labels/selectors used by E2E (`Your message`, `Conversation language`, role log `Conversation`, exact chip names `Sample PIN A`, `Sample PIN B`, `STOP`, `Yes`, status `Sample PIN · SERVICEABLE`/`UNSERVICEABLE`, `Carrier read-back verified`), keep language select options filtered by `row.allowedLanguages` from plan 5.2 with fallback to all languages for compatibility and native labels, and do not change confirmations, policies, API calls or business logic. In `index.css` add responsive rules for the new quick-start/legend/evaluation cards that fit 360px and 1440px, preserve >=44px touch targets for buttons/chips/choices, and add `@media (prefers-reduced-motion: reduce)` rules that disable transitions/animations while keeping content visible; use only existing assets/fonts. AVOID hardcoded credentials, real PII, external assets, new dependencies, redesigning the stack or altering existing selectors. Steps: 1) update Landing quick-start; 2) update Chat guidance/language options; 3) add CSS media/breakpoint rules and build.</action>
  <verify>npm run build</verify>
  <done>Landing has 3-step judge quick-start + synthetic/limits note with preserved heading/links and Tab-Tab focus; Chat guides sample PINs/statuses with preserved selectors and allowed-language filtering; CSS fits 360px/1440px, keeps 44px targets and honors reduced motion; production build succeeds.</done>
</task>
<task type="auto">
  <name>Update targeted Playwright specs for the real evaluation and UX</name>
  <files>e2e/report.spec.js, e2e/accessibility.spec.js, e2e/landing.spec.js</files>
  <action>Update `e2e/report.spec.js`: keep the unauthenticated `GET /api/ops/evaluation` 401 check, 360px viewport, `login(page)` and clicking `Evaluation`; replace the hardcoded `2 / 2 outcomes matched` with a regex such as `/\d+ \/ \d+ outcomes matched/`, assert visible provenance/cohort or limitation labels (e.g. `OFFLINE_ENGINE_REPLAY`/`Public synthetic`), an N/A reason for missing official/hybrid sections or their measured presence if merged, and `fits(page)`. Update `e2e/accessibility.spec.js`: keep reduced motion, 44px choice target, 200% zoom fit, and the tab loop asserting `/invalid timestamps/` for Metrics and `/outcomes matched/` for Evaluation at 360/1440; keep screenshots. Update `e2e/landing.spec.js`: keep heading `Resolve a missed delivery`, 360/1440 fit, Tab-Tab focus on `Try Customer Chat` then Enter showing `What happened?`, `/ops` login visible and JSON 404 for unknown API route; add assertions for the 3-step quick-start/judge guidance and synthetic/limits note, and verify no new focusable element breaks the two-Tab focus order. Do NOT weaken accessibility assertions or remove the evaluation 401/outcomes assertions; do NOT hardcode exact fixture counts that will change with later owner aggregation. AVOID relying on screenshots not committed; Playwright output goes to ignored test-results. Steps: 1) update report spec; 2) adjust accessibility/landing specs; 3) run the targeted E2E suite.</action>
  <verify>npm run test:e2e -- report.spec.js accessibility.spec.js landing.spec.js chat.spec.js</verify>
  <done>Targeted Playwright specs pass against the updated UI with exact denominator regex/real aggregate labels, preserved accessibility/keyboard/deep-link checks, and quick-start/synthetic assertions; no hardcoded fixture totals or weakened checks.</done>
</task>
## Must-Haves
- [ ] Ops Evaluation tab renders official/public deterministic and optional public-hybrid aggregates with exact denominators, provenance/cohort/limitations, slices, failure categories, privacy, latency, and honest actual ₹0 vs paid-equivalent/proxy-vs-actual-rescue cost labels; null sections show N/A reasons and no raw content.
- [ ] Landing and Chat add judge quick-start/guidance and responsive/reduced-motion polish while preserving existing headings, deep links, Tab-Tab focus order, selectors/status labels, brand allowed languages and business behavior.
- [ ] Targeted E2E specs reflect real measured report values and pass with accessibility, mobile, keyboard and no-hardcoded-count assumptions preserved.
## Success Criteria
- [ ] All tasks verified passing; production build and targeted Playwright specs green.
- [ ] No raw text/IDs/secrets rendered; no new dependency or framework change.
