---
phase: 4
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/package.json, package-lock.json, backend/src/config/browser.js, backend/src/config/index.js, backend/src/security/browser.js, backend/src/routes/session.js, backend/test/browserAuth.test.js]
must_haves:
  truths: [Independent browser identities, Fail-closed profiles]
  artifacts: [backend/src/routes/session.js]
---
# Plan 4.1: Browser identity boundary
## Objective
REQ-AUTH-01/02/06: establish isolated customer and operator sessions without touching evaluator requests.
## Context
.gsd/SPEC.md §9.3, .gsd/DECISIONS.md D-005/007 and Phase 4, .gsd/RESEARCH.md §6.1, backend/src/security/scope.js, docs/test-storage.md. Phase rules for all plans: only after execution approval; sequential wave order, PowerShell root commands separately, disposable withMongo only, synthetic fixtures and injected transports, no pilot/secret files, deployments or live calls. Record sanitized evidence per task; follow AGENTS.md commit gates. Only 17 permits an owner-run live check.
## Tasks
<task type="auto">
<name>Configure separate persistent sessions</name>
<files>backend/package.json, package-lock.json, backend/src/config/browser.js, backend/src/config/index.js, backend/test/browserAuth.test.js</files>
<action>Pin compatible express-session, connect-mongo and csrf-sync; validate explicit browser enablement, distinct env-only signing material, non-overlapping demo/private logins with strong password hashes, private tenant ACL, bounded expiry, pool and abuse settings. Fail closed on incomplete enabled config without echo; disabled baseline still starts. Test missing, invalid and valid configurations.</action>
<verify>npm test -w backend -- browserAuth.test.js config.test.js</verify>
<done>Invalid enabled combinations rejected; no change required to evaluator-only setup.</done>
</task>
<task type="auto">
<name>Build session and CSRF middleware</name>
<files>backend/src/security/browser.js, backend/test/browserAuth.test.js</files>
<action>Use existing Mongoose client, separate Mongo stores, signed path-scoped HttpOnly SameSite=Lax cookies Secure in production; nonrolling, logical absolute operator expiry 8h despite polls, TTL cleanup. Hash anonymous owner reference. Supply no-store GET session/bootstrap and synchronizer header checks on all browser mutations including login/logout, same-origin checks and bounded JSON. Test real stores, proxy HTTPS, tamper, expiry and missing/wrong/cross-session tokens.</action>
<verify>npm test -w backend -- browserAuth.test.js</verify>
<done>Valid pair accepted; invalid pairs rejected before mutation; expiry independent of TTL deletion.</done>
</task>
<task type="auto">
<name>Authenticate and rotate operator identity</name>
<files>backend/src/routes/session.js, backend/src/security/browser.js, backend/test/browserAuth.test.js</files>
<action>Implement session/login/logout for /api/ops, constant-work password verification, generic failures, atomic Mongo throttles separately by keyed account and trusted IP (5 failures/15 min; bound concurrent attempts). Regenerate ID and token on success, destroy and clear on logout. Resolve principal/active tenant only from trusted config and demo registration; private selection limited to ACL via opaque aliases. Test both profiles, stale IDs, clock reset, session survival in /api/chat and ACL tampering.</action>
<verify>npm test -w backend -- browserAuth.test.js</verify>
<done>Sixth attempt throttled across instances, old cookies unusable, customer unchanged.</done>
</task>
## Must-Haves
- [ ] Session fixation, CSRF and privilege escalation cases denied.
## Success Criteria
- [ ] All focused checks green with no secret output.
