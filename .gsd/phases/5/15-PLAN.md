---
phase: 5
plan: 15
wave: 10
depends_on: [14]
gap_closure: false
autonomous: false
---
# Plan 5.15: Conditional doc-only B1 feasibility and owner decision
## Objective
Only after Phase 5 independent verification PASS and all mandatory P0 gates plus Phase 4 closure are evidenced, conduct a bounded doc-only B1 (`REQ-BON-03`) telephony/voice feasibility and decision study with static guard tests; otherwise record B1 Deferred with unmet gates; have the owner record the final B1 choice (default Deferred), with zero telephony code/dependencies/env keys/paid services and no impact on core acceptance.
## Context
- `.gsd/DECISIONS.md` Phase 5 B1 rules (lines 605–609, 620–626)
- `.gsd/REQUIREMENTS.md` `REQ-BON-03`; `.gsd/ROADMAP.md` bonus/B1 notes; `.gsd/phases/5/VERIFICATION.md` (verdict)
- `.gsd/phases/5/RESEARCH.md` §1.6, §5 (B1), §7 unknown 6
- `backend/package.json`, `frontend/package.json`, `package.json`, `package-lock.json`, `.env.example`, `backend/test/hygiene.test.js`
- `backend/src/`, `frontend/src/` for static no-telephony patterns; `docs/phase4-platform.md`
## Tasks
<task type="auto">
  <name>Write conditional doc-only B1 feasibility study and static no-telephony guard tests</name>
  <files>docs/phase5-b1-feasibility.md, backend/test/b1Guard.test.js</files>
  <action>First check the precondition from `.gsd/phases/5/VERIFICATION.md` and recorded evidence in `.gsd/ROADMAP.md`, `.gsd/REQUIREMENTS.md` and owner docs: if verification is not PASS or mandatory P0 gates or Phase 4 closure are not evidenced, create `docs/phase5-b1-feasibility.md` marked `Deferred` with the explicit unmet gate reasons and do not perform the study. If PASS and all gates are evidenced, write a bounded doc-only feasibility/decision study with sections: precondition/evidence snapshot; free-tier telephony/voice provider feasibility (note unknowns unverified—never invent provider quota numbers, trial terms or claim an account exists); quotas/trial restrictions; synthetic-only demo design and limits; consent/STOP obligations and no-real-PII rules; webhook/auth security considerations; no paid service/credentials and no core dependency; effort/risks/unknowns; recommendation (default `Deferred` unless free-tier feasibility is proven and the owner explicitly approves a future separate implementation); explicit owner approval requirement (any approval is only for a future separate implementation, never current-phase core, never a dependency for acceptance). The study must remain doc-only: no telephony/voice/SMS provider integration, no source/route changes, no dependencies/package edits, no env/secret keys, no external calls/signup, no real PII. Create `backend/test/b1Guard.test.js` static invariants: (1) dependency guard — `backend/package.json` dependencies/devDependencies key sets exactly match the approved baseline (current `@google/genai`, `connect-mongo`, `csrf-sync`, `express`, `express-session`, `helmet`, `mongoose`, `zod`, `supertest`, `vitest`), and root/frontend/backend package.json plus `package-lock.json` contain no known telephony/voice/SMS packages/providers (e.g. twilio, vonage, nexmo, plivo, exotel, msg91, kaleyra, signalwire, telnyx, sinch, infobip, textbelt, bandwidth); (2) env guard — `.env.example` keys exactly match the approved allowlist enforced by `hygiene.test.js`, with no telephony/voice/SMS/IVR/DTMF-style env keys (such as `TWILIO_*`, `VONAGE_*`, `PLIVO_*`, `EXOTEL_*`, `SMS_*`, `VOICE_*`, `IVR_*`, `CALL_*`); (3) source guard — scan `backend/src` and `frontend/src` for telephony/provider/voice/SMS/IVR/DTMF integration patterns without false positives on legitimate words like `caller`/`call`, and assert no telephony routes/webhook integrations were added; (4) doc/requirement guard — feasibility doc exists with either the required sections plus default Deferred recommendation or the explicit unmet-gates Deferred record, states no implementation/paid service/credentials, contains no secrets/PII markers, and `.gsd/REQUIREMENTS.md` does not mark `REQ-BON-03` complete/implemented; tests must not fabricate provider facts. Steps: 1) check precondition; 2) write study or Deferred record; 3) add guard tests; 4) run guard/hygiene tests.</action>
  <verify>npm test --workspace backend -- b1Guard.test.js hygiene.test.js</verify>
  <done>Feasibility doc is doc-only with required sections when the precondition passes, or an explicit Deferred/unmet-gates record otherwise; default recommendation is Deferred; static guards prove no telephony dependencies/env keys/source integration/raw secrets/PII and `REQ-BON-03` is not marked implemented; tests pass.</done>
</task>
<task type="checkpoint:decision">
  <name>Owner records final B1 decision and keeps REQ-BON-03 non-core/Deferred by default</name>
  <files>docs/phase5-b1-feasibility.md, .gsd/REQUIREMENTS.md, .gsd/STATE.md</files>
  <action>OWNER DECISION CHECKPOINT: stop and present the doc-only study (or unmet-gates record) to the owner; AI must not choose or imply approval. The owner records the final B1 choice in the `docs/phase5-b1-feasibility.md` Owner decision section with date and conditions: default `Deferred` unless there is explicit written owner approval plus proven free-tier feasibility; any approval is only for a future separate implementation, never current Phase 5 core, never a paid service/credential or dependency, and no telephony work is started here. Update `.gsd/REQUIREMENTS.md` `REQ-BON-03` status/notes to match the owner's decision (Deferred by default; if future separate implementation is explicitly approved, keep current status Deferred/not implemented and note future-only approval; never mark implemented/complete); update `.gsd/STATE.md` final state/next step (Phase 5 closed according to verification verdict, deployment availability monitored through 31 Jan 2027 within free tier, no telephony work without separate explicit owner approval and feasibility evidence). Do not change code, dependencies, `.env.example`, routes or core acceptance. AVOID overstating approval, starting B1 implementation, or fabricating provider feasibility/quota claims. Steps: 1) present decision; 2) record owner choice in doc/requirements/state; 3) run guard/docs/hygiene tests.</action>
  <verify>npm test --workspace backend -- b1Guard.test.js docs.test.js hygiene.test.js</verify>
  <done>Owner decision recorded truthfully in feasibility doc, `REQ-BON-03` status/notes, and STATE next step; default remains Deferred; no telephony code/deps/env keys/paid services; guard/docs/hygiene tests pass; core acceptance unaffected.</done>
</task>
## Must-Haves
- [ ] B1 study runs only if Phase 5 verification PASS and every mandatory P0 gate plus Phase 4 closure is evidenced; otherwise B1 is recorded Deferred with unmet gates.
- [ ] The doc-only study covers free-tier telephony/voice feasibility, quotas/trial restrictions, synthetic-only demo, consent/STOP, webhook/auth security, no real PII, no paid service/credentials, effort/risks/unknowns, owner approval requirement, default Deferred recommendation, and never fabricates provider quota facts.
- [ ] Static guard tests prove no telephony/voice/SMS packages, env keys, routes or integration patterns were added; the owner records the final B1 decision with `REQ-BON-03` never marked implemented; B1 never blocks or alters core acceptance.
## Success Criteria
- [ ] All tasks verified passing or owner-recorded; guard/docs/hygiene tests green.
- [ ] No code/dependency/env/paid-service change; no secrets/PII; core Phase 5 status unaffected by B1.
