---
phase: 7/5D
plan: 1
wave: 1
depends_on: []
gap_closure: false
autonomous: true
files_modified:
  - backend/test/support/address5DControls.js
  - backend/test/address5D.test.js
  - backend/src/policies/addressExtract.js
  - backend/src/conversation/state.js
  - backend/src/conversation/orchestrator.js
  - backend/test/support/address5DRuntime.js
  - .gsd/phases/7/5D/1-SUMMARY.md
must_haves:
  truths:
    - Independent grounded roles survive uncertain property parsing without unsafe composition.
    - Both persisted runtime paths require current consent and verified serviceability for an address effect.
  artifacts: [address5DControls.js, address5D.test.js, address5DRuntime.js, 1-SUMMARY.md]
  key_links: [addressCandidates → reviseAddress → masked review, createRuntime → simulated TMS → auditTurn]
---

# Plan 7/5D.1: Recover independent address evidence before property gating

## Objective

Run one development cycle against `feat/accuracy-v2` baseline `f79a0b2`. Reduce empty edits and missing grounded fields, then prove safe completion through persistence and transport. Intent, malformed events and rejected lookups have different denominators; do not infer private input patterns or official gains.

## Context

- `.gsd/SPEC.md` §ADDRESS_ISSUE, `.gsd/phases/7/ROADMAP.md`, `5D/RESEARCH.md`, `5C/DIAGNOSIS.md`, `5C/IMPLEMENTATION.md`, `5A/RESULTS.md` (paths relative to phase 7; storage setup/cleanup only).
- Read only relevant application functions and synthetic support: `backend/test/support/addressHarness7.js`, `backend/src/policies/address.js`, task files, `backend/src/runtime.js`, `backend/eval/{replay,deterministicTms,addressStages}.js` (read-only wiring).
- Node 22, repo root on D:, PowerShell 5.1. Set process-only `$env:TEMP = $env:TMP = 'D:\DevCache\temp'` and `$env:npm_config_cache = 'D:\DevCache\npm'` for every invocation. Verify branch and baseline application with `git branch --show-current` and `git diff --exit-code f79a0b2 -- backend package.json package-lock.json` before starting. Stop on drift.
- Synthetic development only. Never access `sealed/`, protected cases, official conversations/gold, environment files or secrets. No replay CLI, live services, paid APIs, model calls, installs, worktrees or release. No changes to evaluation, scoring, simulator, existing tests or contracts. Execute in order, verify and confirm one atomic commit per task. Report only sanitized counts and revision/hash metadata.

## Tasks

<task type="auto">
  <name>Freeze paired multilingual stage controls before changing recognition</name>
  <files>backend/test/support/address5DControls.js, backend/test/address5D.test.js</files>
  <action>
    Author fresh English, Hindi, Hinglish and Marathi controls including mixed scripts, Unicode digits, reordered clauses, punctuation-free boundaries, adjacent building/road, bare or unknown property beside clear siblings, missing versus corrected roles and incremental completion. Pair clean positives with overlap, competing values/destinations, withdrawal, unrelated numbers/OTP, standalone PIN with/without prompt, city conflict, language switch, consent bypass, STOP, edit after review, stale/repeated yes and fresh approval. Include malformed, invalid, unserviceable and accepted PINs and a reattempt contrast. Freeze exact expected roles, normalized source slices, omissions/revocations, prompts, revisions, lookup and effect expectations per turn, including the runtime subset. Never derive expectations from parser output.

    Use actual policy and harness with normal and replay-like contexts. Count eligible vs bypassed turns, empty vs absent edits, uncertainty/ambiguity exits, per-role raw → proof → retained/lost, residue, clarifications, PIN disposition, reviews, invalidations, approvals and dispatches separately. Use test-only observation; mark unobservable causes unknown. Separate invariant tests from recovery assertions; record baseline failures by stage, not raw values. No case-specific recognition or holdout access.
  </action>
  <verify>
    npm test --workspace backend -- address5D.test.js --maxWorkers=1 -t invariants

    npm test --workspace backend -- address5D.test.js --maxWorkers=1

    Get-FileHash backend/test/support/address5DControls.js,backend/test/address5D.test.js -Algorithm SHA256
  </verify>
  <done>Invariant suite green; full baseline red only for identified recovery gaps, with at least one reproducible loss before validation. Record counts per mode, hashes and freeze commit before task 2. Stop if not reproduced.</done>
</task>

