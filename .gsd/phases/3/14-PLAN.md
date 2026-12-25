---
phase: 3
plan: 14
wave: 9
depends_on: [12, 13]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/test/bonus-pin.test.js, backend/test/bonus-scripts.test.js, docs/phase3-bonus-evidence.md]
must_haves:
  truths:
    - Dedicated B2 tests prove malformed, valid-format-unserviceable and serviceable PIN flows through the conversation and TMS adapter, with zero address writes for rejected PINs and one confirmed verified write for a serviceable PIN.
    - Dedicated B3 tests prove native Devanagari Hindi and Tamil Unicode responses exist across greeting, confirmation, correction, safety/STOP and exit flows, with language switching and no transliteration-only fallback.
    - Bonus evidence documents real test output, the Phase 2 sanitized valid-PIN live read and Plan 13 11-case replay result, while honestly noting the absence of a live unserviceable-PIN sandbox check and deferring manual visual/transcript review to plan 16.
  artifacts: [backend/test/bonus-pin.test.js, backend/test/bonus-scripts.test.js, docs/phase3-bonus-evidence.md]
  key_links:
    - bonus-pin.test.js drives plans 9/11/12 conversation/TMS paths with synthetic inputs and spies only.
    - bonus-scripts.test.js renders plan 3 templates through plan 9/10 flows and asserts Unicode scripts; docs/phase3-bonus-evidence.md cites plan 13 report and Phase 2 smoke evidence.
---
# Plan 3.14: Prioritized B2 PIN-serviceability and B3 native-script bonus evidence
## Objective
REQ-BON-01, REQ-BON-02, REQ-POLICY-02, REQ-CONV-04. Concentrate dedicated automated evidence for the two prioritized P1 bonuses after all P0 work, plus a sanitized evidence note with explicit limitations and deferred manual review.
## Context
.gsd/SPEC.md §7.2 B2/B3, §7.5; .gsd/REQUIREMENTS.md REQ-BON-01/02; .gsd/DECISIONS.md D-003, D-011 and Phase 3 priority; docs/tms-smoke.md; docs/phase2-evidence.md AC10; plans 3, 9, 11, 12, 13; docs/phase3-eval-report.json. Do not repeat Phase 2 live smoke or consume more live attempts; no raw pilot data in public tests.
## Tasks
<task type="auto">
<name>Add dedicated end-to-end PIN serviceability gating tests and gather B2 evidence</name>
<files>backend/test/bonus-pin.test.js</files>
<action>Create bonus-pin.test.js using local disposable Mongo, deterministic synthetic TMS fetch spy, real runtime/app or conversation service and Gemini disabled. Cover: (1) malformed PIN lengths (including 5-digit synthetic values matching the official must_reject_pincode shape), nonnumeric values and missing PIN are rejected locally with localized correction re-ask and zero pincode GET/address POST; (2) six-digit PIN where TMS returns valid:false or serviceable:false is rejected before any address write, asks correction, preserves prior draft without inventing city/address and makes zero POST; (3) after correction to a serviceable PIN and explicit confirmation, exactly one address POST occurs with house/line/landmark/reused city/pincode, read-back verifies fields and only then returns success; (4) unconfirmed or corrected-after-capture address never POSTs until fresh confirmation; (5) address and PIN correction turns make zero Gemini/provider calls and logs/responses contain no PIN/address/key sentinel. Use only synthetic IDs, 00000/000000-style PIN placeholders, SYNTH address labels and synthetic responses; no pilot-data dependency. Run the suite and capture real output summary for the B2 evidence note.
Steps: 1. Add malformed/unserviceable rejection cases. 2. Add serviceable confirmed/read-back and correction cases. 3. Add privacy/provider-bypass/leak assertions and run suite.
AVOID: live TMS calls, real PIN/address values, or treating a 200 address POST acknowledgment as verified without read-back evidence.
USE: existing conversation/policy/adapter paths and fake TMS fetch spy because B2 evidence must prove end-to-end gating without network or real PII.</action>
<verify>npm test -w backend -- bonus-pin.test.js</verify>
<done>Dedicated PIN tests pass with zero address writes for malformed/unserviceable/unconfirmed cases, one verified serviceable write and zero provider/log leakage.</done>
</task>
<task type="auto">
<name>Add dedicated native Hindi/Tamil script output tests and write sanitized bonus evidence note</name>
<files>backend/test/bonus-scripts.test.js, docs/phase3-bonus-evidence.md</files>
<action>Create bonus-scripts.test.js exercising deterministic templates and conversation flows for native `hi` (Devanagari) and `ta` (Tamil) outputs alongside English/Hinglish: reason greetings for all five reasons, structured capture/repeat/confirmation, invalid-input correction, COD/pending wording, refusal clarification/confirmation, STOP acknowledgement/silence, reminder/handoff text and off-topic/abuse safe exits. Assert JSON UTF-8 roundtrip preserves script, use Unicode property/script regexes (`\p{Script=Devanagari}`, `\p{Script=Tamil}`) and require native-script characters in every reviewed category for the matching language, not Latin transliteration alone; assert missing-language neutral opening leads to native responses after selection and language switching renders the new language. Ensure safety post-validation and STOP precedence remain intact and no response promises refunds/discounts/free delivery. Run bonus-scripts.test.js and bonus-pin.test.js and capture sanitized real output summaries. Write docs/phase3-bonus-evidence.md with B2 and B3 requirement mappings, real commands and observed pass summaries, exact Plan 13 report references for 11 PIN-rejection cases/no address writes and native-language slices, and Phase 2 citations docs/phase2-evidence.md AC10 plus docs/tms-smoke.md live read proving a valid serviceable PIN check. Explicitly record limitations: Phase 2 live smoke covered read-only valid-PIN check, no live unserviceable/malformed PIN write attempt was requested or performed in Phase 3; manual four-language transcript and native-script visual review/screenshots remain pending and are performed in plan 16. Do not fabricate screenshots, manual review completion or live evidence, and include no keys/raw pilot/address/PIN/AWB sentinels.
Steps: 1. Add native-script matrix/flow/Unicode tests. 2. Run both bonus suites. 3. Write evidence note with citations and explicit limitations.
AVOID: transliteration-only assertions, English placeholders in hi/ta responses, or claiming manual review/live unserviceable coverage that did not occur.
USE: deterministic templates/state flows and code-point assertions because B3 requires genuine native scripts while visual quality review stays an honest later owner step.</action>
<verify>npm test -w backend -- bonus-scripts.test.js bonus-pin.test.js</verify>
<done>Both bonus suites pass with native Devanagari/Tamil script assertions and PIN gating; docs/phase3-bonus-evidence.md records real outputs, citations, explicit live/manual limitations and no sensitive data.</done>
</task>
## Must-Haves
- [ ] AC2/AC3: B3 native-script tests pass across flows/languages/switch and B2 PIN tests prove gating with zero writes on rejection.
- [ ] AC12: bonus evidence cites actual Plan 13 replay/report and Phase 2 live read without overstating live unserviceable coverage.
- [ ] Manual visual transcript review marked pending for plan 16, not fabricated.
## Success Criteria
- [ ] bonus-pin and bonus-scripts suites pass; docs/phase3-bonus-evidence.md is sanitized, accurate and traceable.
