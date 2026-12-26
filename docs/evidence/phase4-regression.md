# Phase 4 Offline Regression and Build Evidence

- **Recorded:** 2026-12-25 (IST), repository root.
- **Runtime:** Node.js v22.23.1, npm, local disposable single-member replica set `rerouteTest` at `127.0.0.1:37127`; synthetic fixtures and injected transports only.
- **Tree verified:** HEAD `15509aa` plus the reviewed uncommitted Phase 4 closure changes (`backend/test/boundaries.test.js`, `e2e/server.js`, `e2e/fixture.js`, `e2e/isolation.spec.js`, documentation/env hygiene updates). No live TMS, Gemini, Render, Atlas production or pilot data was used.

## Commands and results

| Gate | Command | Result |
|---|---|---|
| Production build | `npm run build` | PASS — `vite v8.4.5`, 21 modules transformed, `dist/index.html` 0.46 kB, CSS 12.01 kB (gzip 3.86 kB), JS 241.47 kB (gzip 76.37 kB), built in 235 ms |
| Backend regression | `npm test --workspace backend` | PASS — **67/67 test files, 399/399 tests** passed, no skips/failures, command exited 0 |
| Browser regression | `node node_modules/@playwright/test/cli.js test` | PASS — **13/13 tests** passed in 1.2 m (reused the production bundle; see [browser evidence](phase4-browser.md)) |

`npm test --workspace backend` was run after the production build so the workspace test script did not rebuild; the Playwright CLI was run directly for the same reason. This is one consolidated offline gate after the corrective fixes.

## Fixes validated by this gate

- Earlier full backend runs were **394/396** (66/67 files). The two failures were in `backend/test/boundaries.test.js`, which flagged the newly reviewed Phase 4 storage/transport sites. The test now lists exact reviewed exceptions (runtime, browser limits/services, conversations/demoPool/operations/usage, demo liveGuard/replenish, browser security) with negative controls preserved and additional unscoped-write/rogue-runtime checks; focused run **18/18**. No production source was changed to satisfy the audit.
- Earlier browser runs were **11/13**. The isolation spec now scans API response bodies inside the route handler before `route.fulfill` (positive control `planted-probe` still detected; `violations` must be 0). The loopback harness resets shared synthetic state before each test via `POST /fixture/reset`; takeover now observes active/queue/metrics changes and no late sends after the window. Shared-state subset passed **5/5** before the full run above.
- `/fixture/reset` is test-only: `git grep -n "fixture/reset"` finds it only in `e2e/fixture.js` and `e2e/server.js`. `e2e/server.js` is Playwright `globalSetup`/loopback HTTP harness code and is not imported by `backend/src/app.js` or any production route; production `createApp` has no such route.
- No assertions, tenant boundaries, rate limits or evaluator contracts were weakened.

## Post-documentation focused check

After updating `.env.example` (Phase 4 placeholders/blank flags), `backend/test/hygiene.test.js` (exact expected keys), README, runbook, platform note and Phase 4 evidence:

- `npm test --workspace backend -- config.test.js browserAuth.test.js hygiene.test.js` → **4 files, 55/55 tests passed** in 5.50 s (Vitest also ran `tmsConfig.test.js`), no skips.
- `git diff --check` → no whitespace errors (only line-ending normalization warnings).
- These focused checks confirm the documented names/ranges and placeholder-only env example without rerunning the already-green 399-test or 13-test suites.

## Limitations

- This evidence is offline/local only. The mandatory owner-controlled live sandbox smoke is **pending** and is not replaced by loopback tests; see [owner gate](phase4-owner.md).
- The full browser run used the local loopback harness, not a live HTTPS proxy/Render instance.
