---
phase: 4
plan: 18
wave: 10
depends_on: [17]
gap_closure: false
autonomous: true
files_modified: [README.md, .env.example, docs/runbook.md, docs/phase4-platform.md, docs/AI_USAGE_LOG.md, docs/evidence/phase4-index.md]
must_haves:
  truths: [Reproducible setup, Independent verification handoff]
  artifacts: [docs/evidence/phase4-index.md]
---
# Plan 4.18: Documentation batch and verification handoff
## Objective
Consolidate reproducible instructions, limits and evidence for all 20 Phase 4 requirements without self-certifying the phase.
## Context
1-PLAN.md rules, .gsd/ROADMAP.md lines 232–295, .gsd/REQUIREMENTS.md Phase 4, UI-SPEC.md, docs/evidence/phase4-owner.md, AGENTS.md.
## Tasks
<task type="auto">
<name>Document setup and operations together</name>
<files>README.md, .env.example, docs/runbook.md, docs/phase4-platform.md</files>
<action>Update stale scaffold language. Document validated names and safe disabled defaults only, owner provisioning and out-of-band demo judge access, never credentials. Include test replica/browser setup, proxy/session/CSRF, routes and ACL, evaluator independence, shared engine and job fences, inventory caps, expiry, incident/reconciliation and smoke controls, two-tab walkthrough, metric formulas and report provenance. Explain tradeoffs and interview-relevant limitations. Cross-check commands against manifests and names against schemas.</action>
<verify>npm test -w backend -- config.test.js browserAuth.test.js hygiene.test.js
git diff --check</verify>
<done>Documented setup matches validated config, disabled defaults safe, no secret examples or new contract claims.</done>
</task>
<task type="auto">
<name>Index proof and stop for independent review</name>
<files>docs/AI_USAGE_LOG.md, docs/evidence/phase4-index.md</files>
<action>Log meaningful AI assistance and human decisions. Map each of 20 IDs to concrete commands, observed results, evidence paths, manual checks and remaining limitations. Separate synthetic transport, real browser and live evidence; validate referenced files and counts. Note any P1 change only with explicit owner approval and Pending/Deferred record. Hand off to parent for independent /verify 4 including fresh browser runs, screenshots, security scans and full regression, no repeat live writes. Verifier alone writes .gsd/phases/4/VERIFICATION.md. Any FAIL or missing proof blocks; gap-plan, rerun and reverify. Require subsequent owner review/approval before phase transition; no automatic push, deploy or Phase 5.</action>
<verify>npm test -w backend -- hygiene.test.js
node -e "const f=require('fs'),r=p=>f.readFileSync(p,'utf8'),ids=r('.gsd/ROADMAP.md').split('### Phase 4:')[1].split('**Main deliverables:')[0].match(/REQ-[A-Z]+-[0-9]+/g),i=r('docs/evidence/phase4-index.md');if(new Set(ids).size!==20)process.exit(1);if(ids.some(x=>!i.includes(x)))process.exit(1)"</verify>
<done>20 distinct mappings reviewed against actual proof; next action independent verification, not a phase PASS.</done>
</task>
## Must-Haves
- [ ] Documentation, AI log and proof index agree with the final tested build.
## Success Criteria
- [ ] Handoff ready; independent verdict and final owner approval remain separate mandatory gates.
