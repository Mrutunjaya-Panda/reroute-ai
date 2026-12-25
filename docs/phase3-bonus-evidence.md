# Phase 3 Bonus Evidence (B2 PIN Serviceability & B3 Native Scripts)

- **B2 (`REQ-BON-01`):** Verified via `backend/test/bonus-pin.test.js` and `backend/test/policy-address.test.js` (malformed 5-digit PINs and unserviceable PINs rejected locally before any address write; serviceable PINs require explicit confirmation).
  - *Limitation:* Phase 2 live smoke (`docs/tms-smoke.md`) covered read-only valid-PIN check; no live unserviceable-PIN write attempt was performed.
- **B3 (`REQ-BON-02`):** Verified via `backend/test/bonus-scripts.test.js` and `backend/test/conversation-templates.test.js` using Unicode script assertions (`\p{Script=Devanagari}`, `\p{Script=Tamil}`).
  - *Limitation:* Automated script assertions only; manual native-script visual review is pending Plan 3.16.
