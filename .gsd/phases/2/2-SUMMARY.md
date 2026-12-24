---
phase: 2
plan: 2
completed_at: 2026-12-24T21:37:00+05:30
---

# Wire contracts and local policy

Both tasks completed. Synthetic Vitest checks: 74 passed, 0 failed. Each task commit confirmed with `git log -1 --oneline`.

| Task | Commit | Verification |
|---|---|---|
| Closed operation table | 9179cde | `npm test -w backend -- contracts.test.js` — 40/40, 594 ms |
| Confirmed action validation | 7be4931 | `npm test -w backend -- intent.test.js` — 34/34, 731 ms |

## Changes and integration

- `backend/src/tms/contracts.js`: `encodeRequest(input)` builds relative paths and bodies; `decodeResponse(input, status, json)` checks identity and response shapes, removes timeline detail and reduces payment links to presence. Successful data is still tenant-private. HTTP status must remain available separately for retry classification.
- `backend/src/tms/intent.js`: `validateIntent(input, { pin, paymentMode, now })` checks trusted evidence separately from confirmation. Revalidate before dispatch. On success, pass `operation` and `body` with the authorized `awb` to the encoder. STOP requires its own explicit trigger rather than a second confirmation.
- `backend/test/support/tms.js`, `backend/test/contracts.test.js`, `backend/test/intent.test.js`: independent synthetic wire examples, malformed cases, private field projection, PIN truth table, IST midnight and calendar boundaries.

## Deviations and limits

None. No transport, database or live calls. Strict page counts, timestamps, state values and POST shapes require later controlled integration checks. A valid POST echo does not verify a write; read-back remains required.
