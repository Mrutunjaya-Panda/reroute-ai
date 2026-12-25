---
phase: 4
plan: 6
wave: 2
depends_on: [1]
gap_closure: false
autonomous: true
files_modified: [package.json, package-lock.json, playwright.config.js, e2e/server.js, e2e/landing.spec.js, frontend/src/App.jsx, frontend/src/index.css, frontend/index.html]
must_haves:
  truths: [One-click judge entry, Real browser harness]
  artifacts: [e2e/server.js, frontend/src/App.jsx]
---
# Plan 4.6: Judge entry and browser harness
## Objective
REQ-OPS-01, REQ-ENG-05, REQ-EVAL-05: replace the scaffold with a polished entry and test the served application.
## Context
1-PLAN.md rules, UI-SPEC.md, .gsd/SPEC.md §9.8, backend/src/app.js, frontend/src/main.jsx, backend/test/support/mongo.js.
## Tasks
<task type="auto">
<name>Run the production SPA locally in Chromium</name>
<files>package.json, package-lock.json, playwright.config.js, e2e/server.js, e2e/landing.spec.js</files>
<action>Pin Playwright test dev-only; add test:e2e script rebuilding before each run, disposable loopback Express/createApp with withMongo, synthetic config only, serial contexts, cleanup and external network denial. No traces, video, storage dumps or automatic failure screenshots. Assert SPA deep links load React and unknown API stays non-HTML. Provision Chromium locally on approved execution only.</action>
<verify>npm run test:e2e -- landing.spec.js</verify>
<done>Real Chromium renders bundled app, API 404 stays JSON, no remote dependency.</done>
</task>
<task type="auto">
<name>Design the landing narrative and system</name>
<files>frontend/src/App.jsx, frontend/src/index.css, frontend/index.html, e2e/landing.spec.js</files>
<action>Use React pathname routing and UI-SPEC tokens. Compose crisp navy hierarchy, teal primary CTA, ample whitespace and original lightweight illustrated three-step progression clearly marked illustrative. Include exact headline, sandbox sentence, both exact links and two-tab cue. Set UTF-8, responsive viewport, native font stacks, 8px rhythm, 16px body, 44px targets, visible focus, reduced motion and 4.5:1 contrast. Test keyboard navigation and no overflow at 360/1440; no fake metrics or external assets.</action>
<verify>npm run test:e2e -- landing.spec.js</verify>
<done>Both links resolve to intended paths in one activation; desktop and mobile layouts pass.</done>
</task>
## Must-Haves
- [ ] Public entry works in a clean context.
## Success Criteria
- [ ] Browser checks pass against production bundle.
