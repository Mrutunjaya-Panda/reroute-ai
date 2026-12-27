# Phase 6 — Astra handover | 27 Dec 2026

**Batch 1 complete. Wait for explicit Batch 2 approval. Release blocked.** Branch `feat/accuracy-optimization`; evaluated source `1c42e69844d2e0dd40aa022700bc03c46763fbd5` at documentation tip `2d41dfc`. Keep `main` and `release-pre-accuracy` at `74bff23`. No merge, deployment, live writes, environment or credential changes.

## Owner Run D — sanitized results

Historical v3 → candidate, official deterministic offline replay, 300 scored, 499 turns, reference `2027-01-04T10:00:00+05:30`. Improvement established against v3; no fresh replay of the exact stable release. Supersedes the pending measurement in [the synthetic decision](evidence/phase6-decision.md).

- Outcome/action (same prediction): 55 → 164/300 (18.33% → 54.67%, +36.33 pp). Fields: 14 → 278/461 (3.04% → 60.30%, +57.27 pp). Deltas from counts. Missing 441 → 160; wrong 6 → 23; invalidations 126 → 37.
- Correct by reason: address 15 → 15/70; unreachable 23 → 69/101; refused 11 → 22/45; future 0 → 43/47; COD 6 → 15/37. English 16 → 57/94; Hinglish 12 → 35/88; Hindi 16 → 41/69; Tamil 11 → 31/49.
- All 136 misses unresolved. Silent inputs scored 21/21: `backend/eval/replay.js` maps initialized sessions without turn events to no reply; this does not test timed reminders. `backend/eval/scorer.js` groups 91 unsupported fields under other. Preserve all denominators.
- Zero recorded safety violations, unsafe dispatches/replies, unverified actions, model attempts or privacy bypasses. ₹0 model charges; 98 recovery proxies, no measured cost per delivered rescue. Focused consent, privacy, STOP, recovery and dispatch checks passed 58 + 19; full suite not certified. Use one worker after Windows paging failures.

## Batch 2 queue — after approval only

Use fresh failing synthetic tests before changes. Counts indicate exposure, not promised gains. Preserve fresh consent, suppression, idempotency and validation. Never tune on private data or holdout cases.

1. **Safety blocker** (low effort, medium risk): synthetic negated and conditional returns both triggered cancellation intent in `backend/src/ai/local.js`; no unauthorized write demonstrated. Test proposal and dispatch in `backend/src/conversation/orchestrator.js`, including stale consent and the opt-out gap (14/15 correct).
2. **Address** (medium–high effort, high risk): 55 misses, 55 lookups, zero writes/rejections. PIN 55/55, landmark 45/55, line 0/55, rejection field 0/11. Isolate `backend/src/policies/address.js` capture vs replay projection and `backend/eval/deterministicTms.js` restricted catalogue/synthetic city. Cause unresolved; do not relax validation or change evaluator.
3. **Closure/redirect** (20 + 15 misses, medium effort/risk): trace policy vs projected outcome. Then prepaid (22, medium/medium), firm refusal (15, medium/high), scheduling (8, low–medium/medium). Include Hinglish controls throughout (53 overlapping misses).

## Commands from root — historical replay outputs already exist

