---
phase: 4
plan: 11
wave: 5
depends_on: [9, 10]
gap_closure: false
autonomous: true
files_modified: [frontend/src/App.jsx, frontend/src/Chat.jsx, frontend/src/Composer.jsx, frontend/src/chat.css, e2e/chat.spec.js]
must_haves:
  truths: [Incognito mobile recovery, Honest action state]
  artifacts: [frontend/src/Chat.jsx]
---
# Plan 4.11: Mobile customer journey
## Objective
REQ-CHAT-01/02/04/05/06, REQ-ENG-05: make a real free-text recovery understandable on a small screen.
## Context
1-PLAN.md rules, UI-SPEC.md, backend/src/routes/chat.js, frontend/src/useLive.js. Use boundary fixtures for rare UI states; 13 exercises full stack.
## Tasks
<task type="auto">
<name>Choose context and recover sessions</name>
<files>frontend/src/App.jsx, frontend/src/Chat.jsx, frontend/src/chat.css, e2e/chat.spec.js</files>
<action>Mount /chat, bootstrap anonymous session, resume current before offering five plain-language reasons with one-line context, synthetic warning and safe examples. Start once on deliberate selection only; no scripted outcomes. Show safe alias, brand, delay/limit/expiry/exhaustion recovery. Accessible restart dialog explains irreversible effects; cancel retains chat, confirmed fresh start resets view only after success.</action>
<verify>npm run test:e2e -- chat.spec.js</verify>
<done>Five selectable reasons, no allocation on reload or cancel, controlled failure preserves prior chat.</done>
</task>
<task type="auto">
<name>Render live transcript and safe actions</name>
<files>frontend/src/Chat.jsx, frontend/src/Composer.jsx, frontend/src/chat.css, e2e/chat.spec.js</files>
<action>Use 3s live hook, centered 44rem chat, distinct timestamped labeled bubbles, sticky composer with dynamic viewport and safe area, memory draft, IME-safe free text, optional brand-permitted chips. Show processing, localized confirmation/edit/cancel, PIN feedback, STOP, suppression, persistent takeover and operator replies. Announce only new messages, preserve focus/scroll. Render pending, uncertain, failed and evidenced success distinctly; no receipts or automatic resend. Test Hindi/Tamil, keyboard resize, slow/offline and handoff.</action>
<verify>npm run test:e2e -- chat.spec.js</verify>
<done>Composer visible at 360px with reduced height; draft survives polling; unverified state never appears complete.</done>
</task>
## Must-Haves
- [ ] Arbitrary input remains available through human handoff until suppression.
## Success Criteria
- [ ] Mobile and wide chat checks green.
