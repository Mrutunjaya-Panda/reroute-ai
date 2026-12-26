# Phase 4 Evidence Index and Verification Handoff

- **Prepared:** 2026-12-25 (IST)
- **Implementation:** Phase 4 — Customer Experience and Operations Platform on the shared ReRoute AI engine.
- **Verified tree:** HEAD `15509aa` plus the uncommitted closure fixes and documentation described in the evidence files. Verification is recorded in [`.gsd/phases/4/VERIFICATION.md`](../../.gsd/phases/4/VERIFICATION.md) as **inline-degraded PARTIAL** (the independent subagent could not run due a free-usage-limit refusal; the independence gap is retained).
- **Overall limit:** Offline/local gates are green, but the mandatory **owner-only live sandbox smoke is PENDING**. This index does not claim a full Phase 4 PASS and the verification independence requirement remains unmet. The pending gate is carried into Phase 5 final deployment verification.

## Consolidated offline gate

- [Regression and build evidence](phase4-regression.md): production build PASS (Vite 235 ms); backend **399/399** in 67 files; Playwright **13/13** in 1.2 m; loopback `/fixture/reset` is test-only; security assertions preserved.
- [Browser evidence](phase4-browser.md): test-by-test timings, polling samples, 21 sanitized screenshots, representative visual review and limitations.
- [Owner gate — PENDING](phase4-owner.md): minimum single-command owner-only live sandbox instructions and blank result record.
- [Platform, setup, operations and metrics notes](../phase4-platform.md); [operational runbook](../runbook.md); [AI usage log](../AI_USAGE_LOG.md).
- Static proof of test-only reset: `git grep -n "fixture/reset"` returns only `e2e/fixture.js` and `e2e/server.js`; production `backend/src/app.js` does not mount it.

## Requirement-to-proof map (20 requirements)

Each row links to the evidence available now. “Offline verified; owner live pending” means automated/local evidence passed, but the mandatory live owner check in `phase4-owner.md` is not yet recorded.

