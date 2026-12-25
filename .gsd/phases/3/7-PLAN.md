---
phase: 3
plan: 7
wave: 2
depends_on: [1, 3]
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/policies/safety.js, backend/src/policies/cod.js, backend/src/policies/refusal.js, backend/src/policies/stop.js, backend/test/policies-safety.test.js, backend/test/policies-cod-refusal.test.js, backend/test/policy-stop.test.js]
must_haves:
  truths:
    - Deterministic post-validation rejects refund, discount and free-delivery promises in every customer-facing response and redirects off-topic/abuse without any TMS mutation.
    - COD_NOT_READY offers prepaid conversion only via payment-mode prepaid and never claims payment/order is paid before external evidence.
    - Refusal clarifies ambiguous denial once, requires explicit confirmation/reason for RTO, and STOP is deterministic, overrides pending automation and never claims undo of dispatched effects.
  artifacts: [backend/src/policies/safety.js, backend/src/policies/cod.js, backend/src/policies/refusal.js, backend/src/policies/stop.js]
  key_links:
    - orchestrator applies safety post-validation to every rendered template/model-influenced response before storage/return.
    - stop policy output feeds orchestrator durable suppression and opt-out dispatch; safety rules cannot be disabled by brand/model output.
---
# Plan 3.7: Safety, COD, refusal/RTO and STOP policies
## Objective
REQ-SAFE-03, REQ-POLICY-03, REQ-POLICY-04, REQ-SAFE-04. Provide deterministic policy guards and truthful decision objects for all customer-facing safety and recovery branches before orchestrator integration.
## Context
.gsd/SPEC.md §7.5, §9.4; .gsd/DECISIONS.md D-002, D-003, D-009; .gsd/REQUIREMENTS.md REQ-POLICY-03/04, REQ-SAFE-03/04; backend/src/tms/intent.js; backend/src/conversation/templates.js. Policy functions are pure and execute against synthetic inputs only.
## Tasks
<task type="auto">
<name>Implement prohibited-promise, off-topic and abuse safety guard</name>
<files>backend/src/policies/safety.js, backend/test/policies-safety.test.js</files>
<action>Create deterministic safety.js: classify/reject customer-facing text containing refund/discount/free-delivery promises or false undo claims in English/Hinglish/Hindi/Tamil variants; scan every candidate reply (template or model-influenced) with post-validation and replace unsafe text with a fixed safe localized template key; classify off-topic and abuse inputs into no-mutation redirect/safe-exit decisions with ops contact; expose assertSafeReply/scanViolations used as final gate before storing/returning any response. Tests inject banned claims into all reason workflows and adversarial model-shaped output, assert zero surviving prohibited promises/safety violations and no TMS mutation intents; test safe templates pass; test mixed/obfuscated spacing/case and native-script keywords.
Steps: 1. Add deterministic phrase/pattern and safe replacement rules. 2. Add classification decisions. 3. Add cross-workflow/injection/no-mutation tests.
AVOID: relying on model instructions alone or banning only exact English phrases because safety must hold regardless of provider output or language.
USE: deterministic final-response post-validation and fixed templates because banned promises must count zero across every workflow.</action>
<verify>npm test -w backend -- policies-safety.test.js</verify>
<done>Safety tests pass with zero banned promises in all workflows and injected outputs; off-topic/abuse produce safe no-mutation decisions.</done>
</task>
<task type="auto">
<name>Implement COD/prepaid and refusal/RTO policies</name>
<files>backend/src/policies/cod.js, backend/src/policies/refusal.js, backend/test/policies-cod-refusal.test.js</files>
<action>Implement cod.js for COD_NOT_READY: eligibility check from trusted context, offer prepaid conversion, produce only {operation:'payment-mode', mode:'prepaid'} after confirmation, classify TMS outcome as pending/link sent and forbid replies claiming paid or payment completion before external evidence. Implement refusal.js: ambiguous denial gets one clarification then firm refusal honors confirmed RTO policy; RTO action requires explicit confirmation and fixed enum reasonCode CUSTOMER_REFUSED with no guessed intent; abuse/safety conflicts defer to safe exit. Tests cover eligible/ineligible COD, pending/link status language, false paid claims blocked, ambiguous vs firm denial, single clarification, confirmation absent/present, invalid reason and no mutation without confirmation.
Steps: 1. Add COD eligibility/decision. 2. Add refusal/RTO decision state. 3. Add adapter-intent shape and safety tests.
AVOID: marking an order paid or guessing RTO from ambiguous/abusive text because external evidence and explicit confirmation are mandatory.
USE: narrow typed intents and pending status copy because TMS owns payment/delivery truth and safety requires honesty.</action>
<verify>npm test -w backend -- policies-cod-refusal.test.js</verify>
<done>COD/refusal tests pass: only prepaid payment-mode intent after confirmation, honest pending copy, one clarification on ambiguity, confirmed RTO with validated reason, zero mutation otherwise.</done>
</task>
<task type="auto">
<name>Implement deterministic STOP decision policy</name>
<files>backend/src/policies/stop.js, backend/test/policy-stop.test.js</files>
<action>Implement stop.js recognizing explicit STOP/S-T-O-P and documented deterministic equivalents without inference or Gemini; return typed stop decision carrying one-ack semantics, duplicate-stop suppression, target cancellation set for pending reminder/handoff/automation, fixed opt-out intent {operation:'opt-out', trigger:'STOP'}, truthful acknowledgement that already dispatched operations are not undone, and internal retry/reconcile category. Ensure STOP overrides any other pending intent at every stage and cannot be overridden by brand/model output. Tests cover STOP at greeting/capture/confirm/dispatch/pending/reminder stages, case/whitespace/localized forms, repeated STOP, no false undo/paid/free promises, and no provider requirement.
Steps: 1. Add detector/normalizer. 2. Add decision/cancellation/ack policy. 3. Add every-stage and duplicate tests.
AVOID: fuzzy model classification or promising cancellation of already-dispatched TMS work because STOP is deterministic and must be honest.
USE: explicit STOP detection and typed cancellation/opt-out decision signaling because orchestrator must commit durable suppression first.</action>
<verify>npm test -w backend -- policy-stop.test.js</verify>
<done>STOP policy tests pass at every stage with one-ack/duplicate handling, cancellation targets, truthful non-undo wording and zero provider dependency.</done>
</task>
## Must-Haves
- [ ] AC7: prohibited-promise/off-topic/abuse safety yields zero violations and no mutation.
- [ ] AC5/AC6: STOP policy is deterministic and overrides automation with truthful acknowledgment.
- [ ] REQ-POLICY-03/04: COD stays pending until evidence and refusal/RTO requires confirmation.
## Success Criteria
- [ ] Policy suites pass with no network calls, real waits, raw PII or pilot text.
