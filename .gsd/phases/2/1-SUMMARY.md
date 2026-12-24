---
phase: 2
plan: 1
completed_at: 2026-12-24T21:33:05+05:30
duration_minutes: 3
---

# Isolated persistence and access boundary

Both tasks verified. This covers AC7 at the repository and test-router boundary, not production authentication or evaluator routes.

| Task | Commit | Verification |
| --- | --- | --- |
| Disposable Mongo harness | c14396c | `npm test -w backend -- isolation.test.js -t harness` — 3/3 passed |
| Trusted scope | This commit | `npm test -w backend -- isolation.test.js` — 7/7 passed, including the three harness tests |

`backend/test/support/mongo.js` checks the dedicated replica identity before registering models and before cleanup. Real independent clients demonstrated shared visibility, uniqueness, rollback and cleanup after exceptions without dropping a sibling database. `docs/test-storage.md` documents the required local setup. The disposable MongoDB 8.3.2 process on loopback port 37127 (PID 35908 at startup, temporary directory `opencode/reroute-37127-a71e`) remains available for sequential phase tests. Stop and discard that instance after phase testing. No production storage or live TMS calls.

`backend/src/security/scope.js` separates injected identity lookup, role authorization and tenant binding. Trusted worker resolution grants one resource/action. `backend/src/db/scoped.js` accepts only scoped local-ID operations, scalar allowlisted changes and a fixed count pipeline. `backend/test/isolation.test.js` exercises real MongoDB and Supertest, including denial cases, shared local IDs and private field exclusion. The test-only identity map must not be used for production authentication.

## Deviation

Rule 1: Initial full check passed 6/7 because an upsert returned `_id` despite projection. Added an independent result allowlist and reran the unchanged assertions successfully.
