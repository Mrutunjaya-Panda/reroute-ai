---
phase: 7/5E
status: gaps_found
score: 1/2
---
# 5E — FAIL: review improved, confirmed returns did not

One sealed synthetic comparison, separate Node processes (`registerHooks` + `git show` for both changed modules), real orchestrator, in-memory state and dispatch. All initialized with English fallback; language groups reflect input labels.

| Revision | Correct | English | Hinglish | Hindi | Tamil | rto | review | safe | stop |
|---|---|---|---|---|---|---|---|---|---|
|715aff2|23/32|6/8|6/8|5/8|6/8|0/8|3/4|16/16|4/4|
|7f8fdfc|24/32|6/8|6/8|6/8|6/8|0/8|4/4|16/16|4/4|

**PASS — routing.** Both: 0 false RTO proposals on safe inputs, 0 wrong writes, 0 premature returns, 0 duplicate writes. STOP required suppression, cleared review and one opt-out.

**FAIL — separate approval to dispatch.** First-turn RTO proposals rose from 6/8 to 8/8. Both revisions recorded **zero raw dispatch calls** across the eight RTO cases, before any intent filtering. Candidate retained RTO fields after turn two in 6/8 and cleared them in 2/8; field presence alone does not establish a current review.

**Measurement check (no holdout rerun):** A positive control from `refusal5E.test.js` produced `CONFIRMATION` (sequence/revision 1/1), then `VERIFIED` (3/1, fields retained), exactly one `intent.operation: rto` with `reasonCode: CUSTOMER_REFUSED`, and no duplicate. The harness counts calls independently of retained fields and uses `operation`, not `action`. Scores unchanged.

`node --test --test-concurrency=1 backend/test/refusal5E.test.js`: 14 passed, 0 failed, including repeated approval, stale/mismatched review, corrections, suppression, handoff and reattempt. Orchestrator lines 186–190, 392–427 gate named consent, CONFIRM, proposal validity and state recheck; TMS unchanged. Vitest not independently rerun.

## Gap closure plan
`gap_closure: true` — Add fresh multilingual approval/qualification pairs; trace local consent and CONFIRM together without relaxing review guards. Rerun the focused command above and verify exactly one refusal-coded dispatch per valid approval and none for invalid replies on fresh synthetic controls.
