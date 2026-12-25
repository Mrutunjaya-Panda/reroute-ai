---
phase: 3
plan: 6
wave: 3
depends_on: [1, 5]
gap_closure: false
autonomous: false
user_setup: [Owner-provided GEMINI_API_KEY in private local .env, AI Studio free-tier account/model availability and quota confirmation, Strict privacy-gate policy confirmation, Owner-run sanitized synthetic live smoke]
files_modified: [backend/package.json, package-lock.json, backend/src/ai/gemini.js, backend/src/ai/nlu.js, backend/src/ai/usage.js, backend/scripts/gemini-smoke.js, backend/test/ai-gemini.test.js, backend/test/ai-nlu.test.js, docs/gemini-smoke.md]
must_haves:
  truths:
    - @google/genai is behind a replaceable adapter; model comes from validated config, no provisional model literal exists in backend/src, and missing key disables Gemini.
    - Requests are stateless store:false, sanitized, strict JSON/Zod validated; 401/403/429/503/timeout/malformed outputs yield safe fallback within budget without false success.
    - Usage metadata is sanitized with route/model/latency/tokens/error category and honest cost fields; raw prompts/completions/PII never appear in logs or metadata.
  artifacts: [backend/src/ai/gemini.js, backend/src/ai/nlu.js, backend/src/ai/usage.js, backend/scripts/gemini-smoke.js, docs/gemini-smoke.md]
  key_links:
    - nlu calls local/privacy/schema before adapter, so deterministic and sensitive turns make zero provider calls.
    - owner smoke uses the real adapter on sanitized synthetic input only; report/public replay later separates official deterministic data from AI-eligible public fixtures.
