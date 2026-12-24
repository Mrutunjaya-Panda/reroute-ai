---
phase: 2
plan: 2
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified: [backend/src/tms/contracts.js, backend/src/tms/intent.js, backend/test/contracts.test.js, backend/test/intent.test.js, backend/test/support/tms.js]
must_haves:
  truths: [Only observed operations and locally valid intentions can be encoded]
  artifacts: [backend/src/tms/contracts.js, backend/src/tms/intent.js]
---
# Plan 2.2: Wire contracts and local policy
## Objective
REQ-TMS-01/05/06, REQ-WB-01/06. Define pure codecs before introducing network access.
## Context
docs/tms-contract-notes.md; .gsd/RESEARCH.md sanitized §2 only; .gsd/DECISIONS.md D003/007, Phase 2; .gsd/SPEC.md §7.5. Synthetic Vitest only.
## Tasks
<task type="auto">
<name>Closed operation table — medium / economical coding</name>
<files>backend/src/tms/contracts.js, backend/test/contracts.test.js, backend/test/support/tms.js</files>
<action>Use Zod and independent synthetic golden fixtures for open pages, AWB lookup, shipment including nullable state and timeline, PIN and all five POST bodies/results, observed error envelopes and malformed variants. Allow exact methods, query keys and encoded safe path segments only; reject traversal, unknown routes, identifier mismatches, extra input and malformed success. Strip detail, reduce payment link to presence, project safe categories not raw exceptions or messages.</action>
<verify>npm test -w backend -- contracts.test.js</verify>
<done>Golden wire shapes match notes including lookup status, null next_page and opt-out {}; negative fixtures fail closed without leaking canaries.</done>
</task>
<task type="auto">
<name>Confirmed action validation — high / strong reasoning</name>
<files>backend/src/tms/intent.js, backend/test/intent.test.js</files>
<action>Produce strict canonical payloads from confirmed structured inputs. Require house and line, landmark, city and six ASCII PIN digits; separate invalid versus unserviceable versus both true for matching PIN. Validate actual IST today..+3 inclusive, no Sunday, official slots only, prepaid-only eligibility, explicit confirmed RTO reason code and STOP opt-out. Generate fixed non-PII note/reason from allowlist; reject free text and extra fields. Inject clock for rechecks.</action>
<verify>npm test -w backend -- intent.test.js</verify>
<done>IST rollover, invalid calendar/slot, permissive-server omissions, injected PII and PIN false flags rejected; valid cases map exactly.</done>
</task>
## Must-Haves
- [ ] AC4/9: boolean semantics and private outbound fields enforced.
## Success Criteria
- [ ] Both checks green; no transport, guessed endpoints or real records.
