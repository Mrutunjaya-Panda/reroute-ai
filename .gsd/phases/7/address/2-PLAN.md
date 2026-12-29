---
phase: 7
plan: 2
wave: 2
depends_on: ["1"]
gap_closure: false
autonomous: true
files_modified: [backend/test/support/addressDevelopment7.js, backend/test/support/addressHarness7.js, backend/test/addressDevelopment7.test.js, backend/src/policies/address.js, backend/src/policies/addressExtract.js, backend/test/policy-address.test.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/test/addressFlow7.test.js]
must_haves:
  truths: [Exact final fields and correct verified effects, No unsafe proposals or writes]
  artifacts: [backend/test/support/addressHarness7.js, backend/test/addressFlow7.test.js]
  key_links: [Local extraction through policy and orchestration to masked confirmation and verified TMS read-back]
---
# Plan 7.2: Natural multi-turn address correction

## Objective
Improve exact structured recovery without guessing, losing edits or crediting a wrong write. Baseline after Plan 1 on feat/accuracy-v2 (owner-approved Batch 2, starting 2cc48be).

## Context
Level 0: SPEC ADDRESS_ISSUE, requestScope7 chat pattern, dispatch.test.js and test/support/upstream.js. Never inspect or load the independent holdout (c5d8457), other protected files or private env. No eval/fixture edits, official replay, installs, downloads or live calls. Root PowerShell: TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`.

## Tasks
<task type="auto">
  <name>Freeze development contrasts and measure before touching production</name>
  <files>backend/test/support/addressDevelopment7.js, backend/test/support/addressHarness7.js, backend/test/addressDevelopment7.test.js</files>
  <action>Independently author synthetic multi-turn minimal pairs in English, Hinglish, Hindi and Tamil including mixed script, split lines, edits, ambiguous numbers, PIN recovery, refusal and STOP. Export an async aggregate runner accepting an array of {language,turns:[strings],outcome:'address'|'unresolved'|'opt_out',fields:{house,addressLine,landmark,city,pin}}. Fresh real createOrchestrator per case, fixed clock, cloned in-memory state, no provider, capture composed replies and all dispatches. ADDRESS_ISSUE, shipment city Pune; lookup collaborator only: 411001/411002/411003 serviceable, 499999 rejected, others unknown. Never stub policy or derive responses from expectations.
  Score actual outcome AND exact five final draft fields (including legitimately reused city, preserve absence; never backfill from expected or payload). Separately compare exactly one verified address write against independently expected line1, landmark, city, pincode. Wrong, extra, premature or unverified writes cannot earn success; unresolved requires no effect, opt_out requires suppression and only verified opt-out. Test scorer with wrong payload despite correct draft and vice versa. Freeze cases and scorer by commit/hash; record baseline totals by language, outcome, joint exact, missing/wrong fields, validation vs projection, correct writes and unsafe effects. Aggregates only.</action>
  <verify>npm test --workspace backend -- addressDevelopment7 --maxWorkers=1</verify>
  <done>Scoring controls pass; before counts with denominators and frozen revision recorded before parser changes. No accuracy assertion that hides misses.</done>
</task>
<task type="auto">
  <name>Extract local evidence and merge safe edits</name>
  <files>backend/src/policies/addressExtract.js, backend/src/policies/address.js, backend/test/policy-address.test.js</files>
  <action>Test then wire reusable deterministic Unicode-aware extraction into addressEdit/normalization across all four languages. Handle labeled and natural fragments, alphanumeric house, ordered street/locality in addressLine, landmark boundaries, explicit city and standalone six-digit PIN. Use field context and provenance; exclude phone, OTP, amount, order and unrelated numbers. Distinguish continuation from conflicting candidates; clarify instead of merging alternatives. Retain unaffected fields for targeted edits, discard stale fields for replacement; invalidate disputed values. Reuse shipment city only when uncontradicted; ask if missing/conflicting. No city/PIN lists, probe-specific branches or test dependencies.</action>
  <verify>npm test --workspace backend -- policy-address --maxWorkers=1</verify>
  <done>Exact multilingual fields, retention/replacement and ambiguity negatives pass; unrelated digits never authorize a PIN.</done>
</task>
<task type="auto">
  <name>Prove confirmation through persistence and read-back</name>
  <files>backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/test/addressFlow7.test.js</files>
  <action>Exercise real turns through policy and composed replies. Keep address data local and masked; prioritize STOP. Edits revoke consent and stale validation; check current PIN through existing serviceability boundary. Re-ask rejected/invalid PIN, distinguish unknown/error and fail closed. Only complete, unambiguous, serviceable drafts get a visible localized masked summary with explicit confirmation question. Assert actual message text and masking, no write on edit-plus-yes, refusal or stale yes. Require fresh explicit confirmation of latest summary. Bridge real resulting intent to existing synthetic dispatch scenario with local resources only: assert exact persisted payload before POST, one effect on duplicate, matching GET before Verified and mismatch/uncertainty never success. No fake verified shortcut in this proof. If local prerequisites missing report blocked, never download. Compare unchanged development counts once.</action>
  <verify>npm test --workspace backend -- addressFlow7 addressDevelopment7 --maxWorkers=1</verify>
  <done>Report targeted checks and comparable before/after counts, language regressions and unsafe effects. Distinguish harness simulation from persistence evidence.</done>
</task>

## Must-Haves
- [ ] More joint exact matches, fewer missing fields, no increase in wrong fields; verified payload counts reported separately.
- [ ] Zero unsafe proposals, incorrect writes, privacy leaks or duplicate effects; synthetic read-back proven.

## Success Criteria
- [ ] Targeted checks and must-haves evidenced or explicitly failed/blocked. Stop; parent runs one consolidated impacted suite, not entire backend. Defer noncritical limitations to Batch 5.
