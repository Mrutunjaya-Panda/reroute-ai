---
phase: 7
batch: 5A
plan: retention
wave: 6
depends_on: [fix-safety]
gap_closure: true
autonomous: true
files_modified: [backend/test/addressRetention5A.test.js, backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js]
must_haves:
  truths: [Only unambiguous siblings survive as draft, No unsupported review or write, 23/23 eligible per mode and 28/28 safety]
  artifacts: [backend/test/addressRetention5A.test.js]
---

# Plan 7.5A: Retain supported address fields

## Objective
Correct coupled clearing in `ad2425c` (33/160 correct fields lost without reducing incorrect effects). Keep safety checks; recover supported drafts, not speculative completions.

## Context
`feat/accuracy-v2`, `f5c4afe` → `dcf227f`. Read `1-SUMMARY.md`, `fix-safety-SUMMARY.md` here and the two frozen public selectors below. Inspect `git diff ad2425c^ ad2425c -- backend/src/policies/addressExtract.js backend/src/conversation/state.js backend/src/conversation/orchestrator.js`. No sealed/protected examples, scoring, labels or frozen test edits. Root PowerShell, serial, DB/provider-free; set TEMP and TMP to `D:\DevCache\temp`, npm_config_cache to `D:\DevCache\npm` for each invocation. No full or holdout runs.

## Tasks

<task type="auto">
  <name>Freeze synthetic draft and effect contrasts</name>
  <files>backend/test/addressRetention5A.test.js</files>
  <action>Use the public in-memory session from backend/test/support/resolution7.js. Contrast one disputed PIN among clear clauses, an ambiguous landmark/city tail with independent house, line and PIN, and competing properties. Assert exact retained fields and bound sources after reload, no disputed source, no proposal or dispatch on premature yes. Include a mixed edit after review followed by unrelated city/PIN and yes (still blocked), and isolated PIN repair then fresh review and approval (one exact payload). Avoid parser-only assertions: stale authority can survive across turns.</action>
  <verify>npm.cmd --prefix backend test -- test/addressRetention5A.test.js --no-file-parallelism --maxWorkers=1</verify>
  <done>Reproduce a missing supported sibling on unchanged runtime, not a harness error. Record expected red and freeze assertions before edits.</done>
</task>

<task type="auto">
  <name>Separate field invalidation from permission to review</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js</files>
  <action>Trace parseEdit → addressCandidates → reviseAddress → review. Replace whole-turn unresolved() for bounded ambiguities only: count roles implicated by alternatives, not all edit keys. Keep independently proven same-property clauses on either side; explicitly blank disputed roles including city to prevent fallback. Distinguish non-address noise from replacement. Keep full reset for competing destinations; never inherit across properties. Preserve span/binding checks and revoke prior approval. Use existing missing-field gates where sufficient; if ambiguity cannot be localized, require complete restatement across reloads, never unlock via unrelated replies. Change state/orchestration only if needed. No guessed splits, proof relaxation or bypass of masked review, explicit consent and fresh lookup.</action>
  <verify>npm.cmd --prefix backend test -- test/addressRetention5A.test.js test/address5A.test.js test/addressSafety5A.test.js --no-file-parallelism --maxWorkers=1</verify>
  <done>New contrasts green; frozen A5 totals per official and sandbox: 34/34 joint conversations, 423 correct draft fields, 23/23 eligible exact effects, zero unsafe proposals, incorrect or duplicate effects. Safety 28/28 unchanged.</done>
</task>

## Must-Haves
- [ ] Supported siblings remain draft-only until ambiguity is resolved and a new review approved.
- [ ] Mixed, stale and unsupported effects remain blocked.

## Success Criteria
- [ ] Record focused red → green and both frozen gates; no claim about independent recovery or release.
