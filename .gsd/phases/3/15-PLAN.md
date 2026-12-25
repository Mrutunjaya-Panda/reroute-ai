---
phase: 3
plan: 15
wave: 10
depends_on: [14]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/config/brands.json, backend/src/conversation/brands.js, backend/src/conversation/templates.js, backend/src/conversation/orchestrator.js, backend/src/runtime.js, backend/test/brands.test.js]
must_haves:
  truths:
    - A validated static brand registry defines two synthetic brands that differ in tone, allowed languages, allowed business actions and default fallback; invalid/unknown fields, duplicate IDs or unsafe values fail closed.
    - Brand selection comes only from trusted shipment context with a validated default fallback for unknown brands; customers/model output cannot select a brand.
    - Brand settings filter offered and dispatchable business actions and tone/language rendering, while STOP/opt-out, prohibited-promise/off-topic/abuse safety, truthful statuses and human escalation can never be disabled or overridden.
  artifacts: [backend/config/brands.json, backend/src/conversation/brands.js, backend/src/conversation/templates.js, backend/src/conversation/orchestrator.js, backend/src/runtime.js, backend/test/brands.test.js]
  key_links:
    - Runtime loads/injects the immutable brand registry once and passes it into the conversation engine; orchestrator resolves brand per trusted context.
    - Templates use brand tone/allowed language/default fallback only as presentation and policy filters; safety post-validation remains the final gate after brand rendering.