---
# Plan 3.6: Gemini adapter, gated NLU and owner live smoke checkpoint
## Objective
REQ-AI-01, REQ-AI-02, REQ-AI-03, REQ-AI-04, REQ-AI-05, REQ-SAFE-02. Deliver structured model interpretation behind a replaceable adapter and bounded fallback, then pause for owner-confirmed sanitized live smoke.
## Context
.gsd/SPEC.md §4.2–4.3, §7.5, §9.4; .gsd/DECISIONS.md Phase 3; .gsd/phases/3/RESEARCH.md Q4 and open items; backend/src/config/gemini.js; backend/src/ai/{privacy,local,schema}.js. No live call occurs in tests or during implementation; only the checkpoint script is owner-run.
## Tasks
<task type="auto">
<name>Install SDK and implement replaceable Gemini adapter plus sanitized usage</name>
<files>backend/package.json, package-lock.json, backend/src/ai/gemini.js, backend/src/ai/usage.js, backend/test/ai-gemini.test.js</files>
<action>Install exact @google/genai version 3.12.0 in the backend workspace and update lockfile. Implement gemini.js createGeminiAdapter({ config, clientFactory, now, logger }) using a lazy @google/genai client (clientFactory injectable for tests) with validated apiKey/model; no direct network/transport identifiers outside the SDK and no hardcoded model literal. Send one sanitized envelope per call with store:false, stateless/no previous_interaction_id, strict JSON response_format schema, minimal thinking and explicit bounded timeout/retry settings confirmed against installed SDK types; do not request thought summaries. Retry only bounded transient timeout/503 if policy allows, never aggressive daily-quota 429; track circuit cooldown. Parse output strictly through schema.js, classify all failure categories (disabled, 401/403, 429, 503, timeout, malformed/schema/business-invalid) without logging prompts/completions/key. Implement usage.js sanitized metadata schema/recorder: route local/gemini/fallback, sanitized model id, latencyMs, optional integer input/output/total tokens, errorCategory/fallbackReason enums, actualChargeInr:0, estimatedPaidEquivalentInr:null unless explicit pricing assumptions are passed, and aggregate counters. Tests use injected client spies only: verified model override, store:false/stateless request, missing-key no client, token metadata, every failure category, bounded retries/circuit, no prompt/key leakage and source scan for hardcoded provisional model.
Steps: 1. Install dependency. 2. Implement adapter and usage schema. 3. Add mocked success/failure/leak tests.
AVOID: importing a paid model tier, using deprecated @google/generative-ai, or putting the provisional model string in src because config/tests forbid it.
USE: the official SDK behind an injected client factory and strict local validation because provider behavior must be replaceable and untrusted.</action>
<verify>npm test -w backend -- ai-gemini.test.js</verify>
<done>Adapter tests pass with mocked SDK only; configurable model/store:false/stateless request verified; all failure categories map to typed fallback/usage with no leaks.</done>
</task>
<task type="auto">
<name>Implement deterministic-first NLU pipeline and owner smoke CLI</name>
<files>backend/src/ai/nlu.js, backend/scripts/gemini-smoke.js, backend/test/ai-nlu.test.js</files>
<action>Implement nlu.js createNlu({ adapter, usage, privacy, local, schema, templates? }) with deterministic order: local.js first; if unhandled evaluate privacy gate; sensitive/address/uncertain/official mode returns local/clarify with zero adapter call; otherwise call adapter within remaining deadline using sanitized envelope, validate schema/business rules and return only typed non-authoritative decision plus usage metadata. Missing key/disabled/failure yields safe localized clarification/fallback category, never an action guess or TMS call, and respects deadline/abort. Do not import TMS/actions/state mutation modules. Add backend/scripts/gemini-smoke.js: owner-only CLI that refuses to run without env key, uses a fixed independently authored sanitized synthetic non-PII prompt, calls the adapter once with bounded timeout, prints a JSON summary with model/date/success/latency/token usage and any documented limitation; never prints key, prompt or completion, never reads pilot data, and exits nonzero on failure. Tests with fake adapter spying on calls: deterministic cases zero calls, address/privacy bypass zero calls, provider payload contains no sentinel PII/gold/identifier, all failure categories fallback within budget, authority scan ensures no TMS/action import, and smoke helper redacts outputs.
Steps: 1. Wire local→privacy→adapter→schema/fallback. 2. Add fake-adapter failure/leak tests. 3. Add sanitized smoke CLI and output checks.
AVOID: calling Gemini for every turn, logging provider raw text, or letting fallback claim success because zero-call deterministic paths and truthful categories are explicit requirements.
USE: typed route/fallback metadata and fail-closed privacy because evaluator/replay reports must distinguish local, gemini and fallback.</action>
<verify>npm test -w backend -- ai-nlu.test.js</verify>
<done>NLU tests pass: local/address/privacy paths never call provider; sanitized envelope only; all failure modes return safe fallback metadata with no leak or action guess.</done>
</task>
<task type="checkpoint:human-verify">
<name>Owner-confirmed strict privacy gate and sanitized live Gemini smoke</name>
<files>docs/gemini-smoke.md</files>
<action>STOP for owner action. Owner places GEMINI_API_KEY only in private local .env, confirms the strict privacy-gate policy (zero official pilot turns to Gemini; hybrid only on independently authored sanitized public fixtures), and runs the smoke CLI using the provisional configured model on a free-tier account only. Never request or record the key in chat/logs. Record the observed date, configured model ID/provider envelope, latency, token counts, success or sanitized failure category, account free-tier limit observation/source, and limitations. If key/provider is unavailable or fails, document that limitation honestly; no live availability claim and no official pilot/provider replay may proceed; deterministic fallback remains valid. Do not modify source or fabricate results.</action>
<verify>Owner only from repository root with private .env: node --env-file-if-exists=.env backend/scripts/gemini-smoke.js</verify>
<done>docs/gemini-smoke.md contains dated sanitized real smoke result or documented provider limitation, owner privacy-policy confirmation and no secrets/PII/prompt text; checkpoint outcome is explicit before later plans claim live provider evidence.</done>
</task>
## Must-Haves
- [ ] AC8/AC9: adapter config/override, missing-key and provider-failure fallbacks proven with mocks; live smoke checkpoint recorded truthfully.
- [ ] AC3/AC8: privacy gate makes zero provider attempts for sensitive/address/official input; no raw prompt/PII/key logs.
## Success Criteria
- [ ] Mocked adapter/NLU tests pass; owner smoke is real or limitation is explicit; no official pilot utterance is sent to Gemini.
