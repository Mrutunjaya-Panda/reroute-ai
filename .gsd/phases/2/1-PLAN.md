---
phase: 2
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/test/support/mongo.js, backend/test/isolation.test.js, backend/src/security/scope.js, backend/src/db/scoped.js, docs/test-storage.md]
must_haves:
  truths: [Missing or foreign scope cannot access tenant data]
  artifacts: [backend/src/db/scoped.js]
---
# Plan 2.1: Isolated persistence and access boundary
## Objective
REQ-AUTH-04, REQ-EVAL-02. Make isolation enforceable and races reproducible. AC numbers throughout refer to ROADMAP lines 124–133 in order.
## Context
.gsd/SPEC.md §9.2–3; .gsd/DECISIONS.md D004–5 and Phase 2; backend/src/db/mongoose.js; backend/vitest.config.js. Execute only after owner approval; sequential wave order. Root commands, synthetic data, no env files or live traffic.
## Tasks
<task type="auto">
<name>Disposable Mongo harness — medium / economical coding</name>
<files>backend/test/support/mongo.js, backend/test/isolation.test.js, docs/test-storage.md</files>
<action>Document and require an owner-provided disposable loopback Mongo replica set on a dedicated test port. Hard-code loopback direct connection, reject non-test targets and wrong replica identity before writes; generate random test DB per suite, two independent Mongoose connections, await indexes, bound timeouts, finally drop only owned DB and disconnect. No app URI, mocks, silent skips or external fetch. Fail clearly if unavailable.</action>
<verify>npm test -w backend -- isolation.test.js -t harness</verify>
<done>Harness proves cross-client visibility, unique conflict, transaction rollback, unsafe-target refusal and cleanup without touching sibling DB.</done>
</task>
<task type="auto">
<name>Trusted scope — high / strong reasoning</name>
<files>backend/src/security/scope.js, backend/src/db/scoped.js, backend/test/isolation.test.js</files>
<action>Separate injected authentication, role/resource authorization and tenant binding middleware. Mint opaque contexts from trusted principals only, including restricted worker contexts. Centralize scoped repository operations with fixed tenant predicates, projections and protected update/upsert fields; disallow arbitrary operators, raw model exposure and tenant overrides. Test via Supertest test-only router plus real Mongo conversation/evaluation-shaped fixtures, not future production routes.</action>
<verify>npm test -w backend -- isolation.test.js</verify>
<done>Unauthenticated, unauthorized, forged, absent and cross-demo/evaluator reads, writes and aggregates denied; same local IDs coexist and authorized operations succeed.</done>
</task>
## Must-Haves
- [ ] AC7: middleware and DB both deny bypass.
## Success Criteria
- [ ] Both checks green; retain sanitized counts and setup limitations.
