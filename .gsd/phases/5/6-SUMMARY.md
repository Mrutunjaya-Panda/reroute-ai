---
phase: 5
plan: 6
completed_at: 2026-12-26
---
# B2 and B3 — 2/2 offline tasks complete

1. `5f4f184` — Reused `e2e/bonus.spec.js` unchanged. Supersedes `6-BLOCKED.md`: rejection and correction each left writes unchanged, then confirmation produced verified read-back and exactly one write at 360px.
2. `314ad0a` — `backend/test/bonus-scripts.test.js` covers 23 keys in four languages. Updated `docs/phase3-bonus-evidence.md` and added `docs/evidence/phase5-bonus.md` with pending owner checklist.

## Rule 1 deviations
- Immediate history refresh lost the transient rejected PIN state while dynamic messages were masked. `backend/src/browser/projections.js` now recognizes the exact latest assistant rejection as a status and allows only the exact synthetic assistant confirmation among address summaries. `backend/test/projections.test.js` checks role and altered PIN masking. Input privacy and serviceability rules unchanged.
- First resumed Playwright run reached confirmation but returned uncertain: `backend/test/support/browser.js` modeled every write as a reattempt. Added address read-back from posted fields and the matching timeline event. Production verifier unchanged.

## Verification
- `npm test --workspace backend -- projections.test.js`: 4/4.
- `npm run test:e2e -- bonus.spec.js chat.spec.js`: build 240 ms, 2/2 passed in 9.9 s after fixture fix.
- `npm test --workspace backend -- bonus-scripts.test.js bonus-pin.test.js policy-address.test.js`: 28/28 across 3 files.

Both commits confirmed by git log. Synthetic offline only. Owner Run A live read-only PIN checks and visual review remain pending.
