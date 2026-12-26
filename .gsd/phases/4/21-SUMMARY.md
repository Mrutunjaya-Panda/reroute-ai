---
phase: 4
plan: 21
completed_at: 2026-12-25
---

# Live views and measurements

3/3 task commits confirmed locally. Phase acceptance remains with Plan 22 and independent verification.

| Task | Commit | Results |
|---|---|---|
| Scoped operations | 12bbcdc | Deadline queue, filtered inbox, durable runner timestamps, scoped evidence, takeover and deduplicated operator messages. Shared synthetic runtime fixture extracted without removing chat assertions. |
| Measurements | d907871 | IST attempt cohorts, verified-recovery proxy, scoped usage store and optional dated prices. Authenticated strictly validated public aggregate, replayed offline through the engine/scorer. |
| Browser journeys | c5b1a78 | Landing, multilingual customer and gated operations screens, revision-aware reads, responsive composer, evidence, metrics and evaluation. Pinned Playwright with loopback SPA/API, disposable Mongo and synthetic transport. |

## Focused verification

- `npm test -w backend -- operations.test.js opsApi.test.js handoff.test.js`: 3/3. HTTP assertions included anonymous 401, foreign 404, unowned reply 409, takeover/reply 200 and duplicate reply creating one revision. Related chat, timeline, evidence, runner, projection, privacy, pool and recovery checks: 33/33.
- `npm test -w backend -- metrics.test.js cost.test.js report.test.js`: 3/3. INR 10.79 total and 5.40 per recovery example. Public synthetic replay measured 2/2 outcomes over three turns; no pilot or hybrid claim. Additional ops API, NLU, evaluator contract and replay: 8/8. Combined 47 passing test executions across these four commands, 46 distinct tests.
- `npm run test:e2e -- --list`: frontend build succeeded, 8 tests in 6 files. All eight passed across focused runs, **not** one consolidated pass. Landing widths, session, cost and evaluation passed in initial run. Two-tab takeover and human replies passed after gating hidden scenario controls. Final `npm run test:e2e -- chat.spec.js` passed 1/1 in 7.7s, including Hindi/Tamil, offline draft, restart, serviceable PIN and STOP. Reviewed mobile Tamil transcript and visible focused composer under `.local-verification/screenshots/playwright/` before discovery rerun. Regenerate screenshots there in Plan 22; Playwright cleans its output directory.

## Deviations and limits

1. Rule 3: Windows CLI shim failed under workspace path. Use Node CLI directly, cached pinned package and installed Chrome. After a denied external screenshot read, resumed only with owner-authorized workspace capture path.
2. Rule 1: fixed overlapping dialog locators, exact PIN button selection and missing synthetic PIN contract field; sandbox-only exact native phrase adapter preserves original transcript.

Reads fail closed beyond the 500-record bounded working set. Usage persistence is best effort off the response path; coverage reflects recorded attempts only. Report safety count covers duplicate writes only. No guarantee of general native language understanding. Broader private-role, delayed response, expiry, conflicting evidence and accessibility matrix, consolidated regression, screenshot acceptance and owner gate remain for Plan 22. No live integrations, production storage, push or publication. Next: parent continues `/execute 4 --gaps-only` with Plan 22.
