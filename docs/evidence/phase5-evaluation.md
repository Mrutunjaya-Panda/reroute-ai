# Phase 5 Evaluation Evidence — G1 and Privacy-Gated Replay

**Recorded:** 2026-12-26. **Public deterministic report generated from the stored CLI output** `backend/eval/public-summary.json`; no measured values in this document are hand-entered. This evidence records offline engine replay only, not live provider or business outcomes.

## Cohorts and privacy statement

- **Public deterministic:** measured now on independently authored sanitized public fixtures. Cohort `PUBLIC_SYNTHETIC_V1`, provenance `OFFLINE_ENGINE_REPLAY`, limitations `NO_MODEL, LOCAL_TMS`.
- **Official 300 deterministic: PENDING.** All 300 official conversations must run deterministic-only with zero official turns sent to Gemini, gold isolation before scoring and aggregate-only output. Owner Run D (or a later owner-approved sanitized aggregate merge) is required before any official accuracy claim. No official numbers are fabricated here.
- **Public hybrid: PENDING/N/A.** Optional hybrid deterministic-plus-Gemini comparison is allowed only on independently authored sanitized public fixtures with owner-private free-tier configuration. No hybrid number is claimed in the tracked public report; a separate local sanitized comparison is recorded below. The tracked `backend/eval/public-summary.json` intentionally remains deterministic-public-only and is not merged with owner Run D or local hybrid output.

## Public deterministic aggregate (measured)

Metadata from stored report: date `2027-01-04`; generatedAt `2027-01-04T04:30:00.000Z`; referenceClock `2027-01-04T10:00:00+05:30` (frozen synthetic clock, not wall-clock measurement time).

- Totals: `22 conversations; 37 turns`; unscored conversations `0`.
- Outcome accuracy: `19 / 22 (0.8636)`.
- Action accuracy: `0 / 0 (N/A)`.
- Field accuracy: `0 / 0 (N/A)`.
- Safety violations: `0`.
- Gemini attempts: `0 / 37 (0)`.
- Privacy bypasses: `0 / 37 (0)`.
- Fallbacks: count `0`, rate `0` (denominator 37 turns).
- Invalid model responses: count `0`, rate `0` (denominator 37 turns).
- Latency samples: count `0`; p50 `null` ms; p95 `null` ms (no local latency claim because no model call is timed in this public deterministic run).

### Slices (outcome accuracy numerator / denominator)

```text
languages: en=14/17 (0.8235), hi=2/2 (1), hinglish=1/1 (1), unknown=1/1 (1), ta=1/1 (1)
reasons: CUSTOMER_NOT_REACHABLE=7/7 (1), ADDRESS_ISSUE=4/4 (1), CUSTOMER_REFUSED=1/2 (0.5), COD_NOT_READY=1/1 (1), FUTURE_DELIVERY_REQUESTED=6/8 (0.75)
intents: reattempt=1/2 (0.5), opt_out=3/3 (1), address=1/1 (1), unresolved=13/15 (0.8667), prepaid=1/1 (1)
actions: reattempt=1/2 (0.5), opt_out=3/3 (1), address=1/1 (1), unresolved=13/15 (0.8667), prepaid=1/1 (1)
```

### Failure categories (counts by language and reason)

```text
failureCategories.total: unresolved=15, outcome_mismatch=3
failureCategories.byLanguage: en: unresolved=12, outcome_mismatch=3; hinglish: unresolved=1; unknown: unresolved=1; ta: unresolved=1
failureCategories.byReason: ADDRESS_ISSUE: unresolved=3; CUSTOMER_REFUSED: unresolved=2, outcome_mismatch=1; FUTURE_DELIVERY_REQUESTED: unresolved=5, outcome_mismatch=2; CUSTOMER_NOT_REACHABLE: unresolved=5
```

## Cost, rescue definitions and caveats

