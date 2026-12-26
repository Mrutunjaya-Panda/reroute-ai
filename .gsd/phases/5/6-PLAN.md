---
phase: 5
plan: 6
wave: 2
depends_on: [2]
gap_closure: false
autonomous: true
---
# Plan 5.6: B2 PIN correction E2E and B3 native-script evidence closure
## Objective
Close the B2 and B3 evidence gaps with a dedicated browser E2E proof that an unserviceable sample PIN is rejected with zero carrier writes while the serviceable sample PIN proceeds only after confirmation and one verified write, plus expanded native-script template coverage and updated sanitized bonus evidence that leaves owner-only live PIN and visual review honestly pending.
## Context
- `.gsd/SPEC.md` §7.2 B2/B3, §9.6; `.gsd/DECISIONS.md` Phase 5 priorities
- `.gsd/REQUIREMENTS.md` `REQ-BON-01`, `REQ-BON-02`
- `.gsd/phases/5/RESEARCH.md` §1.6, §5 (B2/B3)
- `e2e/chat.spec.js`, `e2e/judge.spec.js`, `e2e/fixture.js`, `e2e/server.js`, `frontend/src/pages/Chat.jsx`
- `backend/test/bonus-scripts.test.js`, `backend/test/bonus-pin.test.js`, `backend/src/conversation/templates.js`
- `docs/phase3-bonus-evidence.md`, `docs/evidence/phase4-browser.md`, `docs/evidence/phase5-owner.md` (from plan 5.3)
## Tasks
<task type="auto">
  <name>Add B2 PIN serviceability correction E2E with zero-write and verified-write assertions</name>
  <files>e2e/bonus.spec.js</files>
  <action>Create `e2e/bonus.spec.js` using the existing `./fixture` (`test, expect, fits`, request fixture) against the loopback harness (which treats only `560001` as serviceable and `600001` as unserviceable, and maps `sample-a` to `560001` and `sample-b` to `600001`). Flow: set mobile viewport (360px), open `/chat`, click `Address needs a check`; read current write count from `GET /fixture/count`. Click `Sample PIN B` (`sample-b`): assert unserviceable PIN feedback is visible (`Sample PIN · UNSERVICEABLE` and/or the policy rejection text containing `unserviceable_pin`) and assert `/fixture/count` is still the starting count (no address write, no failed write). Click `Sample PIN A` (`sample-a`): assert `Sample PIN · SERVICEABLE` and the confirmation prompt (`Please confirm:` / `Test City 560001` summary) are visible while `/fixture/count` is still unchanged before confirmation. Click the exact confirmation button `Yes`: assert the verified read-back message `/Carrier read-back verified/` appears, assert the count is now exactly starting count + 1, and assert `fits(page)` at 360px. Keep the flow deterministic and independent of the existing `e2e/chat.spec.js` scenario order; do not change `e2e/chat.spec.js` behavior (its `Sample PIN · SERVICEABLE` assertion must remain green). AVOID using real PII/PINs outside the synthetic sample set, AVOID mocking UI state or bypassing the real API/TMS path, and AVOID accepting any write on the unserviceable attempt. Steps: 1) write the spec with count assertions; 2) run it alongside `chat.spec.js`.</action>
  <verify>npm run test:e2e -- bonus.spec.js chat.spec.js</verify>
  <done>Playwright B2 spec passes: unserviceable sample PIN shows feedback with zero carrier writes; serviceable sample PIN requires confirmation; confirming yields verified read-back and exactly one write; existing chat spec remains green.</done>
</task>
<task type="auto">
  <name>Expand B3 native-script template assertions and refresh sanitized bonus evidence</name>
  <files>backend/test/bonus-scripts.test.js, docs/evidence/phase5-bonus.md, docs/phase3-bonus-evidence.md</files>
  <action>Extend `backend/test/bonus-scripts.test.js` using `TEMPLATE_KEYS` and `renderTemplate` from `backend/src/conversation/templates.js`: cover all template keys across `en`, `hinglish`, `hi`, `ta`, supplying valid placeholder values parsed from each template (e.g. synthetic `field`, `reason`, `summary`, `date`, `slot`) and asserting rendered output is non-empty, contains no unresolved `{placeholder}` tokens, has no forbidden secret/PII markers, and that representative greeting, policy/confirmation, confirmation-ask/repeat, status/error, exit/STOP, clarification/off-topic/abuse templates are all covered. Assert native Devanagari (`\p{Script=Devanagari}`) and Tamil (`\p{Script=Tamil}`) scripts across all `hi`/`ta` template renderings (not only the previous five keys), while keeping `en`/`hinglish` assertions. Create `docs/evidence/phase5-bonus.md` as sanitized B2/B3 evidence: B2 automated unit/E2E evidence links (`backend/test/bonus-pin.test.js`, `backend/test/policy-address.test.js`, `e2e/bonus.spec.js`) and explicitly PENDING owner Run A live read-only `GET /v1/pincodes/{pincode}` checks in the existing authorized sandbox (no address writes/new tenants); B3 automated template coverage + links to Phase 4 browser evidence (`docs/evidence/phase4-browser.md`, representative Hindi/Tamil screenshots recorded there) and a manual visual review checklist for greeting/policy/confirmation/error/exit flows across en/hinglish/hi/ta, explicitly PENDING owner Run A visual review (do not claim live visual verification until owner records it). Update `docs/phase3-bonus-evidence.md`: remove the stale `pending Plan 3.16` wording, link the Phase 4 `hi.png`/`ta.png` evidence and `docs/evidence/phase5-bonus.md`, and state owner Run A read-only PIN checks and manual native-script visual review remain pending. AVOID claiming owner checks or live PIN sandbox checks are complete; AVOID adding real PII, secrets, raw transcripts or fabricated test output. Steps: 1) expand template test; 2) write/refresh sanitized bonus evidence docs; 3) run focused backend tests.</action>
  <verify>npm test --workspace backend -- bonus-scripts.test.js bonus-pin.test.js policy-address.test.js</verify>
  <done>All template keys render validly in en/hinglish/hi/ta with native Devanagari/Tamil assertions; Phase 5 bonus evidence lists B2/B3 automated evidence and honest PENDING owner Run A items; Phase 3 bonus doc has no stale Plan 3.16 claim and links real evidence; tests pass.</done>
</task>
## Must-Haves
- [ ] B2 has dedicated browser E2E proof: unserviceable PIN rejected with zero address writes, serviceable PIN requires confirmation, confirming yields verified read-back and exactly one write.
- [ ] B3 template tests cover greeting/policy/confirmation/error/exit flows across all four languages with native Devanagari/Tamil assertions, and sanitized bonus docs link real evidence without stale pending wording.
- [ ] Live read-only PIN serviceability checks and manual native-script visual review remain honestly PENDING for owner Run A, with no fabricated completion or new PII.
## Success Criteria
- [ ] All tasks verified passing; targeted Playwright and backend tests green.
- [ ] Bonus evidence is sanitized, accurate, and explicitly distinguishes automated evidence from pending owner checks.
