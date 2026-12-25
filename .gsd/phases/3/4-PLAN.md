---
phase: 3
plan: 4
wave: 2
depends_on: [3]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/conversation/state.js, backend/src/policies/reattempt.js, backend/src/policies/address.js, backend/test/conversation-state.test.js, backend/test/policy-reattempt.test.js, backend/test/policy-address.test.js]
must_haves:
  truths:
    - The backend-owned conversation state machine accepts only valid state/policy transitions, rejects invalid transitions and persists/reloads without relying on model output.
    - Reattempt dates are resolved in Asia/Kolkata at message time, allow today through +3 inclusive excluding Sundays, restrict slots to morning/afternoon/evening and revalidate before write.
    - Address capture validates six-digit PIN/address fields locally, requires trusted serviceability evidence, reuses existing city only when valid and rejects malformed/unserviceable PINs without writes.
  artifacts: [backend/src/conversation/state.js, backend/src/policies/reattempt.js, backend/src/policies/address.js]
  key_links:
    - state transitions consume validated policy decisions and orchestrator persists them through the encrypted store before confirmation.
    - address policy output feeds TMS address intent only after local validation, PIN evidence and explicit confirmation; no model output supplies PIN/address fields.
---
# Plan 3.4: Conversation state machine and scheduling/address policies
## Objective
REQ-CONV-01, REQ-CONV-03, REQ-POLICY-01, REQ-POLICY-02, REQ-BON-01. Implement the deterministic state transitions, IST reattempt rules and local address/PIN policy that gate all later conversation workflows.
## Context
.gsd/SPEC.md §7.5, §10.1; .gsd/DECISIONS.md D-003, D-007, D-011; .gsd/REQUIREMENTS.md REQ-POLICY-01/02; backend/src/tms/intent.js; backend/src/actions/dispatch.js; backend/test/support/tms.js. No network or official pilot text is used.
## Tasks
<task type="auto">
<name>Implement backend-owned transition table and persisted state helpers</name>
<files>backend/src/conversation/state.js, backend/test/conversation-state.test.js</files>
<action>Define frozen state names covering greeting/language-choice, intent selection, structured capture, confirmation, dispatch/pending/verified/failed/uncertain, reminder/handoff, opt-out and takeover. Provide pure transition functions with an explicit allowed-transition table and guarded update helpers that accept only trusted policy/NLU decision objects, never raw model payloads. Track captured fields, pending action identity, confirmation status, reminder/handoff flags and suppression/takeover flags in versioned state; corrections clear/reconfirm affected fields; invalid transitions throw typed errors; serialized state round-trips through JSON without losing safety flags. Tests cover every state, valid/invalid branches, correction, confirmation reset, terminal opt-out/takeover, model-shaped object rejection and restart reload.
Steps: 1. Define states/guards. 2. Add update/correction helpers. 3. Add transition matrix and reload tests.
AVOID: allowing arbitrary object spreads or model output into state because authority must remain backend-owned.
USE: small pure transition functions with typed errors because they are easier to audit and test across workflows.</action>
<verify>npm test -w backend -- conversation-state.test.js</verify>
<done>Transition tests pass for all states/branches; invalid transitions and model-shaped mutations fail; persisted state reloads intact.</done>
</task>
<task type="auto">
<name>Implement IST reattempt date/slot policy with injectable clock</name>
<files>backend/src/policies/reattempt.js, backend/test/policy-reattempt.test.js</files>
<action>Implement parse/resolve reattempt choices using an injectable now returning epoch ms and Asia/Kolkata calendar dates. Allow dates from today through today+3 inclusive; reject +4 or beyond; reject Sunday for new scheduling; accept only slot labels morning/afternoon/evening with no invented hour cutoffs; resolve relative choices (today/tomorrow/day after and clear equivalents) at message time using IST midnight boundaries; preserve historical Sunday attempted_at records as valid input metadata without allowing a Sunday new date. Provide repeatSummary(date, slot), validate/schedule normalization (YYYY-MM-DD and label), and immediate revalidation before confirmation/dispatch. Tests use a controllable clock around 2027-01-04T10:00:00+05:30, today/+1/+2/+3, +4 rejection, Sunday rejection (including Thu→Sun window), invalid slot, historical Sunday fixture, relative dates, and the 18:29:59Z/18:30:00Z IST midnight transition; assert no write-ready intent for invalid values.
Steps: 1. Add IST date helper and resolution. 2. Add validation/revalidation. 3. Add boundary and offset tests.
AVOID: UTC-date slicing, real wall-clock waits or invented time-of-day windows because scheduling must be reproducible and timezone-correct.
USE: injected now and explicit Asia/Kolkata conversion because replay uses a frozen Monday IST clock and gold offsets +1/+2.</action>
<verify>npm test -w backend -- policy-reattempt.test.js</verify>
<done>All date/slot boundary tests pass; invalid/Sunday/+4 choices never produce writable reattempt intents.</done>
</task>
<task type="auto">
<name>Implement local address/PIN and city reuse policy</name>
<files>backend/src/policies/address.js, backend/test/policy-address.test.js</files>
<action>Implement local validation for ADDRESS_ISSUE capture fields: non-empty house, address line and landmark with bounded safe lengths, six-digit numeric PIN format, and city decision rules: reuse existing shipment city when customer did not contradict it, ask for city when missing, and request correction rather than inventing/overwriting on contradiction. Validate evidence object {pincode, valid, serviceable} must match the entered PIN; malformed, mismatched, invalid or unserviceable PIN returns rejection/correction reason and never a writable payload. Provide normalizeAddressIntent output containing only exact TMS fields once validated and confirmed; flag address fields as local-only/never-for-provider. Tests cover five-digit and malformed PINs, unserviceable and serviceable evidence, serviceable PIN proceeding only after confirmation, city reuse/missing/contradicted, empty/oversized fields, correction revalidation and zero dispatchable result on rejection.
Steps: 1. Add draft validation and city rule. 2. Add serviceability/evidence gate and normalized intent. 3. Add policy tests.
AVOID: accepting model-supplied PIN/address or treating a 5-digit PIN as valid because sensitive fields stay local and serviceability is mandatory.
USE: explicit typed policy results consumed by orchestrator and rechecked by dispatch because TMS address writes require trusted PIN evidence.</action>
<verify>npm test -w backend -- policy-address.test.js</verify>
<done>Address tests pass: malformed/unserviceable PINs rejected without write payloads; valid serviceable flows require confirmation; city rules never invent or overwrite.</done>
</task>
## Must-Haves
- [ ] AC1/AC4: state transitions and reattempt date/slot rules pass controllable-clock and invalid-transition tests.
- [ ] AC3: address/PIN/city local policy passes rejection, serviceability and correction tests with zero sensitive-field inference.
## Success Criteria
- [ ] All three suites pass without live traffic, real waits, or raw PII; policies expose deterministic seams for orchestrator tests.
