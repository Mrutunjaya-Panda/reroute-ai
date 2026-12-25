---
phase: 4
plan: 13
wave: 6
depends_on: [11, 12]
gap_closure: false
autonomous: true
files_modified: [e2e/server.js, e2e/judge.spec.js, e2e/takeover.spec.js, e2e/isolation.spec.js, backend/test/platformSecurity.test.js]
must_haves:
  truths: [Full-stack P0 judge flow, Zero cross-boundary leaks]
  artifacts: [e2e/takeover.spec.js, backend/test/platformSecurity.test.js]
---
# Plan 4.13: P0 integration gate
## Objective
REQ-EVAL-05, REQ-SAFE-05, REQ-OPS-04: prove the mandatory platform before P1. Stop on failures and fix/retest through scoped gap work.
## Context
1-PLAN.md rules, UI-SPEC.md, .gsd/ROADMAP.md lines 252–294, backend/test/support/upstream.js, backend/src/runtime.js.
## Tasks
<task type="auto">
<name>Run unmocked browser journeys</name>
<files>e2e/server.js, e2e/judge.spec.js</files>
<action>Enable real runtime, Mongo sessions, worker and adapter with synthetic upstream transport only; no browser API stubs or production test hooks. Exercise clean-context landing, all five starts, multilingual arbitrary turns, edit, PIN, confirmation, duplicate/uncertain result, fresh restart, opt-out, exhaustion and private login/expiry/logout. Check adapter effect count and external evidence linkage. Include evaluator flag and tokenless official smoke via isolated request client, never key in page.</action>
<verify>npm run test:e2e -- judge.spec.js</verify>
<done>All reasons reach shared engine; confirmed synthetic effect once; no invented success or re-use.</done>
</task>
<task type="auto">
<name>Time two-tab human handoff</name>
<files>e2e/takeover.spec.js, e2e/server.js</files>
<action>Use same-context chat plus demo login tabs. Verify surviving ownership, queue entry, language/decision change, takeover, reply both ways, timeline, metric refresh and logout. Align checks to poll cycles, measure commit-to-render and capture intervals; exercise delayed job via controlled worker clock and reload. Preserve evidence hooks for 16.</action>
<verify>npm run test:e2e -- takeover.spec.js</verify>
<done>Healthy active views sync within 3s and queue/metrics within 10s without reload; zero late bot sends after due jobs.</done>
</task>
<task type="auto">
<name>Attack browser and tenant boundaries with synthetic canaries</name>
<files>backend/test/platformSecurity.test.js, e2e/isolation.spec.js</files>
<action>Exercise independent contexts, forged ownership/aliases, both roles, ACL, evaluator crossover, login rotation, proxy headers, expiry, CSRF, stored markup, abuse limits and malformed upstream errors. Assert zero unexpected canaries across response bodies, rendered text, URL/history, cache/storage, console, logs and provider inputs. Allow only intended transient auth fields on their own same-origin requests, HttpOnly cookies and synchronizer exchange. Scan in memory, report counts not values; test detector negative control.</action>
<verify>npm test -w backend -- platformSecurity.test.js browserAuth.test.js eval-contract.test.js
npm run test:e2e -- isolation.spec.js</verify>
<done>All denied paths leave state unchanged; detector catches planted control and reports zero actual violations.</done>
</task>
## Must-Haves
- [ ] Two-tab, isolation and real browser P0 gates green before enhancements.
## Success Criteria
- [ ] Preserve sanitized timings, counts and edge outcomes; no skipped mandatory checks.
