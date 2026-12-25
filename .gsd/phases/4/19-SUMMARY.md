---
phase: 4
plan: 19
completed_at: 2026-12-25
---

# Browser identity and projections — 2/2

- Task 1 (`aa082f9`): gated browser mounting, separate Mongo sessions, scoped principals, absolute expiry, distributed login reservations and origin/CSRF enforcement. Removed unsafe lab and unbound placeholder operations. `npm test -w backend -- browserAuth.test.js config.test.js`: 36/36. Two actual apps sharing disposable Mongo: anonymous evaluation 401, foreign tenant/CSRF 403, both scope reads 200, sixth concurrent failure 429, expired session 401.
- Task 2 (this commit): strict chat input and synthetic aliases, masked customer/operator DTOs, owner checks and official-mode evaluator isolation. `npm test -w backend -- projections.test.js browserRuntime.test.js eval-contract.test.js`: 6/6. Foreign history 404, injected evidence 400 before dispatch, evaluator 200 without cookies. Additional privacy/runtime/isolation/lifecycle filters 20/20 (one repeated browserRuntime test). No live access or build.

## Integration

Plan 20: enable demo bootstrap only with validated config. `runtime.chat.start/message/history` receive `{ ownerHash, conversationId, ... }`; verify assignment before work and return a full view row with matching ownerHash and internal conversationId. Resolve synthetic address serviceability server-side. Route test uses synthetic facades, not external work.

Plan 21: add operations and validated aggregate behind `res.locals.services` in ops.js; use `browserText` for operator sends and scoped `opaqueAlias`/`operatorView`. Plan 22: browser mutations require same-origin JSON and X-CSRF-Token; `/api/ops/tenant` accepts `{tenant}` from session `tenants` and rotates token. Free-text filters are conservative heuristics, not universal PII detection. No scope deviations.
