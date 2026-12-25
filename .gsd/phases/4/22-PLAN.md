---
phase: 4
plan: 22
wave: 4
depends_on: [21]
gap_closure: true
autonomous: false
---
# Plan 4.22: Prove acceptance and stop at owner boundary
## Objective
Verify R1–12 after fixes; close R11–12, owner and documentation gaps.
## Context
VERIFICATION.md, original 13, 16–18 including all file scopes and gates. No executor external calls or secret access.
## Tasks
<task type="auto">
<name>Finish offline safeguards and evidence harness</name>
<files>backend/src/demo/liveGuard.js, backend/src/runtime.js, backend/src/config/browser.js, backend/test/liveGuard.test.js, backend/test/platformSecurity.test.js, e2e/judge.spec.js, e2e/takeover.spec.js, e2e/isolation.spec.js, e2e/accessibility.spec.js</files>
<action>Implement plan 17 offline guard before final gate. Add original browser journeys, leakage controls, timing, accessibility and screenshot assertions with injected upstream transports only.</action>
<verify>npm test -w backend -- liveGuard.test.js platformSecurity.test.js</verify>
<done>At most one simulated authorized POST across races/restart, planted violations detected and no actual violations.</done>
</task>
<task type="auto">
<name>Run consolidated offline gate once after fixes</name>
<files>docs/evidence/phase4-browser.md, docs/evidence/phase4-regression.md, docs/evidence/phase4-index.md, README.md, docs/runbook.md, docs/phase4-platform.md, docs/AI_USAGE_LOG.md, .env.example</files>
<action>Follow plans 16 and 18. Record real command results, screenshots, label review and all 20 proof links. Root pretest already builds; reuse bundle for browser suite. Execute commands separately.</action>
<verify>npm test
npm run test:e2e</verify>
<done>Build, backend and browser green; active sync within 3s, queue and metrics within 10s, no leaks, overflow or late sends. Owner gate explicitly outstanding.</done>
</task>
<task type="checkpoint:human-verify">
<name>Stop for owner evidence</name>
<files>docs/evidence/phase4-owner.md, docs/evidence/phase4-index.md</files>
<action>Stop and route original 17.2 to parent. Only owner may separately authorize and conduct scoped smoke. Retain sanitized review, HTTPS proxy, one matching external effect and closed-window confirmation; uncertainty blocks. Complete 18.2 after acceptance.</action>
<verify>Get-Content docs/evidence/phase4-owner.md</verify>
<done>Owner decision and independent read-back evidenced; otherwise remain paused.</done>
</task>
## Must-Haves
- [ ] No substituted live evidence or implicit approval.
## Success Criteria
- [ ] All mappings ready for fresh independent verification, not self-approval.
