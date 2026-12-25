---
phase: 4
plan: 12
wave: 5
depends_on: [9, 10]
gap_closure: false
autonomous: true
files_modified: [frontend/src/OperatorGate.jsx, frontend/src/Console.jsx, frontend/src/Inbox.jsx, frontend/src/Evidence.jsx, frontend/src/Metrics.jsx, frontend/src/console.css, e2e/console.spec.js]
must_haves:
  truths: [Deadline-first human response, Evidence and metrics in context]
  artifacts: [frontend/src/Console.jsx]
---
# Plan 4.12: Operator workspace
## Objective
REQ-OPS-01–05, REQ-ANA-01, REQ-ENG-05: let an operator find, own and understand a case without losing queue context.
## Context
1-PLAN.md rules, UI-SPEC.md, backend/src/routes/ops.js, frontend/src/useLive.js. Use browser fixtures for state coverage before 13.
## Tasks
<task type="auto">
<name>Compose a responsive deadline queue</name>
<files>frontend/src/OperatorGate.jsx, frontend/src/Console.jsx, frontend/src/console.css, e2e/console.spec.js</files>
<action>Mount authenticated three-pane workspace; queue poll 10s, filters with clear action, active selection, pagination, IST deadlines, overdue duration in text, reason, language and automation status. Collapse evidence into keyboard panel then list → detail on narrow screens; preserve filter, focus and scroll. Cover empty, unavailable, stale and recovery states with last refresh.</action>
<verify>npm run test:e2e -- console.spec.js</verify>
<done>Seeded nearest-deadline order, filters, mobile return focus and refresh without selection jumps pass.</done>
</task>
<task type="auto">
<name>Connect inbox, takeover and evidence</name>
<files>frontend/src/Console.jsx, frontend/src/Inbox.jsx, frontend/src/Evidence.jsx, e2e/console.spec.js</files>
<action>Poll selected case every 3s. Show sender/time, detected language, brand, sanitized decisions, masked shipment and next action first. Wire takeover beside conversation, persistent banner, operator send only on confirmed ownership and not STOP. Preserve draft on failure. Display expandable evidence chronology, retries, unknown/failure/requires-human and health including scheduler, sync and overdue jobs. Never infer verified or paid. Test disputed ownership, delayed switch and status matrix.</action>
<verify>npm run test:e2e -- console.spec.js</verify>
<done>No wrong-case send or false badge; operator distinguished from automation; next step visible.</done>
</task>
<task type="auto">
<name>Connect operational analytics</name>
<files>frontend/src/Console.jsx, frontend/src/Metrics.jsx, e2e/console.spec.js</files>
<action>Offer a secondary metrics view polling every 10s with date window, as-of, units, denominator, sample size, N/A reasons and readable definitions from 8. Separate proxy from actual delivery and goals from observations. Verify each seeded value, no-data and offline states.</action>
<verify>npm run test:e2e -- console.spec.js</verify>
<done>All core metrics match fixture math without unsupported rescue claims.</done>
</task>
## Must-Haves
- [ ] Human control and dispatch evidence are visible together on desktop.
## Success Criteria
- [ ] Responsive console browser matrix passes.
