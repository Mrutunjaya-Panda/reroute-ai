---
phase: 3
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
user_setup: []
files_modified: [.env.example, backend/src/config/index.js, backend/src/config/gemini.js, backend/src/config/conversation.js, backend/test/config.test.js, backend/test/hygiene.test.js]
must_haves:
  truths:
    - Validated config has exactly 12 enumerable keys; gemini and conversation settings are non-enumerable and secrets never serialize or appear in Object.keys.
    - Gemini is disabled when GEMINI_API_KEY is blank; when enabled its model comes only from GEMINI_MODEL and invalid bounds fail closed without echoing values.
    - Conversation delays and evaluator turn budget validate to documented defaults of 600000 ms and 25000 ms.
  artifacts: [backend/src/config/gemini.js, backend/src/config/conversation.js, backend/src/config/index.js, .env.example]
  key_links:
    - server/runtime receive validated tms plus hidden gemini, conversation and eval turn budget without reading process.env directly.
    - .env.example stays placeholder-only with the provisional model string confined to the example file.
---
# Plan 3.1: Validated Gemini, conversation and evaluator configuration
## Objective
REQ-AI-02, REQ-AUTH-05, REQ-POLICY-05. Extend the frozen config seam without relaxing Phase 1 validation or leaking secrets. AC numbers refer to ROADMAP lines 185–198 in order.
## Context
.gsd/SPEC.md §7.4, §9.4, §10.1; .gsd/DECISIONS.md D-010 and Phase 3; backend/src/config/{index,tms}.js; backend/test/{config,hygiene}.test.js; .env.example. Keep env files untouched except the public example.
## Tasks
<task type="auto">
<name>Add validated hidden Gemini and conversation configuration</name>
<files>backend/src/config/index.js, backend/src/config/gemini.js, backend/src/config/conversation.js, backend/test/config.test.js</files>
<action>Add loadGeminiConfig(env) and loadConversationConfig(env) following the tms validator pattern: static sanitized errors, no raw value echoes, frozen outputs. Gemini reads GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TIMEOUT_MS (default 4000, 250–10000), GEMINI_MAX_ATTEMPTS (default 2, 1–3), GEMINI_CIRCUIT_COOLDOWN_MS (default 60000, 1000–300000); blank key means disabled, key requires a safe model identifier, model without key is allowed so the example file stays valid, and apiKey is non-enumerable. Conversation reads REMINDER_DELAY_MS and HANDOFF_DELAY_MS with defaults 600000 and bounds 1–86400000. Extend config/index.js with enumerable EVAL_ROUTES_ENABLED (blank/false/undefined→false, true→true, else invalid) and EVAL_TURN_BUDGET_MS (1000–25000, default 25000); attach non-enumerable tms, gemini and conversation to the frozen result. Extend config.test.js for 12 keys, defaults, overrides, bounds, hidden properties, invalid key/model combinations, and a secret sentinel absent from JSON/Object.keys.
Steps: 1. Add gemini.js. 2. Add conversation.js. 3. Wire index.js and tests.
AVOID: a model literal in backend/src or enumerable API keys because tests scan config output and model choice must stay env-driven.
USE: the existing flag/integer/key validation discipline in config/tms.js because config errors must remain static and sanitized.</action>
<verify>npm test -w backend -- config.test.js</verify>
<done>Config tests pass with 12 enumerable keys, validated hidden sub-configs, disabled missing-key Gemini, safe error messages and zero secret serialization.</done>
</task>
<task type="auto">
<name>Document new placeholders and update hygiene expectations</name>
<files>.env.example, backend/test/hygiene.test.js</files>
<action>Append commented placeholder lines for EVAL_ROUTES_ENABLED, EVAL_TURN_BUDGET_MS, GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TIMEOUT_MS, GEMINI_MAX_ATTEMPTS, GEMINI_CIRCUIT_COOLDOWN_MS, REMINDER_DELAY_MS and HANDOFF_DELAY_MS. Set GEMINI_MODEL=gemini-3.5-flash-lite only here with a note that it is provisional until owner smoke; leave the API key blank and all other values blank. Update the exact expected map in hygiene.test.js with those nine keys/values and keep sensitive-marker assertions.
Steps: 1. Add comments and lines. 2. Update expected map and assertions.
AVOID: moving the provisional model into src/tests or adding a key-shaped placeholder because the public example must remain secret-free.
USE: blank placeholders with comments because hygiene asserts exact values and no paid tier/config secret exists.</action>
<verify>npm test -w backend -- hygiene.test.js config.test.js</verify>
<done>Hygiene and config suites pass; the example lists every new variable exactly once and contains no secret-shaped value.</done>
</task>
## Must-Haves
- [ ] AC8: Gemini model is env-configurable and missing key disables it.
- [ ] 12 enumerable config keys with non-leaking hidden Gemini/conversation settings and validated eval flag/budget.
## Success Criteria
- [ ] Both tasks pass; no secrets or provisional model literals exist in production source.
