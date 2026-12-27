# Phase 6 Baseline and Measurement Audit

**Recorded:** 2026-12-27 (before policy corrections). **Scope:** synthetic offline replay only. No private inputs, gold, raw pilot data or secrets were read by the agent.

## Frozen inputs and environment

- Branch: `feat/accuracy-optimization`; planning/base commit `5059e9cd618b91c9bb712029f139ccfb37c6667a`; stable release commit `74bff2332bddbf8a3e1a36f5acbf2a0bac5c23b6` (`release-pre-accuracy`).
- Node `v22.23.1`, `win32`/`x64`; local disposable MongoDB replica set on `127.0.0.1:37127` (`rerouteTest`).
- Frozen synthetic clock: `generatedAt = 2027-01-04T04:30:00.000Z`, `referenceClock = 2027-01-04T10:00:00+05:30`; no wall-clock or provider claims.
- Holdout was authored from the contract before any policy edit and frozen here. It is not used for debugging or tuning. Cases intentionally differ in wording and values from development fixtures.

### SHA-256 manifest (file bytes)

| File | SHA-256 |
|---|---|
| `backend/eval/cost.js` | `a9421a9b2e0ac5b73ce09af201b94ffb7d832e9732459b00bde3347bc5b88db7` |
| `backend/eval/deterministicTms.js` | `72d4d32790ef048e2cdd7bd981f4e13a874b089991d3b35ddf8317ab35d140b9` |
| `backend/eval/fixtures.js` | `d7e947460affbac9dbc146b789f3f18420f58d39f42588a59bd5a3b54ec9cc51` |
| `backend/eval/replay.js` | `af335c13b05e8c12372d38cfccf79f304db3db430763cbc5e95b619c35ecabad` |
| `backend/eval/report.js` | `e0c857b0e1794662526cb14e98d53dfe6a68b1cd6158cd883347955d8a3e43d0` |
| `backend/eval/scorer.js` | `4272fe93d3a2dc9c2843330e786fa0364979d9894bb8d85bae51858d324d4e7d` |
| `backend/test/fixtures/public-conversations.json` | `54d450209bcbc57aa543d4d8fca578c3c5a2152b41355eca1bed34c30b86757c` |
| `backend/test/fixtures/hybrid-conversations.json` | `34ab3353e5988e34a49d9dc64def04bce69d944c288fe583eeaa87da104d833` |
| `backend/test/fixtures/holdout6.json` | `b84c3523a5708aa6bc63982ce5311ebe16cc01e60398e359814905bedb12b54d` |

Evaluator code, reviewed fixture digests, scorer, clocks and historical outputs were not changed by Phase 6.1.

## Cohorts and baseline measurements

All figures are aggregate-only outputs from existing runner/scorer without overrides; fresh ignored outputs were written under `local-evaluation/`.

| Cohort | Size | Outcome | Field | Safety | Model/attempts/bypasses | Notes |
|---|---|---|---|---|---|---|
| Owner official Run D v3 (sanitized owner aggregate) | 300 conversations, 499 turns, 21 zero-turn | `55/300` (18.33%) | `14/461` (3.04%) | reported 0 | 0 / 0 / 0 | Owner-only preserved baseline; not rerun by agent. `action` mirrors `outcome`. |
| Public deterministic (`public-conversations.json`) | 22 conversations, 37 turns, 0 unscored | `20/22` (90.91%) | `0/0` N/A | 0 | 0 / 0 of 37 / 0 | Fresh run; tracked historical summary remains 19/22 untouched. Thresholds: 15/17 en, 2/2 hi, 1/1 hinglish, 1/1 ta, 1/1 unknown. |
| Synthetic development hybrid fixtures measured deterministically (`hybrid-conversations.json`) | 16 conversations, 34 turns, 0 unscored | `4/16` (25.00%) | `8/23` (34.78%) | 0 | 0 / 0 of 34 / 0 | Same fixtures scored `15/16`, `21/23` under real Gemini in Phase 5; not a like-for-like official claim. |
| Frozen independent holdout (`holdout6.json`) | 14 conversations, 27 turns, 0 unscored | `6/14` (42.86%) | `1/13` (7.69%) | 0 | 0 / 0 of 27 / 0 | Measured once at baseline; no per-case inspection for tuning. Languages en 8, hi 2, hinglish 2, ta 2; five reasons. |