| Requirement | Proof and file references | Status |
|---|---|---|
| `REQ-AUTH-01` | `backend/test/browserAuth.test.js`, `backend/test/platformSecurity.test.js`, `e2e/session.spec.js`, `e2e/console.spec.js`; [regression](phase4-regression.md), [browser](phase4-browser.md), [platform](../phase4-platform.md) (cookie flags/expiry/regeneration/logout in code and tests) | Offline verified; live HTTPS proxy cookie smoke pending |
| `REQ-AUTH-02` | `backend/test/platformSecurity.test.js`, `backend/test/opsApi.test.js`, `e2e/console.spec.js`, `e2e/session.spec.js`; [platform](../phase4-platform.md) (server-derived roles/tenant ACL, demo/private separation) | Offline verified; owner live pending |
| `REQ-AUTH-06` | `backend/test/browserAuth.test.js`, `backend/test/chatApi.test.js`, `backend/test/platformSecurity.test.js`, `e2e/session.spec.js`; [platform](../phase4-platform.md) (CSRF, Origin/JSON, 5/15 min throttle, public limits, evaluator exemption) | Offline verified |
| `REQ-CHAT-01` | `backend/test/chatApi.test.js`, `backend/test/browserRuntime.test.js`, `backend/test/demoPool.test.js`, `e2e/chat.spec.js`, `e2e/isolation.spec.js`; [browser](phase4-browser.md) | Offline verified; incognito live pending |
| `REQ-CHAT-02` | `backend/test/chatApi.test.js`, `backend/test/browserRuntime.test.js`, `e2e/judge.spec.js`, `e2e/chat.spec.js`; [platform](../phase4-platform.md), [browser](phase4-browser.md) | Offline verified |
| `REQ-CHAT-03` | `backend/test/demoPool.test.js`, `backend/test/demoMaintenance.test.js`, `backend/test/races.test.js`, `backend/test/liveGuard.test.js`, `backend/test/platformSecurity.test.js`; [platform](../phase4-platform.md) | Offline verified (live inventory smoke pending) |
| `REQ-CHAT-04` | `e2e/chat.spec.js`, `e2e/accessibility.spec.js`, `e2e/landing.spec.js`; [browser](phase4-browser.md) screenshots and timings; [platform](../phase4-platform.md) | Offline verified; representative visual review only (see limitation) |
| `REQ-CHAT-05` | `backend/test/browserAuth.test.js`, `backend/test/chatApi.test.js`, `backend/test/platformSecurity.test.js`, `e2e/isolation.spec.js`; [platform](../phase4-platform.md) (pool caps, expiry, owner/IP limits) | Offline verified |
| `REQ-CHAT-06` | `backend/test/liveGuard.test.js`, `backend/test/dispatch.test.js`, `backend/test/browserRuntime.test.js`, `backend/test/platformSecurity.test.js`, `backend/test/eval-contract.test.js`, `e2e/console.spec.js`, `e2e/takeover.spec.js`, `e2e/judge.spec.js`; [platform](../phase4-platform.md) | Offline verified; live sandbox write-back pending |
| `REQ-OPS-01` | `backend/test/opsApi.test.js`, `backend/test/platformSecurity.test.js`, `e2e/landing.spec.js`, `e2e/session.spec.js`, `e2e/console.spec.js`; [browser](phase4-browser.md) | Offline verified |
| `REQ-OPS-02` | `backend/test/opsApi.test.js`, `backend/test/operations.test.js`, `backend/test/projections.test.js`, `e2e/console.spec.js`, `e2e/takeover.spec.js`; [platform](../phase4-platform.md) | Offline verified |
| `REQ-OPS-03` | `backend/test/operations.test.js`, `backend/test/opsApi.test.js`, `backend/test/chatApi.test.js`, `e2e/console.spec.js`, `e2e/takeover.spec.js` | Offline verified |
| `REQ-OPS-04` | `backend/test/opsApi.test.js`, `backend/test/browserRuntime.test.js`, `e2e/console.spec.js`, `e2e/takeover.spec.js`; polling samples in [browser](phase4-browser.md) | Offline verified (local timed samples, not worst-case live) |
| `REQ-OPS-05` | `backend/test/operations.test.js`, `backend/test/jobs.test.js`, `backend/test/runner.test.js`, `backend/test/sync.test.js`, `backend/test/recovery.test.js`, `backend/test/opsApi.test.js`; [platform](../phase4-platform.md) | Offline verified |
| `REQ-OPS-06` | `backend/test/report.test.js`, `backend/test/opsApi.test.js`, `e2e/report.spec.js`, `e2e/accessibility.spec.js`; `backend/eval/public-summary.json`; [platform](../phase4-platform.md) | Offline verified (offline replay report provenance only) |
| `REQ-ANA-01` | `backend/test/metrics.test.js`, `backend/test/operations.test.js`, `e2e/accessibility.spec.js`; [platform](../phase4-platform.md) metric formulas/denominators/proxy labels | Offline verified |
| `REQ-ANA-02` | `backend/test/cost.test.js`, `backend/test/metrics.test.js`, `e2e/cost.spec.js`, `e2e/accessibility.spec.js`; [platform](../phase4-platform.md) (unavailable cost is not zero) | Offline verified |
| `REQ-SAFE-05` | `backend/test/privacy.test.js`, `backend/test/isolation.test.js`, `backend/test/browserAuth.test.js`, `backend/test/platformSecurity.test.js`, `backend/test/boundaries.test.js`, `e2e/isolation.spec.js`; [browser](phase4-browser.md) | Offline verified; live leak check pending |
| `REQ-EVAL-05` | `backend/test/eval-contract.test.js`, `backend/test/chatApi.test.js`, `backend/test/opsApi.test.js`, `backend/test/browserAuth.test.js`, `backend/test/demoPool.test.js`, all 13 e2e specs; [regression](phase4-regression.md), [browser](phase4-browser.md) | Offline verified; live evaluator/e2e pending |
| `REQ-ENG-05` | `e2e/accessibility.spec.js`, `e2e/landing.spec.js`, `e2e/chat.spec.js`, `e2e/console.spec.js`, full build/regression/browser evidence; [platform](../phase4-platform.md) | Offline verified with visual-review limitation noted |

## Pending closure

1. Owner executes the bounded live sandbox check in [owner gate](phase4-owner.md) and records sanitized results (or carries it to Phase 5 as explicitly designated).
2. Verification was recorded in `.gsd/phases/4/VERIFICATION.md` as **inline-degraded PARTIAL** after the `gsd-verifier` subagent hit a free-usage-limit refusal; 11/12 roadmap criteria pass on preserved offline evidence, the real sandbox write/read-back is pending, and the independence requirement is explicitly unmet.
3. Commit and push only validated Phase 4 changes; preserve the pending checkpoint in `.gsd/STATE.md` and roadmap traceability. Do not start Phase 5 automatically.
