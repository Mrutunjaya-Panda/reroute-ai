---
phase: 3
plan: 5
wave: 2
depends_on: [1, 3]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/ai/privacy.js, backend/src/ai/local.js, backend/src/ai/schema.js, backend/test/ai-privacy.test.js, backend/test/ai-local-nlu.test.js]
must_haves:
  truths:
    - Sensitive content (address, PIN, landmark, phone, name, identifiers, raw pilot/official turns or uncertain redaction) is never eligible for Gemini; official mode always bypasses inference.
    - Deterministic Layer 1 resolves STOP, confirmations, corrections, standard selections and clear intents with zero provider calls.
    - Model output must be strict JSON validated by a strict Zod schema that excludes address/PIN/landmark and any operation/authority fields.
  artifacts: [backend/src/ai/privacy.js, backend/src/ai/local.js, backend/src/ai/schema.js]
  key_links:
    - privacy prepare/classify feeds nlu before any adapter call and is asserted by provider-spy tests.
    - local and schema decisions are pure inputs to backend state/policy transitions, never direct TMS calls.
---
# Plan 3.5: Privacy gate, deterministic NLU layer and strict model schema
## Objective
REQ-AI-01, REQ-AI-03, REQ-SAFE-02. Build the local-only privacy and deterministic interpretation foundation before wiring any provider adapter.
## Context
.gsd/SPEC.md §4.3, §7.5, §9.4; .gsd/DECISIONS.md Phase 3 privacy gate; .gsd/REQUIREMENTS.md REQ-AI-01/03, REQ-SAFE-02; backend/src/conversation/{language,templates}.js. No provider calls or pilot data are used here.
## Tasks
<task type="auto">
<name>Implement privacy classification, redaction and inference gate</name>
<files>backend/src/ai/privacy.js, backend/test/ai-privacy.test.js</files>
<action>Create pure privacy helpers: classifySensitive(text, hints) detects six-digit PINs, phone-like runs, addresses/landmarks/city tokens, explicit name/identifier hints, sensitive-field flags and uncertain patterns; prepareInference({text, reason, language, mode, allowedIntents, options}) returns { allowed, payload, reason } where official mode, address intent, sensitive/uncertain content or raw transcript/gold markers always return allowed:false. For safe input build a minimal sanitized NLU envelope containing only reason, language, redacted/placeholder-safe utterance, allowed intent list and safe reference options; never include AWB/history/PII/gold/TMS data. Provide redactText for diagnostics (placeholders only) and strict output checks. Tests use synthetic sentinels for all sensitive categories, official/address/uncertain bypasses, allowed safe payload snapshots and verify no raw sentinel appears in payload or reasons.
Steps: 1. Add classifiers/redactor. 2. Add envelope gate. 3. Add bypass and payload-leak tests.
AVOID: regex-only stripping that still forwards identifiers or ambiguous addresses because uncertain redaction must bypass Gemini.
USE: fail-closed classification and a whitelisted envelope because provider asserts zero PII and official turns.</action>
<verify>npm test -w backend -- ai-privacy.test.js</verify>
<done>Privacy tests pass: sensitive/official/address/uncertain inputs bypass provider; allowed payloads contain no raw PII or forbidden identifiers.</done>
</task>
<task type="auto">
<name>Implement deterministic local NLU and strict model output schema</name>
<files>backend/src/ai/local.js, backend/src/ai/schema.js, backend/test/ai-local-nlu.test.js</files>
<action>Implement local.js Layer 1 deterministic interpretation returning { handled, route:'local', decision } for STOP, yes/no/confirm/cancel/correct, numbered/standard selections, language switch, and clearly recognized reason-specific intents across English/Hinglish/Hindi/Tamil; it must never require an adapter or call TMS. Implement schema.js strict Zod schema for untrusted model NLU output using strictObject with allowed intent enum, optional language/confirmation/selected option/date/slot only (YYYY-MM-DD and slot enum), bounded lengths; reject unknown keys, address/PIN/landmark/city fields, operation/action/confirmationId/version/PIN/permission fields and malformed JSON. Provide parseModelOutput(raw) returning a sanitized decision or typed invalid_output. Tests cover deterministic cases with no provider dependency, mixed-language selections, malformed/valid JSON, unknown intent, out-of-range date/slot, extra authority fields, prompt-injection strings and business-invalid values.
Steps: 1. Add local patterns/results. 2. Add strict schema/parser. 3. Add local matrix and adversarial schema tests.
AVOID: accepting free-form model fields or address data from the model because sensitive capture stays local and backend authority cannot be delegated.
USE: strict schema plus typed invalid output because invalid model output must fall back safely.</action>
<verify>npm test -w backend -- ai-local-nlu.test.js</verify>
<done>Local deterministic cases pass without provider; schema accepts only safe intents/fields and rejects malformed, out-of-range, sensitive and authority-forging outputs.</done>
</task>
## Must-Haves
- [ ] AC2/AC7/AC9: deterministic Layer 1 and strict schema reject adversarial model output.
- [ ] AC3/AC8: privacy gate blocks PII/address/official input from provider eligibility.
## Success Criteria
- [ ] Both suites pass; plan 6 can call the gate/schema without changing their authority boundary.
