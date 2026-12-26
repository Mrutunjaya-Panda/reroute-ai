# Phase 3 Bonus Evidence (B2 PIN Serviceability & B3 Native Scripts)

- **B2 (`REQ-BON-01`):** Verified via `backend/test/bonus-pin.test.js` and `backend/test/policy-address.test.js` (malformed 5-digit PINs and unserviceable PINs rejected locally before any address write; serviceable PINs require explicit confirmation).
  - *Limitation:* Phase 2 live smoke (`docs/tms-smoke.md`) covered read-only valid-PIN check; no live unserviceable-PIN write attempt was performed.
- **B3 (`REQ-BON-02`):** Verified via `backend/test/bonus-scripts.test.js` and `backend/test/conversation-templates.test.js` using Unicode script assertions (`\p{Script=Devanagari}`, `\p{Script=Tamil}`).
  - [Phase 4 browser evidence](evidence/phase4-browser.md) records `hi.png` and `ta.png`. See [Phase 5 bonus checks](evidence/phase5-bonus.md); owner Run A read-only PIN checks and manual native-script visual review remain pending.