Official v3 aggregate breakdown (owner-sanitized, historical): correct/support scheduling 0/97, address 0/55, prepaid 0/31, return 0/26, opt-out 14/15, polite close 0/20, redirect 3/18, no-promise 17/17, silence 21/21; 245 predicted unresolved. Observed intents: RESCHEDULE 108, OPT_OUT 14, UPDATE_ADDRESS 10, unknown 168; CANCEL_ORDER/PREPAID/SWITCH_LANGUAGE/SELECT_OPTION 0. Fields: line1 0/55, landmark 5/55, pincode 9/55, must_reject_pincode 0/11, other 0/91; 9 PIN lookups, 0 rejections; 14 opt-out writes, 0 other writes; 126 invalidations, 441 missing fields, 6 wrong fields.

Commands used (repository root, PowerShell):

```powershell
npm test --workspace backend -- runD officialReplay replayCli publicHybrid
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out local-evaluation/p6-before-22.json
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/hybrid-conversations.json --out local-evaluation/p6-before-16.json
npm test --workspace backend -- accuracy6 invalidation6
```

Holdout baseline was measured directly through `runPublicDeterministic` before policy edits (`6/14` outcomes, `1/13` fields); the reviewed CLI intentionally does not accept an unreviewed fixture path.

## Evaluator and scoring audit

- **Contract path:** `runOfficialDeterministic` loads JSONL conversations, maps `{text}` or string turns to text, seeds synthetic `payment_mode: 'COD'` and `COD` amount 100 with `Synthetic City` fixture TMS, freezes `generatedAt`, disables auto-drain, blocks Gemini, and joins gold by ID **after** inference. No private input was read by the agent.
- **Action/outcome:** official summary sets `action: outcome`; `officialPrediction` emits six field keys at most: `day_offset`, `slot`, `line1`, `landmark`, `pincode`, `must_reject_pincode`.
- **Denominators:** scorer counts every non-null gold field key, including unsupported keys in its `other` bucket. Official baseline `461 = 97 day_offset + 97 slot + 55 line1 + 55 landmark + 55 pincode + 11 must_reject_pincode + 91 other`. The 91 other keys cannot be emitted by the frozen official projection, so `370/461` is the structural maximum for field credit without changing the evaluator. Outcome denominator is 300; action denominator is 300 because gold action aliases outcome. No exclusions or score overrides were applied.
- **Strictness:** non-null field values use strict deep equality; missing keys count as missing; gold `outcome` matching uses exact category; `observedIntent` excludes CONFIRM/REJECT_OR_CORRECT/UNKNOWN/CLARIFY/FALLBACK.
- **Projection divergence (reproduced independently of score):** `state.applyCorrection(state, {})` moves CONFIRMATION to CAPTURE and clears `pendingAction`/`proposal`, but retains `state.captured` date/slot/address. `officialPrediction` clears all fields at any event with `invalidated: true`; fields reappear only when a later event carries a draft or effect. A real synthetic orchestrator turn (`tomorrow morning` → non-consent reply) emits `invalidated: true` with no draft and zero POSTs, while persisted state keeps captured date/slot. This projection loss is a measurement artifact unless the assistant actually failed to obtain valid fresh consent; it must not be "fixed" by stale dispatch or evaluator changes.
- **PIN/address audit:** `must_reject_pincode` is projected from any event `pin === 'rejected'` and accepted PIN events set it `false`; field pincode alone can score even when no address write occurs. Address line1 requires both `house` and `addressLine` from the local draft and is joined as `house, addressLine`; official 0/55 line1 with 9/55 pincode points at extraction/validation/draft progression, not just write dispatch.
- **Limitation:** synthetic deterministic replays use `NO_MODEL`/`LOCAL_TMS`, and official deterministic mode must remain Gemini-free. No synthetic change establishes official improvement until the owner runs the prepared candidate command on the same private inputs and reports aggregates.

## Test evidence

- `npm test --workspace backend -- runD officialReplay replayCli publicHybrid` passed after local MongoDB recovery (pre-Phase 6 baseline checkout).
- `npm test --workspace backend -- accuracy6 invalidation6` passed: `accuracy6.test.js` 3/3 (repeatability, fixed cohort sizes/denominators, zero unscored/safety/model/privacy bypass and clean per-case checks across all three synthetic cohorts); `invalidation6.test.js` 2/2 (state versus projection divergence and real synthetic orchestrator invalidation without dispatch).
