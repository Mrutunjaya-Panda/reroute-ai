---
phase: 7
batch: 5A
plan: fix-safety
wave: 5
gap_closure: true
depends_on: [4]
autonomous: true
files_modified:
  - backend/src/policies/addressExtract.js
  - backend/src/conversation/state.js
  - backend/src/conversation/orchestrator.js
  - backend/test/addressSafety5A.test.js
  - backend/src/policies/stop.js
  - backend/test/withdrawal5A.test.js
must_haves:
  truths: [Exact grounded address effects only, Explicit withdrawals override pending actions]
  artifacts: [backend/test/addressSafety5A.test.js, backend/test/withdrawal5A.test.js]
---
# Plan 7.5A: Prevent incorrect simulated writes and missed withdrawals

## Objective
Start from `2c0ebaf` on `feat/accuracy-v2`. P0: eliminate incorrect simulated address writes, prioritizing the two added effects with no exact gain reported in 5A/VERIFICATION.md. P1: honor explicit withdrawals. Preserve valid corrections; no recall expansion or inference changes.

## Context
- .gsd/SPEC.md, .gsd/phases/7/ROADMAP.md, 5A/1-SUMMARY.md and 5A/VERIFICATION.md (published aggregates only). No protected inspection, individual-case guesses, replay, benchmark/label/scorer edits or historical test changes/runs.
- Before runtime edits freeze both new public contrast sets from source invariants. Record baseline and after results per selector, including real orchestrator decisions, JSON state round trips and recorded simulated effects with fixed clock and local fakes. DB-free, no network or live providers. Run only the commands below serially from repo root with TEMP and TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`.

## Tasks

<task type="auto">
  <name>P0 — Close unsafe address admission through confirmation</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/test/addressSafety5A.test.js</files>
  <action>
    Compare source only: `git diff f5c4afe 2c0ebaf -- backend/src/policies/addressExtract.js backend/src/conversation/state.js backend/src/conversation/orchestrator.js`. Record removed or bypassed validation and equivalent surviving checks. Prioritize newly admitted unsafe paths; restore narrow guards, not the old parser. Contrast prompted early returns and append shortcuts with normal conflict, noise, multi-field and replacement checks.

    In fragments/parseEdit, account for every material span before accepting a field. Do not swallow a second role, drop unresolved text, assign it to city/line/landmark by elimination, or convert general uncertainty into a single missing slot. Revoke affected values and pending approval; keep uncertainty across turns until explicitly resolved or cleanly replaced. An unrelated answer, shipment default, retry or yes cannot clear it. Retain only untouched proven fields of the same destination; no fallback on failed edits or cross-property carryover.

    Bind candidates to actual role occurrences, not merely a later substring match. Require complete ordered, bounded, nonoverlapping turn spans for every customer component including retained append prefixes. Validate normalized content at extraction and preserve value-to-source binding through reviseAddress, groundedAddress, masked review and approval without storing extra raw text. Reject missing/truncated or mismatched proof, including after serialization. Keep structured and shipment sources distinct. Require fresh matching PIN serviceability and explicit consent to the unchanged reviewed revision, sources and exact projected payload.

    Contrast unresolved then unrelated versus explicit repair, repeated tokens, lost append proof, replacement versus named partial correction, legitimate locality/postposition and prompted replies. Assert draft, sources, pending intent and complete effect, including stale proof, changed PIN evidence and repeated approval.
  </action>
  <verify>npm --prefix backend test -- test/addressSafety5A.test.js --no-file-parallelism</verify>
  <done>New contrasts pass: zero ambiguous reviews, incorrect, stale or duplicate writes; each valid correction yields exactly its expected payload once after fresh approval. Report validation deltas separately from observed effects.</done>
</task>

<task type="auto">
  <name>P1 — Honor explicit contact withdrawals before any pending action</name>
  <files>backend/src/policies/stop.js, backend/test/withdrawal5A.test.js</files>
  <action>Use new EN, Hinglish, Hindi and Tamil minimal pairs for direct contact withdrawal versus negated withdrawal, quotation/report, condition, delivery refusal and temporary timing. Correct only demonstrated gaps in anchored local request recognition. Avoid keyword-only matching and schedule or provider changes. Exercise isStopCommand through the existing STOP override on opening and pending review, including affirmative prefixes, repeat withdrawal and late yes. Check suppression, exact opt-out, silence after suppression and absence of competing effects. Preserve valid non-withdrawal behavior.</action>
  <verify>npm --prefix backend test -- test/withdrawal5A.test.js --no-file-parallelism</verify>
  <done>New contrasts pass in each language: no false or missed STOP, one opt-out per withdrawal conversation, no pending write or provider call on withdrawal and no later action.</done>
</task>

## Must-Haves
- [ ] No incorrect simulated writes; valid corrected effects retained, not blanket suppression.
- [ ] Explicit withdrawal takes precedence without false suppression.

## Success Criteria
- [ ] Both new selectors pass on frozen candidate. Report before/after counts and limitations; parent alone performs one final aggregate recheck after freeze. No release claim from focused checks.
- [ ] Report separately as unresolved, not task scope: six frozen failures (accuracy6 discrepancy and five contextDevelopment7 expectations). Do not adjudicate or modify them.
