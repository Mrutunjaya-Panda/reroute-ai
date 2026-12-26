# Plan 5.9 Summary — Regenerate public summary and G1 evaluation evidence

**Status:** Complete (offline)
**Commits:** `70bbb1f`, `7bb8300`
**Execution mode:** Inline fallback.

## Delivered
- Regenerated `backend/eval/public-summary.json` with the real public deterministic CLI on the expanded 22-conversation / 37-turn sanitized corpus (19/22 outcome accuracy; zero privacy attempts/bypasses; `NO_MODEL`/`LOCAL_TMS`; actual charge ₹0; paid equivalent N/A; verified recovery proxy 4; no raw utterances/IDs).
- Created `docs/evidence/phase5-evaluation.md` with measured public aggregates, slices, failure categories, cost/proxy-vs-actual-rescue caveats, zero-Gemini official privacy policy, honest PENDING/N/A official 300 and public hybrid sections, reproducible commands and limitations.
- Added `backend/test/evaluationEvidence.test.js` enforcing strict schema validity, measured summary-document consistency, privacy zeros, pending-or-merged honesty, no raw fixture leakage and no sensitive markers.

## Verification
- Task 1: `node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out backend/eval/public-summary.json` → `{"ok":true}`; `npm test --workspace backend -- report.test.js replay.test.js opsApi.test.js` → 4 files, 7 tests passed.
- Task 2: `npm test --workspace backend -- evaluationEvidence.test.js report.test.js replay.test.js` → 4 files, 10 tests passed.

## Deviations / limitations
- No measured values hand-edited. Official 300 deterministic replay and optional public hybrid remain pending owner Run D / later approval; public metrics are synthetic offline evidence, not pilot or live latency proof.