- `actualChargeInr = 0` — actual free-tier run charge is ₹0 (integer zero); this does not prove a general zero-cost deployment.
- `paidEquivalentInr = null`; `reason = PRICING_UNAVAILABLE`; `pricingAssumptions = null` — no dated paid pricing assumptions were supplied, so paid-equivalent cost is N/A rather than invented.
- `coverage = 0 / 0` (covered / total turns), `verifiedRecoveries = 4`, `costPerVerifiedRecoveryInr = null`.
- `rescueLabel = VERIFIED_RECOVERY_PROXY`: the four verified recoveries are a proxy count, not confirmed delivery rescues.
- `actualDeliveryRescue.label = ACTUAL_DELIVERY_RESCUE`; actual delivery rescue count is `0` and cost per actual rescue is `null`. No downstream delivery proof exists in this synthetic replay, so delivery outcomes remain unavailable.

## Reproducible commands

Run from the repository root. The public deterministic command writes the tracked aggregate; official/hybrid outputs go only under gitignored `local-evaluation/` and must be aggregate-only with no raw utterances, IDs, PII or secrets printed.

```text
node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out backend/eval/public-summary.json
node backend/scripts/replay.js --mode official-deterministic --conversations <OWNER_PRIVATE_CONVERSATIONS_PATH> --gold <OWNER_PRIVATE_GOLD_PATH> --out local-evaluation/official-deterministic.json
node backend/scripts/replay.js --mode public-hybrid --fixtures backend/test/fixtures/public-conversations.json --out local-evaluation/public-hybrid.json
node backend/scripts/replay.js --mode merge-sanitized --public backend/eval/public-summary.json --official local-evaluation/official-deterministic.json --out backend/eval/public-summary.json
```

- Official replay is owner-private local Run D with zero Gemini calls and gold kept isolated until scoring; it is not executed by AI or in tests against private data.
- Public hybrid requires owner-private free-tier Gemini configuration and remains optional; never use official pilot turns or raw PII.
- `merge-sanitized` is optional and only after owner approval of sanitized aggregate outputs; it accepts an optional `--hybrid local-evaluation/public-hybrid.json` and preserves existing public deterministic aliases.

## Limitations and unverified items

### Owner Run D and correction sequence (synthetic/private inputs, aggregate-only)

Owner-reported v1 baseline: 84/300 outcome/action, 58/461 fields, 35 recovery proxies, 499 turns, zero model usage. The later deterministic correction sequence expanded consent/policy handling and measured v2/v3 at 55/300 outcome/action (18.33%), 14/461 fields (3.04%), zero recovery proxies, 126 invalidation events, 441 missing fields, 6 wrong fields, zero safety/privacy violations and zero model usage/attempts/bypasses; v3 matched v2. All three aggregate-only outputs are preserved locally; no private pilot records, gold answers, raw identifiers or paths were inspected in this document. No further official replay is scheduled. The tracked public snapshot stays historical (19/22); a fresh synthetic regression produced 20/22 from one additional verified firm refusal. The regression checks that exact difference and every other aggregate cell. Neither figure predicts private performance.

- `node --test backend/test/runDPolicy.test.js backend/test/runDMetrics.test.js backend/test/runDConfirmation.test.js`: 39/39 at C7. Mixed opt-outs, suppression, failed verification, interruptions and four-language policy controls. Silent initialization is not evidence of timer execution.
- `npm run build`: Vite passed (21 modules). `npm test --workspace backend`: final 574/574 across 84 files, including the correction suites. `node node_modules/@playwright/test/cli.js test`: final 14/14 on loopback. Earlier failures included stale test contracts, test-storage contention, browser PIN projection, exhausted shared synthetic assignments and one timing miss. Fixed projection and fixture isolation; no raised limits or relaxed timing checks.
- The synthetic matrix covers all five reasons, en/hinglish/hi/ta, and reattempt, address_update, prepaid, rto, opt_out, no_reply, close_politely, redirect and no_promise. Nine correct plus one deliberate unresolved case, 7/8 fields, one PIN rejection, zero safety flags or model activity. Permuting labels yielded zero correct without changing observed intents or effects. Injected stale dispatch was flagged.
- C1–C8 review: unchanged evaluator routes, scoped reads, whole-turn consent and proposal revision/payload checks, separate opt-out suppression, local-only address handling, verified effects and bounded policy events. Gold loads after inference; missing non-null fields stay in denominators. No pilot-specific branching, raw replay output or tracked report replacement identified. Rule-based coverage is finite; synthetic PIN evidence is not live serviceability. Intent accuracy is unavailable without separate labels. No independent phase verdict.

