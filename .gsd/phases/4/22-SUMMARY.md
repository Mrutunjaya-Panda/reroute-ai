---
phase: 4
plan: 22
completed_at: 2026-12-25
status: partial-owner-live-pending
---

# 4.22 — Offline gate and evidence complete; owner live sandbox gate pending

1. **Task 1 — confirmed `15509aa`:** browser config/runtime and durable one-shot transport fence, `liveGuard` and `platformSecurity` tests, loopback server clock/effect counter and four additional browser specs. Focused `liveGuard.test.js platformSecurity.test.js` 3/3 in 6.11 s; including dispatch/browserAuth/eval-contract 25/25 in 17.45 s. Negative controls caught 3/3; zero observed backend leaks. Exactly one simulated POST through races, timeout and restart.

2. **Task 2 — consolidated offline gate (2026-12-25):**
   - Production build `npm run build`: Vite 8.4.5, 21 modules transformed, built in 235 ms.
   - Full backend `npm test --workspace backend`: **67/67 files, 399/399 tests passed**, no skips (synthetic fixtures, disposable `rerouteTest` replica set).
   - Full browser `node node_modules/@playwright/test/cli.js test`: **13/13 passed (1.2 m)**; polling samples active 2387–2428 ms, queue 8592 ms, metrics 8745 ms, takeover 38.7 s; no extra messages after ticks. These are local aligned samples, not worst-case live latency.
   - Earlier failures fixed without weakening controls: `backend/test/boundaries.test.js` now has exact reviewed exceptions plus preserved/added negative controls (focused 18/18); `e2e/isolation.spec.js` scans API response bodies inside the route before `fulfill`; `e2e/server.js`/`fixture.js` reset loopback synthetic state before each test. `git grep -n "fixture/reset"` returns only the two `e2e/` harness files; production `createApp` has no reset route.
   - Sanitized evidence consolidated in `docs/evidence/phase4-regression.md`, `phase4-browser.md` (21 fresh screenshots under gitignored `.local-verification/screenshots/playwright/`), `phase4-index.md` (20 requirement proof links), `phase4-owner.md`, `docs/phase4-platform.md`, `README.md`, `docs/runbook.md`, `docs/AI_USAGE_LOG.md`, `.env.example` and `backend/test/hygiene.test.js`.
   - Post-doc focused `config.test.js browserAuth.test.js hygiene.test.js`: 4 files, 55/55 passed in 5.50 s; `git diff --check` no whitespace errors; index link/ID check found 20 unique requirements and 0 missing local links.

3. **Task 3 — owner live sandbox smoke: PENDING.** The human owner directed that it not be self-certified or fabricated, that offline evidence be preserved without rerunning, and that the owner-only live check be recorded as pending and carried into Phase 5 final end-to-end deployment verification. Minimum one-command owner instructions (private ignored env file + `node --env-file=.env.phase4-owner backend/src/server.js` behind approved HTTPS proxy) are in `docs/evidence/phase4-owner.md`; no owner acceptance is claimed and no full Phase 4 PASS is asserted.

## Deviations and limits

- Loopback browser evidence and offline timing are not live HTTPS proxy, real-sandbox or worst-case latency evidence. Visual inspection covered representative current captures; automated assertions cover all 13 tests. Mandatory owner live smoke (cookie/CSRF/throttle/tenant denial, incognito matrix, two-tab takeover/reply, one synthetic reattempt against independent read-back, window closure and no leaks) remains pending for Phase 5.
- Verification was recorded in `.gsd/phases/4/VERIFICATION.md` as **inline-degraded PARTIAL** after the `gsd-verifier` subagent hit a free-usage-limit refusal; 11/12 roadmap criteria pass on preserved offline evidence, the live sandbox criterion is pending, and the independence requirement is explicitly unmet. Validated closure changes are committed/pushed once with the pending checkpoint preserved.