---
# Plan 3.15: G2 validated brand policy configuration
## Objective
REQ-GTH-02, REQ-CONV-02, REQ-CONV-04, REQ-SAFE-03, REQ-POLICY-03, REQ-POLICY-04, REQ-SAFE-04. Deliver lightweight validated per-brand configuration after P0 and B2/B3, proving tone/language/action variation while mandatory safety and STOP remain non-overridable.
## Context
.gsd/SPEC.md §7.2 G2, §9.4, §10.2; .gsd/REQUIREMENTS.md REQ-GTH-02; .gsd/DECISIONS.md D-011 and Phase 3 decisions; plans 3, 5, 7, 9, 10, 11, 14; backend/src/conversation/{templates,orchestrator}.js; backend/src/runtime.js. Brand IDs/values must be synthetic; real pilot brand names are not copied or exposed. No admin UI.
## Tasks
<task type="auto">
<name>Create validated synthetic brand config and fail-closed registry</name>
<files>backend/config/brands.json, backend/src/conversation/brands.js, backend/test/brands.test.js</files>
<action>Create backend/config/brands.json with strict version 1, defaultBrandId and exactly two synthetic brands (for example SYNTH-BRAND-WARM with tone warm, all four languages, all four business actions reattempt/address/payment-mode/rto and defaultFallback clarify; SYNTH-BRAND-DIRECT with tone direct, a different allowed-language subset such as en/hinglish, a narrower business-action subset such as reattempt/address, and defaultFallback escalate). Do not include real brand names or admin controls. Implement backend/src/conversation/brands.js using Zod strict schemas: validate version, unique synthetic ID pattern, nonempty allowedLanguages subset of en/hinglish/hi/ta with defaultLanguage included, nonempty allowedActions subset of reattempt/address/payment-mode/rto (opt-out is deliberately not configurable), tone enum warm/direct, defaultFallback enum clarify/escalate, defaultBrandId exists, no unknown fields. Export a frozen registry factory that reads/validates the JSON once, throws sanitized errors without echoing contents, resolves known brand IDs, falls back to the validated default brand for unknown/missing IDs, and exposes immutable effective policies with an assertion that mandatory safety/opt-out is always enabled. Tests cover valid two-brand resolution, differing tone/languages/actions/fallback, unknown/missing fallback, duplicate IDs, bad language/action/tone/fallback, empty subset, default not allowed, unknown fields and malformed JSON source with sanitized failure and no silent safety weakening.
Steps: 1. Author synthetic two-brand JSON. 2. Implement strict validator/registry. 3. Add positive/negative validation and fallback tests.
AVOID: including real pilot brand names, accepting arbitrary action strings, or allowing opt-out/safety to be omitted because safety and STOP are mandatory across every brand.
USE: strict Zod validation and immutable defaults because G2 configuration must change presentation/action eligibility without weakening core safety.</action>
<verify>npm test -w backend -- brands.test.js</verify>
<done>Brand validation tests pass: two synthetic brands differ across tone/languages/business actions/fallback, unknown brands use default, every malformed/unsafe config fails closed silently sanitized.</done>
</task>
<task type="auto">
<name>Integrate brand tone, language/action policy and non-overridable safety into templates, orchestrator and runtime</name>
<files>backend/src/conversation/templates.js, backend/src/conversation/orchestrator.js, backend/src/runtime.js, backend/test/brands.test.js</files>
<action>Keep the validated default brand (warm tone, all four languages, all four business actions, clarify fallback) byte-for-byte compatible with the pre-3.15 default template outputs so the plan 13 replay report remains valid; add tone variants (warm vs direct, especially greeting/closure/confirmation while keeping the same factual meaning) for non-default brands, restrict language output/offers to the brand allowedLanguages with defaultLanguage fallback when the preferred/requested language is disallowed, and use defaultFallback clarify/escalate only for safe fallback wording. Ensure native Hindi/Tamil templates remain unchanged/available for brands allowing them, and prohibited safety/STOP/truthful pending/uncertain templates are fixed invariant copy unaffected by tone. Extend orchestrator to resolve the effective brand solely from trusted TMS context (plus validated registry default), never from customer or model text; filter offered actions and state transitions so disallowed business actions cannot be captured, confirmed or dispatched, instead offering permitted alternatives/safe fallback, while always allowing STOP/opt-out and safety exits. Apply safety.js post-validation after every brand/tone-rendered response and keep the safety guard last. Extend runtime createRuntime options to accept an optional validated brand registry, default to loading brands.js once at composition, reject invalid config with a sanitized startup error, and pass the registry to the context/orchestrator layer without exposing it in HTTP or facade keys. Extend brands.test.js with end-to-end synthetic TMS context tests: same reason produces different greeting/tone for the two brands; Brand A supports hi/ta while Brand B falls back to its allowed default for hi/ta and offers only allowed languages; Brand B disallows payment-mode/rto so those actions are never offered/confirmed/dispatched while reattempt/address still work; STOP/opt-out and abuse/off-topic safety still block/recover under every brand; unsafe injected model text is still replaced by safety post-check (zero prohibited promises); customer text claiming a brand does not change brand selection; existing runtime-conversation/workflow tests stay green. Assert no real brand names or secrets in config/tests/logs.
Steps: 1. Make templates brand-aware with invariant safety/STOP copy. 2. Enforce brand action/language policy in orchestrator. 3. Load/inject registry in runtime and add end-to-end brand comparison/safety tests.
AVOID: letting brand config disable STOP/safety, letting customer/model text choose brand/tone, deleting native-script support from the default brand, or expanding runtime/facade public keys because boundary/contract tests assert exact surfaces.
USE: resolved immutable brand policies and final safety post-validation because brand variation must stay presentation/allowed-business-action scoped.</action>
<verify>npm test -w backend -- brands.test.js runtime-conversation.test.js orchestrator-workflows.test.js boundaries.test.js</verify>
<done>Brand integration tests pass: two brands visibly differ in tone/languages/allowed actions/fallback, unknown brands default safely, disallowed actions never dispatch, safety/STOP remain enforced and runtime surfaces/tests stay unchanged.</done>
</task>
## Must-Haves
- [ ] AC14: two synthetic brands differ in tone, languages and allowed business actions; invalid config fails closed.
- [ ] AC14/AC7/AC10: safety, prohibited promises, STOP/opt-out, truthful statuses and human escalation remain enforced regardless of brand/tone/model.
- [ ] No real pilot brand names, PII, admin UI or runtime facade key changes.
## Success Criteria
- [ ] brands, runtime-conversation, orchestrator-workflows and boundaries suites pass with real runner output; docs/evidence later cite this G2 proof in plan 16.
