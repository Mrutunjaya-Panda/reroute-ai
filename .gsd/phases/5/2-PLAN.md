---
phase: 5
plan: 2
wave: 1
depends_on: []
gap_closure: false
autonomous: true
---
# Plan 5.2: Validated G2 brand policy and engine/UI wiring
## Objective
Deliver the lightweight G2 per-brand configuration with validation for brand identity, tone, allowed languages, allowed actions and default fallback, ensure mandatory safety/STOP policies can never be overridden, and wire it through the shared engine/projections/UI without changing default behavior or stack.
## Context
- `.gsd/SPEC.md` §7.2 G2, §9.4, §10.2
- `.gsd/REQUIREMENTS.md` `REQ-GTH-02` (P1, currently stale Pending)
- `.gsd/phases/5/RESEARCH.md` §1.5, §5
- `backend/src/config/brand.js`, `backend/src/conversation/orchestrator.js`, `backend/src/conversation/language.js`, `backend/src/browser/services.js`, `backend/src/browser/projections.js`
- `backend/test/brand.test.js`, `backend/test/projections.test.js`, `frontend/src/pages/Chat.jsx`
## Tasks
<task type="auto">
  <name>Implement validated brand policies with mandatory safety floor</name>
  <files>backend/src/config/brand.js, backend/test/brand.test.js, backend/test/brandPolicy.test.js</files>
  <action>Replace the nominal two-map brand file with zod-validated, frozen brand configs: `brandId` (lowercase safe id), `displayName` (1–80 chars), `tone` in `polite|concise|friendly`, `allowedLanguages` non-empty unique subset of `SUPPORTED_LANGUAGES`, `defaultFallbackLanguage` present in allowedLanguages, `allowedActions` non-empty unique subset of `REATTEMPT|UPDATE_ADDRESS|RTO|PREPAID|STOP|HANDOFF`; export `validateBrandConfig(raw)` that throws a sanitized `Invalid brand configuration` error without echoing sensitive input, and `resolveBrandConfig(brandId)` that returns validated default for unknown/blank/malformed ids. Keep default brand allowing all four languages/all six actions and tone `polite`; add an `express` policy that visibly differs (e.g. tone `concise`, languages `['en','hinglish']`, actions subset including STOP). Resolution must always union mandatory `STOP` and never allow brand config to add unknown actions or disable safety/STOP policy; validators must not mutate inputs. AVOID trusting raw brand JSON from callers or removing STOP because config flags are not a safety boundary. Add `brandPolicy.test.js` proving two brands differ in tone/languages/actions, invalid shapes throw, unknown ids fall back safely, duplicate/unsupported languages/actions are rejected, and a policy attempting to omit STOP still resolves STOP as mandatory.</action>
  <verify>npm test --workspace backend -- brand.test.js brandPolicy.test.js</verify>
  <done>Config validates/throws safely; two policies produce different tone/languages/actions; unknown brand falls back to full default; mandatory STOP/safety cannot be removed; tests pass.</done>
</task>
<task type="auto">
  <name>Wire brand policy into engine actions/languages and Chat UI</name>
  <files>backend/src/conversation/orchestrator.js, backend/src/browser/services.js, backend/src/browser/projections.js, frontend/src/pages/Chat.jsx, backend/test/brandPolicy.test.js, backend/test/projections.test.js</files>
  <action>Engine/UI wiring: in `services.detail`, compute base allowed actions from reason/state as today, resolve policy from `state.context.brand`, intersect with policy `allowedActions`, and always retain `STOP` (also keep existing non-policy behavior for default brand so no existing flow/action disappears); expose `allowedLanguages` from the resolved policy and brand id/display name as before. In `projections.customerView`, resolve brand config via `brandId`, filter `allowedActions` through policy plus mandatory STOP, expose `allowedLanguages` (validated subset fallback to all supported for default), and keep brand display name for existing clients; `operatorView` inherits. In `orchestrator.js`, resolve brand policy for the conversation context's `brand` during init/turn language switching so a requested/selected language not allowed by the brand falls back to `defaultFallbackLanguage` without altering STOP, safety classification, prohibited-promise checks, confirmation or dispatch rules. In `frontend/src/pages/Chat.jsx`, render only `row.allowedLanguages` options when present (fallback to all languages for compatibility) and keep native script labels/default all-language behavior intact. Add/extend tests in `brandPolicy.test.js` and `projections.test.js` using the real orchestrator/projection paths to prove express brand restricts actions/languages and falls back language, while default brand retains all actions/languages, safety/STOP suppression and prohibited-promise behavior remain enforced on both brands. AVOID letting brand policy bypass safety, tenant isolation, confirmation, quotas or STOP because brand configuration is presentation/business-scope config only. AVOID changing unrelated UI structure or adding admin/brand-editing UI.</action>
  <verify>npm test --workspace backend -- brand.test.js brandPolicy.test.js projections.test.js browserRuntime.test.js</verify>
  <done>Engine honors brand language fallback and action/language restrictions; projections/UI respect policy; default behavior/actions/languages unchanged; safety/STOP tests pass for both brands.</done>
</task>
## Must-Haves
- [ ] Per-brand config has validated brandId/displayName/tone/allowed languages/allowed actions/default fallback and rejects malformed input safely.
- [ ] Two distinct brands produce different tone/languages/actions; default/unknown brand behavior is preserved.
- [ ] Mandatory safety/STOP/confirmation rules are never overridden by any brand config; engine and UI respect allowed policy.
## Success Criteria
- [ ] All tasks verified passing; no regression in projection/browser runtime tests.
- [ ] No new dependency, admin UI or framework change; no secrets/PII introduced.
