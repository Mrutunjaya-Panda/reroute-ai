---
phase: 7
plan: 2
wave: 2
depends_on: ["1"]
gap_closure: false
autonomous: true
files_modified: [backend/test/resolutionExecution7.test.js, backend/src/runtime.js, backend/src/db/conversations.js, backend/src/conversation/orchestrator.js, backend/src/db/actions.js, backend/src/actions/dispatch.js, backend/src/actions/recover.js, backend/src/actions/evidence.js]
must_haves:
  truths: [Approved payload survives restart exactly once, Only matching carrier evidence yields success]
  artifacts: [backend/test/resolutionExecution7.test.js]
---
# Plan 7.2: Batch 4 — durable execution and truthful status

## Objective
Trace Plan 1's approved projection through real persistence, dispatch and read-back. Fix only reproduced high-impact failures at the owning boundary; retain existing transactions, jobs, adapter and external contracts.

## Context
- `feat/accuracy-v2` from `32b1563`, after Plan 1. Read `.gsd/SPEC.md`, `.gsd/phases/7/{ROADMAP.md,context/VERIFICATION.md,resolution/RESEARCH.md}`, `backend/src/routes/eval.js` and `backend/src/tms/adapter.js`. Static risks are hypotheses, not measured failures.
- Root PowerShell process only: `$env:TEMP=$env:TMP='D:\DevCache\temp'` and `$env:npm_config_cache='D:\DevCache\npm'`. Follow `docs/test-storage.md`. Require disposable transaction-capable MongoDB only at `127.0.0.1:37127`, unique test DB, direct local connection, assert target before writes and clean only that DB. Block if unavailable; no fallback. Synthetic data and controlled fake carrier only. No protected holdouts including sealed/ or blind/, pilot, env files, external services, full suite or official replay. Keep raw addresses private and encrypted, reports aggregate only.

## Tasks
<task type="auto">
  <name>Fence duplicate requests at runtime and persistence</name>
  <files>backend/test/resolutionExecution7.test.js, backend/src/runtime.js, backend/src/db/conversations.js, backend/src/conversation/orchestrator.js</files>
  <action>Build focused integration cases via real runtime, repositories and indexes. Capture pre-fix outcomes for concurrent start/turn retries, changed input, duplicate append, lost reply then restart and replay against a newer draft. Where proved, propagate existing keys into atomic tenant/endpoint/resource-scoped receipts with input fingerprint, recoverable fenced ownership and encrypted result. Reject conflicting reuse, replay completed results without interpreting again, and stop on rejected append. Resume interrupted work from durable progress, never by applying an old yes to new state. Test cross-tenant isolation and independent legitimate approvals.</action>
  <verify>npm.cmd test --workspace backend -- resolutionExecution7.test.js -t receipts --maxWorkers=1</verify>
  <done>One logical turn per retry group, stable completed reply, no cross-scope replay or stale approval. Record before/after logical turns and effects.</done>
</task>

<task type="auto">
  <name>Close the confirmation-to-job gap and check payload before POST</name>
  <files>backend/test/resolutionExecution7.test.js, backend/src/conversation/orchestrator.js, backend/src/db/conversations.js, backend/src/db/actions.js, backend/src/actions/dispatch.js</files>
  <action>Inject crashes between state save and enqueue and after Submitted; recreate runtime against retained DB. Race two workers, approval vs STOP/takeover and edits. For demonstrated gaps atomically persist guarded approval or suppression with a uniquely linked durable action/job via existing transaction machinery. Keep network outside transactions. Bind tenant, conversation, revision, confirmation and immutable approved payload; compare actual outbound projection including absent fields before sending, recheck current eligibility and suppression, retain the carrier key. Test tampered persisted payload and stale claim. STOP must suppress contact immediately without losing its own obligation. Never blindly repost unknown submissions.</action>
  <verify>npm.cmd test --workspace backend -- resolutionExecution7.test.js -t durability --maxWorkers=1</verify>
  <done>Restart recovers committed unsent work once; rollback leaves no orphan. Exactly one matching effect for eligible completed controls, zero stale or altered POSTs, duplicates or suppressed replies. Unknown remains pending without proof.</done>
</task>

<task type="auto">
  <name>Reconcile durable evidence after timeout and restart</name>
  <files>backend/test/resolutionExecution7.test.js, backend/src/actions/recover.js, backend/src/actions/evidence.js, backend/src/actions/dispatch.js, backend/src/runtime.js</files>
  <action>Reproduce lost POST response, late verified GET after caller timeout, mismatch, unavailable GET, competing timeline change and crash after verification before reply. Fix demonstrated divergence: separate response deadline from durable outcome; expose truthful pending/uncertain status within existing contracts. Reconcile linked terminal results on recovery and reload before retiring jobs, fenced against newer revisions, takeover and suppression. Require strict matching GET timeline and payload, not acknowledgement. Bound polls/retries and route exhausted uncertainty to review without repost or unsolicited contact. Repeat identical fault schedule and count actual POSTs separately from simulated carrier effects and persisted outcomes.</action>
  <verify>npm.cmd test --workspace backend -- resolutionExecution7.test.js --maxWorkers=1</verify>
  <done>Late exact evidence converges across restart; mismatch/unavailability never yields success. Repeated recovery is inert. Report attempted/failed/uncertain/verified and correct/missing/incorrect/duplicate counts before/after, including unchanged controls.</done>
</task>

## Must-Haves
- [ ] More verified eligible completions or documented absence of reproducible execution loss; no speculative rewrite. No false success, unauthorized writes, duplicate effects or suppression regressions.
- [ ] Evidence distinguishes request replay, committed obligation, outbound payload and independently observed effect; unresolved risks explicitly blocked.

## Success Criteria
- [ ] Focused checks pass, disposable DB cleaned, aggregate evidence and candidate revision frozen for parent-only independent verification. No release.
