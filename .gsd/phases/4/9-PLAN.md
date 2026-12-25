---
phase: 4
plan: 9
wave: 3
depends_on: [6]
gap_closure: false
autonomous: true
files_modified: [frontend/src/api.js, frontend/src/useLive.js, frontend/src/App.jsx, frontend/src/OperatorGate.jsx, e2e/session.spec.js]
must_haves:
  truths: [Protected console, Freshness without mutation replay]
  artifacts: [frontend/src/useLive.js, frontend/src/OperatorGate.jsx]
---
# Plan 4.9: Secure browser shell
## Objective
REQ-OPS-01/04, REQ-AUTH-01/06: make sign-in and refreshing reliable on slow connections.
## Context
1-PLAN.md rules, UI-SPEC.md, backend/src/routes/session.js, e2e/server.js. Use synthetic Playwright network fixtures here; require real integration in 13.
## Tasks
<task type="auto">
<name>Gate console and isolate browser clients</name>
<files>frontend/src/api.js, frontend/src/App.jsx, frontend/src/OperatorGate.jsx, e2e/session.spec.js</files>
<action>Route /ops through bootstrap before any protected render/fetch. Build accessible labeled login, submitting, throttle, failure, expiry, logout and authorized tenant switch where applicable. Same-origin clients with separate in-memory CSRF headers, no persistent data, no raw error echo. Clear credentials immediately and protected state on identity loss/change. Test failed/successful login, missing token and logout/back.</action>
<verify>npm run test:e2e -- session.spec.js</verify>
<done>Denied user sees only login, successful session reaches guarded shell, logout removes protected content.</done>
</task>
<task type="auto">
<name>Implement revision-aware polling</name>
<files>frontend/src/useLive.js, frontend/src/api.js, frontend/src/OperatorGate.jsx, e2e/session.spec.js</files>
<action>Use hook for session freshness and reusable local reads: active chat/case 3s, queue/metrics 10s, immediate mutation/focus refresh, abort on unmount or key change, no overlaps, reject stale responses, bounded backoff. Keep last good view and timestamp with reconnect/manual refresh except authorization loss. Never auto-retry writes. Use browser clock and delayed responses to test focus, expiry, offline and stale races.</action>
<verify>npm run test:e2e -- session.spec.js</verify>
<done>At most one pending read per resource, no stale rollback, one POST on ambiguous failure.</done>
</task>
## Must-Haves
- [ ] Recovery controls keyboard accessible and state kept in memory only.
## Success Criteria
- [ ] Browser tests demonstrate gate and refresh behavior.
