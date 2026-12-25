---
phase: 4
plan: 8
wave: 3
depends_on: [5]
gap_closure: false
autonomous: true
files_modified: [backend/src/db/metrics.js, backend/src/browser/metrics.js, backend/test/metrics.test.js]
must_haves:
  truths: [Windowed reproducible operational metrics]
  artifacts: [backend/src/browser/metrics.js]
---
# Plan 4.8: Operational measurements
## Objective
REQ-ANA-01: measure observed contact and verified recovery without inventing delivery outcomes.
## Context
1-PLAN.md rules, .gsd/SPEC.md §9.10 lines 371–381, backend/src/db/operations.js, backend/src/actions/evidence.js.
## Tasks
<task type="auto">
<name>Build a scoped case cohort</name>
<files>backend/src/db/metrics.js, backend/test/metrics.test.js</files>
<action>Query bounded indexed attempt-time window [start,end), explicit IST boundaries/as-of time, one row per tenant/NDR. Derive first observable chat initiation, first externally verified accepted reattempt/address/prepaid, terminal resolution reason, handoff and delivery evidence independently. Test duplicate messages/actions, RTO, pending writes, exact edges and foreign tenants.</action>
<verify>npm test -w backend -- metrics.test.js</verify>
<done>Only eligible unique local cases enter cohort; retries do not inflate counts.</done>
</task>
<task type="auto">
<name>Calculate and label metrics</name>
<files>backend/src/browser/metrics.js, backend/test/metrics.test.js</files>
<action>Return window, units, numerator, denominator, sample size and N/A reason per measure. Separate contacted, resolved and accepted; proxy = unique verified recovery cases / eligible contacted cases, not delivery. Median attempt-to-first-verified elapsed, SLA within 30 min inclusive among valid contacted, escalation among eligible cases. Flag invalid times; never imply WhatsApp delivery. Test hand-computed odd/even, zero, invalid and boundary cohorts.</action>
<verify>npm test -w backend -- metrics.test.js</verify>
<done>Expected counts, proportions and medians exact; no denominator or delivery data produces reasoned N/A.</done>
</task>
## Must-Haves
- [ ] Cases, actions, actual delivery and proxy remain distinct.
## Success Criteria
- [ ] Seeded expected-versus-observed table retained for evidence.
