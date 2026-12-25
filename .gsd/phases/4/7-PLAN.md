---
phase: 4
plan: 7
wave: 3
depends_on: [4, 5]
gap_closure: false
autonomous: true
files_modified: [backend/src/runtime.js, backend/src/server.js, backend/src/app.js, backend/src/browser/services.js, backend/src/routes/browser.js, backend/test/browserRuntime.test.js]
must_haves:
  truths: [Browser-only middleware, Scoped runtime bindings]
  artifacts: [backend/src/routes/browser.js]
---
# Plan 4.7: Runtime and route boundaries
## Objective
REQ-AUTH-02/06, REQ-CHAT-06, REQ-OPS-03/05: bind real scoped services without changing evaluator contracts.
## Context
1-PLAN.md rules, .gsd/DECISIONS.md Phase 4, backend/src/security/scope.js, backend/src/routes/eval.js, docs/evaluator-contract.md.
## Tasks
<task type="auto">
<name>Bind trusted runtime capabilities</name>
<files>backend/src/runtime.js, backend/src/browser/services.js, backend/src/server.js, backend/test/browserRuntime.test.js</files>
<action>Wire validated browser config, shared client, authentication callback and explicit bootstrapDemo for enabled pre-provisioned tenant. Bind only authorized facades, grant separate conversation/jobs scopes, register real handoff (replace no-op), health recorder, inventory sync/maintenance and recovery. Preserve disabled mode, startup/readiness and teardown. Restrict evaluator resolve to official non-demo, reject demo key before quota use. Test with disposable runtime, injected transport, worker ticks and restart.</action>
<verify>npm test -w backend -- browserRuntime.test.js runtime.test.js server-lifecycle.test.js</verify>
<done>Sync populates demo only; real reminder/handoff jobs operate; official caller cannot address demo conversation.</done>
</task>
<task type="auto">
<name>Mount browser chains only</name>
<files>backend/src/routes/browser.js, backend/src/app.js, backend/test/browserRuntime.test.js</files>
<action>Mount /api/chat and /api/ops after eval before static fallback. Wire session endpoints, CSRF, no-store, generic errors, principal → role authorization → bindTenant → matching demoMiddleware/consoleMiddleware using trusted role, no request tenant override. Test actual app over proxy, Helmet/CSP, both roles and denied ACL. Prove evaluator works tokenless with flag on, off 404 and no session cookies or body logging even on errors.</action>
<verify>npm test -w backend -- browserRuntime.test.js eval-contract.test.js isolation.test.js</verify>
<done>Only browser namespaces set cookies; unauthorized access fails closed; exact official contract stays green.</done>
</task>
## Must-Haves
- [ ] No global session, JSON or CSRF interception of official routes.
## Success Criteria
- [ ] Runtime, startup and route checks pass.