<task type="auto">
  <name>Separate bounded collection, evidence validation and safe composition</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js</files>
  <action>
    Replace property-first whole-edit exits in parseEdit with a bounded scan of one NFC/digit-folded/space-normalized representation. Collect independent candidate spans for house, line, landmark, PIN and city before deciding property completeness. Use structural boundaries and role context, preserve multi-token markers and offsets, bound input/work and fail closed on overflow. No phrase patches, fixture literals, city/PIN exceptions or guessed house/line.

    Validate candidates separately against exact normalized slices, role shape, turn, non-overlap, uniqueness and destination. Reject OTP/unrelated numbers; retain standalone PIN eligibility only in allowed context. Distinguish absent, explicitly revoked, unresolved and proven roles. Keep safe siblings on local uncertainty, preserve meaningful residue and clarify; quarantine global ambiguity, alternatives, withdrawal or destination conflicts. Never resolve conflicts by first match.

    Wire addressEdit/addressCandidates through reviseAddress and the existing orchestrator; limit state/routing edits to required integration. Preserve prior proofs only for compatible same-destination omissions; reset on destination change and invalidate stale proposals/approval on edits or uncertainty. Continuity fingerprints are not evidence. Preserve STOP, consent and language precedence. Allow eligible PIN checks on incomplete drafts, never review residue, incompatible city or incomplete/unserviceable evidence. Require masked current review, fresh explicit approval bound to revision and PIN recheck before dispatch. No telemetry containing address values.
  </action>
  <verify>
    npm test --workspace backend -- address5D.test.js --maxWorkers=1

    Get-FileHash backend/test/support/address5DControls.js,backend/test/address5D.test.js -Algorithm SHA256

    git diff --check
  </verify>
  <done>Frozen hashes unchanged; all development assertions pass. Fewer empty edits and more exact retained roles on recovery controls versus baseline, no new wrong or unexpected fields, unsafe proposals or incorrect dispatches. Report any shortfall rather than broadening the cycle.</done>
</task>

<task type="auto">
  <name>Verify persisted synthetic runtime effects and freeze the candidate</name>
  <files>backend/test/support/address5DRuntime.js, .gsd/phases/7/5D/1-SUMMARY.md</files>
  <action>
    Build a standalone Node assertion runner using only the frozen synthetic subset. Follow the two createRuntime call patterns in backend/eval/replay.js without invoking dataset loaders or scoring. Exercise normal runtime.chat.start/message and deterministic runtime.conversation.start/message with evaluator reload, synthetic tenant credentials, text only, fixed mode-appropriate clocks and city seeds. Inject existing createDeterministicTms fetchImpl, disable models and deny outbound fallback. Use isolated DB and simulator state per script; close runtime and connections in finally. No direct state injection, parser-only substitutes or success spies.

    Run inside the 5A/RESULTS PowerShell disposable setup, replacing the revision check with the frozen task-2 source check and the replay invocation entirely with the Node command below. Require free 127.0.0.1:37127, unique D: temp dbpath, new mongod rerouteTest, verified owner PID before initiation and PRIMARY readiness. Pass PID to runner; refuse any other process, URI or replica set. Preserve exit checks and finally cleanup: verify PID before shutdown, wait for exit, remove only this run's directory. Block if unavailable; never reuse another DB.

    Assert persisted fields and revision after each reload, masked publication, consent, exact adapter request and reconciled state. Use auditTurn with actual published revision and captured POSTs where applicable; distinguish transport from verified effect. Require exactly one matching effect for approved positives even on repeat, none for negatives or stale approvals; check STOP suppression separately. Count blank revocation vs malformed input, skipped/no lookup, adapter failure, first lookup vs recheck, invalid (unknown/generic prompt) vs valid-unserviceable (explicit rejection) vs serviceable from actual responses. Neither rejection permits review. Exercise both rejection branches and accepted correction. Run focused serial regression including unchanged 5C safety and reattempt coverage. Record commands, hashes, denominators, before/after stage deltas, separate runtime counts per mode, limitations and cleanup in summary. Do not pool modes or equate spies with effects.
  </action>
  <verify>
    git diff --exit-code HEAD -- backend/src

    node backend/test/support/address5DRuntime.js $db.Id

    npm test --workspace backend -- address5D.test.js address5B address5C policy-address policy-reattempt invalidation6 runDConsent --maxWorkers=1

    git diff --name-status f79a0b2 -- backend
  </verify>
  <done>Both runtime paths pass nonempty positive and negative checks, rejection split proven, serial suites pass with no skipped required coverage, no wrong/duplicate effects or model attempts, storage removed. Confirm final commit SHA and unchanged control hashes; freeze and stop. Missing runtime evidence is blocked, not a pass.</done>
</task>

## Must-Haves

- [ ] Frozen paired controls show recovery before and after retention without invented fields or mixed destinations.
- [ ] Real reloads, PIN responses, masked review and verified effects demonstrate safety in both modes. STOP, OTP, stale consent, privacy and reattempt remain protected.
- [ ] Only listed changes; no evaluation, simulator or existing test edits. No private data or live traffic.

## Success Criteria

- [ ] All three tasks verified with reproducible aggregate evidence. One development cycle only; failures or unchanged recovery are reported, not tuned away.
- [ ] **Separate post-freeze gate, not an executor task:** parent hands candidate SHA and baseline `f79a0b2` to an independent verifier. Compare both revisions on the previous and newly independently frozen synthetic holdouts separately, verifying hashes before use and matching modes, clocks, seeds and denominators. Use authorized aggregate-only verification; if unavailable, report blocked. No holdout inspection by development, case disclosure, tuning or second pass.
- [ ] Report correct/missing/wrong/unexpected fields, exact resolutions, stage losses, missed/incorrect/duplicate effects and safety regressions by cohort and mode. Require measurable independent recovery without regression before claiming improvement. Stop for owner review; no official replay or release authorization.