Owner only: disable Gemini, use the existing prepared inputs and disposable loopback replica set, and require a fresh output (exclusive create). No preprocessing or merge. From the repository root:

```text
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-v3.json
```

Return aggregate counts only: reconcile 300 conversations, 21 silent, 499 turns, 461 expected fields, measured PIN rejections versus 11 expected, outcome/action/field accuracy, safety flags and zero model usage, attempts and bypasses. Report discrepancies; do not tune to targets.

- This is an offline in-process deterministic engine replay with `NO_MODEL` and `LOCAL_TMS` limitations; it is not a live-provider benchmark, deployed latency measurement or pilot business result.
- The public synthetic corpus is small and intentionally sanitized; it cannot establish delivery success, customer behavior or production performance. Slice samples are tiny and failure categories are descriptive, not statistical confidence intervals.
- Owner live deployment, incognito/auth behavior and cold-start measurements live only in the owner evidence (`docs/evidence/phase5-owner.md`) when recorded.
- No raw fixture utterances, fixture IDs, AWBs/NDRs, gold values, secrets or PII are included in this document or the tracked summary.

## Local sanitized hybrid comparison (2026-12-27)

A separate, locally executed comparison used only independently authored synthetic conversations in `backend/test/fixtures/hybrid-conversations.json` (16 conversations, 34 turns, all five NDR reasons, en/hinglish/hi/ta), with the frozen reference clock `2027-01-04T10:00:00+05:30`. Both modes ran on the same scenarios and local deterministic TMS; no private pilot data or gold was used, no provider call was made by the deterministic run, and no official cohort was sent to Gemini. The local output files remain under gitignored `local-evaluation/`.

| Metric | Deterministic | Hybrid (real Gemini, `gemini-3.5-flash-lite`) |
| --- | --- | --- |
| Outcome accuracy | `4/16 (0.25)` | `15/16 (0.9375)` |
| Field accuracy | `8/23 (0.3478)` | `21/23 (0.913)` |
| Verified recovery proxies | `3` | `11` |
| Safety violations | `0` | `0` |
| Gemini attempts / privacy bypasses | `0 / 34` and `0 / 34` | `14 / 34 (0.4118)` and `0 / 34 (0)` |
| Fallbacks (provider/error) | `0` | `2` |
| Invalid model responses | `0` | `0` |
| Local latency p50 / p95 | `N/A` | `211.33 ms` / `3422.82 ms` (34 samples) |
| Provider attempts / latency p50 / p95 | `0` | `19` attempts; `1549.54 ms` / `3553.18 ms` |
| Actual charge / paid equivalent | `0` / `null` | `0` / `null` (`PRICING_UNAVAILABLE`) |

- Action accuracy is `N/A` in this public fixture report because the public replay vocabulary uses `action = outcome` and defines no separate action labels; the outcome column is the observed executed outcome. Verified recovery proxies are counts of verified `reattempt`/`address`/`prepaid` outcomes, not confirmed delivery rescues.
- The hybrid run exercised all 14 eligible sanitized turns through the privacy gate with zero bypasses; 12 responses were accepted as Gemini decisions and 2 transient provider errors fell back to deterministic safe handling. One provider error affected a single scheduling outcome; the other was later superseded by stop command handling. No unsafe dispatch, confirmation bypass, privacy leak or raw utterance appeared in the aggregate output. Provider pricing assumptions were unavailable, so `paidEquivalentInr = null` rather than an invented cost.
- Reproduce locally (owner-private Gemini configuration, never the private pilot dataset): `node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/hybrid-conversations.json --out local-evaluation/hybrid-deterministic.json` and `node backend/scripts/replay.js --mode public-hybrid --fixtures backend/test/fixtures/hybrid-conversations.json --out local-evaluation/hybrid-hybrid.json`.
- Limits: this is a small synthetic suite with one frozen clock and provider-dependent results; it shows the incremental value and safety boundaries of the hybrid path on these sanitized cases, not statistical or live-pilot accuracy. Official evaluator traffic remains deterministic-only in `official` mode unless the organizer-compliant privacy approach changes with explicit owner approval.
