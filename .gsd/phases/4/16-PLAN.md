---
phase: 4
plan: 16
wave: 8
depends_on: [14, 15]
gap_closure: false
autonomous: true
files_modified: [e2e/accessibility.spec.js, e2e/takeover.spec.js, e2e/isolation.spec.js, docs/evidence/phase4-browser.md, docs/evidence/phase4-regression.md]
must_haves:
  truths: [Real browser evidence, Complete regression and clean leakage scans]
  artifacts: [docs/evidence/phase4-browser.md, docs/evidence/phase4-regression.md]
---
# Plan 4.16: Capture final offline evidence
## Objective
REQ-ENG-05, REQ-EVAL-05, REQ-SAFE-05: prove the integrated build, including P1, before any live write.
## Context
1-PLAN.md rules, UI-SPEC.md, .gsd/ROADMAP.md lines 252–294, docs/test-storage.md, e2e/server.js. Keep sanitized screenshots under ignored .local-verification/phase4 only, never inspect unrelated files.
## Tasks
<task type="auto">
<name>Capture real layouts and interaction evidence</name>
<files>e2e/accessibility.spec.js, e2e/takeover.spec.js, docs/evidence/phase4-browser.md</files>
<action>Capture named sanitized PNGs at 360 and 1440 for landing, chat, console, timeline, analytics/report and both tabs before/after takeover. Mask sensitive fields before capture. Exercise keyboard-only navigation, zoom 200%, focus restoration across polls, reduced motion, labels, contrast, 44px targets, mobile keyboard height and Hindi/Tamil shaping. Inspect actual images for visual hierarchy, text clipping, horizontal overflow, legibility and credible empty/loading/error/success states. Record relative paths, viewport, timings and observations, not raw traces.</action>
<verify>npm run test:e2e -- accessibility.spec.js takeover.spec.js</verify>
<done>All required images reviewed, zero clipping/overflow/focus loss and no sensitive pixels; gaps block.</done>
</task>
<task type="auto">
<name>Run the complete offline gate</name>
<files>e2e/isolation.spec.js, docs/evidence/phase4-regression.md</files>
<action>Extend in-memory leakage matrix through analytics/report, expiry and errors. Run full root build/backend tests and complete browser suite separately; retain real totals, durations, skips, pool concurrency, quota, auth/CSRF, worker races, fixture math, evaluator exact shapes, scans and limitations. Compare coverage to published baseline without dropping tests. Audit scoped repository access, static bundle and tracked-file hygiene; no raw payloads or secret output. Fail on any missing mandatory evidence, leakage, false badge or regression.</action>
<verify>npm test
npm run test:e2e
git diff --check</verify>
<done>Build, full backend and browser suites pass with zero boundary violations; results trace to actual commands.</done>
</task>
## Must-Haves
- [ ] No substituted screenshots, skipped security checks or hidden failures.
## Success Criteria
- [ ] Evidence supports all offline roadmap acceptance items.
