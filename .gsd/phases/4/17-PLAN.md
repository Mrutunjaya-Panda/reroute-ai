---
phase: 4
plan: 17
wave: 9
depends_on: [16]
gap_closure: false
autonomous: false
user_setup: [Owner-controlled demo sandbox and approved HTTPS target]
files_modified: [docs/evidence/phase4-owner.md, backend/test/liveGuard.test.js, backend/src/demo/liveGuard.js, backend/src/runtime.js, backend/src/config/browser.js]
must_haves:
  truths: [Explicit live authority, Single designated effect with external read-back]
  artifacts: [docs/evidence/phase4-owner.md]
---
# Plan 4.17: Owner-controlled demonstration
## Objective
REQ-CHAT-06, REQ-AUTH-01, REQ-EVAL-05: demonstrate one real sandbox recovery without uncontrolled external writes.
## Context
1-PLAN.md rules, UI-SPEC.md, .gsd/ROADMAP.md lines 274–294, docs/tms-contract-notes.md, docs/evidence/phase4-regression.md. No executor live access or deployment.
## Tasks
<task type="auto">
<name>Prove a bounded smoke window offline</name>
<files>backend/src/demo/liveGuard.js, backend/src/config/browser.js, backend/src/runtime.js, backend/test/liveGuard.test.js, docs/evidence/phase4-owner.md</files>
<action>Prepare an owner-only opt-in smoke mode narrowing existing demo dispatch authorization, not a public switch. Bind preapproved demo shipment, single reattempt intent, expiring window, durable one-attempt reservation across workers/restarts. Block replenishment, unrelated mutations, automated retries and model egress in this isolated run; allow read-only reconciliation. Never weaken normal policy or mask STOP obligations; require clean isolated store with no outstanding work. Test contention, expiry, wrong target and timeout via injected transport. Document abort and rollback of configuration only. Rerun full gate after guard changes.</action>
<verify>npm test -w backend -- liveGuard.test.js dispatch.test.js
npm test
npm run test:e2e</verify>
<done>At most one authorized synthetic POST under races and restart; no live traffic; final offline regression green.</done>
</task>
<task type="checkpoint:human-verify">
<name>Pause for owner acceptance and scoped live proof</name>
<files>docs/evidence/phase4-owner.md</files>
<action>STOP. Via parent, request owner review of offline incognito five-reason flow, two tabs, keyboard/zoom, scripts, evidence, analytics labels and network/storage. Separately require explicit authorization of target, time, quota and single designated demo effect. Owner alone supplies private configuration outside chat, verifies HTTPS proxy login/cookies and performs one synthetic confirmed reattempt through /chat; compare /ops timeline to independent sandbox read-back. Stop on uncertainty, mismatch or throttling; no resend, new tenant, inventory creation or evaluator use. Close window. Record only sanitized result, elapsed time, effect count and owner decision. Missing authorization, evidence or mismatch blocks; never substitute fixture success.</action>
<verify>npm test -w backend -- liveGuard.test.js evidence.test.js
Check owner-supplied sanitized read-back against browser outcome and explicit approval.</verify>
<done>Owner confirms manual matrix, proxy flags, one matching external effect and closed window; otherwise remain paused.</done>
</task>
## Must-Haves
- [ ] No live act inferred from execution authorization; no real details retained.
## Success Criteria
- [ ] Manual and sandbox evidence separately identifiable; owner acceptance recorded.