Owner only: both commands below already ran. Agents must not run them or access inputs/gold. Preserve outputs; any newly authorized owner replay requires a new filename. Local mock TMS and disposable `rerouteTest` on `127.0.0.1:37127` only.

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-v3.json
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p6-candidate.json
```

Synthetic regression commands:

```powershell
npm test --workspace backend -- runDConsent runDConfirmation policy-stop privacy recovery idempotency policy6 invalidation6 --maxWorkers=1
npm test --workspace backend -- actions.test.js dispatch.test.js --maxWorkers=1
```

## Archived pre-evaluation handover — historical instructions only

`feat/accuracy-optimization` starts at `main` = `release-pre-accuracy` = `74bff23`. On 27 Dec 2026 at 17:54 IST: 186 min to 21:00 submission target, deadline 23:59. Recheck time. Spend 30 min on audit, 75 on one evidenced fix, 30 on comparison. Freeze by 20:15; reserve 45 minutes for owner submission. Fall back to stable if late. Never merge or deploy without explicit approval.

## Requirements and evidence

Basis: project brief, [sanitized kickoff and pilot discovery](discovery.md), [contract](evaluator-contract.md), [architecture](../ARCHITECTURE.md), [TMS notes](tms-contract-notes.md), [live evidence](evidence/phase5-owner.md), [evaluation](evidence/phase5-evaluation.md). Raw transcript, cases and labels not reviewed. Separate G1/G2 weighting unconfirmed. Project and 20-minute walkthrough each 50% per brief.

|Area|Implementation and evidence|Status / priority|
|---|---|---|
|M1 10|Discovery covers people, workflow, metrics, scope and risks|Implemented; two-page print fit unconfirmed.|
|M2 15|`jobs/sync`, `tms/{adapter,retry,scheduler}`, `db/budget`, `actions`; 2,000 live queue rows|Pagination verified; throttling, jitter, 429/500/timeouts, idempotency and lost-response reconciliation tested offline. Preserve.|
|M3 20|`conversation/{orchestrator,state,templates}`, `ai/local`, `policies`; five live starts and confirmations, four languages|Partial, top priority: structured capture, correction, consent, abuse/refusal. Test reminder then handoff separately from no-reply label.|
|M4 15|`db/actions`, `db/timeline`, `actions/dispatch`; independent evaluator GET, five browser VERIFIED results|Live examples verified; duplicate/restart/lost response use offline evidence.|
|M5 15|`db/operations`, `browser/metrics`, `routes/ops`; full queue, filtered conversations, takeover, reply, pause|Live functionality verified; denominators and time windows need regression.|
|M6 10|`ai/privacy`, `policies/{stop,safety}`, projections; input rejection, persisted STOP|Partial live. Test no outgoing turn/job after ACK, masking, no refund/discount promises and isolation.|
|Engineering 15|Public links, README, architecture, AI log, setup, contract tests|Implemented; idle timing unconfirmed. Keep demo access private.|
|G1|300 deterministic, `eval/scorer.js`, cost report|Measured; low accuracy. Cost per actual rescue unavailable without confirmed delivery denominator.|
|G2|`config/brand.js`, brandPolicy tests|Language/action policy implemented. Tone rendering unconfirmed.|
|Bonus|Live PIN correction and rejection; Hindi/Tamil templates and browser switching|PIN verified, script quality partially verified. Voice missing/deferred.|

## Aggregate diagnosis — do not infer individual cases

Official v2/v3: 55/300 outcome/action (18.33%), 14/461 fields (3.04%), 499 turns, zero recovery proxies, zero recorded safety/privacy violations. v1 84/300, 58/461, 35 proxies: audit consent/measurement changes; never roll back safeguards to recover points. Separate synthetic hybrid 15/16 outcomes, 21/23 fields, 11 proxies vs same synthetic deterministic 4/16, 8/23. No direct official/hybrid uplift. Official mode blocks Gemini. Synthetic action labels may be N/A.

v3 correct/support: scheduling 0/97, address 0/55, prepaid 0/31, return 0/26, opt-out 14/15, polite close 0/20, redirect 3/18, no-promise 17/17, silence 21/21. 245 unresolved. Reasons: future 0/47, unreachable 23/101, address 15/70, refusal 11/45, COD 6/37. Languages: Hinglish 12/88, English 16/94, Hindi 16/69, Tamil 11/49. Separate margins, not joint counts.

1. **Trace field loss.** 108 observed reschedule intents, day offset and slot each 0/97. Overall 441 missing, six wrong, 126 invalidation events. Synthetic function probe: `state.applyCorrection(state,{})` retains date/slot but `eval/replay.js:officialPrediction` clears all fields on invalidation without a replacement draft. Possible measurement divergence; frequency and intended scoring semantics unknown. Trace actual state, draft, proposal revision, consent, approval, POST and effect on synthetic turns. Never approve stale data.
2. **Locate the pre-dispatch bottleneck.** 14 opt-out writes, zero other writes, zero unverified events. No evidence retries explain the collapse. Contrast complete consent, ambiguous replies, affirmative edits and conversations ending before approval. Replay supplies no extra consent. Check local refusal/prepaid routing (zero observed each), safety precedence and polite exits.
3. **Address coverage.** Nine PIN lookups, zero rejected. Fields correct: line1 0/55, landmark 5/55, PIN 9/55, reject flag 0/11, other 0/91. `eval/deterministicTms.js` defaults to three serviceable PINs and one rejection; unknown is distinct. Check synthetic city, joining, punctuation and types. `scorer.js` uses strict equality for non-null expected fields; `officialPrediction` emits six named keys. Report unsupported keys separately, never adjust scoring.
4. **Replay limits.** `runOfficialDeterministic` maps string/text turns, seeds synthetic COD, freezes 2027-01-04T04:30Z, disables auto-drain and joins gold by ID after inference. Action mirrors outcome. Audit ID coverage, denominators and silent cases. Public replay differs; use synthetic official-path tests for parity.

## Execution from repository root (Node 22, PowerShell)

Follow [6.1](../.gsd/phases/6/1-PLAN.md) then [6.2](../.gsd/phases/6/2-PLAN.md). Disposable `rerouteTest` only per [test storage](test-storage.md). No cloud DB, credentials, raw data, external writes, paid calls or live config. Freeze unseen independent cases before fixing. Keep original evaluator, reports, labels, fixture digests and clocks intact. Use fresh ignored outputs. Run separately:

```powershell
git status -sb
npm test --workspace backend -- runD officialReplay replayCli publicHybrid
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out local-evaluation/p6-before-22.json
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/hybrid-conversations.json --out local-evaluation/p6-before-16.json
npm test --workspace backend -- policy-stop privacy recovery adapter boundaries eval-contract brandPolicy hybridPolicy
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out local-evaluation/p6-after-22.json
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/hybrid-conversations.json --out local-evaluation/p6-after-16.json
npm run test:e2e
git diff --check
```

Tracked 19/22 vs fresh 20/22 is documented; compare fresh to fresh. Preserve v1–v3. Optional owner-only candidate measurement after freeze using existing prepared inputs; agents must not access private inputs or run this command:

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p6-candidate.json
```

Require same 300 cases/499 turns/21 silent, 461 fields, same scoring, zero official model use. Share aggregates only. No official improvement claim without comparable evidence. Report regressions and denominator changes. Keep both evaluator POST contracts exact, address capture local and Gemini mocked for tests. No holdout tuning. End with evidence and owner release decision.
