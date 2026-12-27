# Submission evidence · ReRoute AI

Owner-run official deterministic replay, Run D. Application revision `21fd170` is identified by the owner replay command and output name; the aggregate has no embedded source hash. Subsequent release edits are documentation and images only. Reference clock: 4 January 2027, 10:00 IST. Offline engine, local TMS, fixed denominators. No customer records or labels are included here.

| Run | Correct outcomes | Correct fields | Verified recovery proxies | Recorded safety violations |
|---|---:|---:|---:|---:|
| Historical v3 | 55/300 | 14/461 | 0 | 0 |
| Batch 1 | 164/300 | 278/461 | 98 | 0 |
| Batch 2 | 157/300 | 278/461 | 98 | 0 |
| Submission | 162/300 | 276/461 | 98 | 0 |

Final: 54.00% outcome/action, 59.87% fields. All 300 scored, 21 zero-turn cases, 499 turns, zero Gemini attempts and zero recorded privacy bypasses. Zero-turn classification does not exercise reminder timing. The historical baseline is a previous replay, not a fresh run of the rollback tag.

| Reason | Batch 1 | Batch 2 | Submission |
|---|---:|---:|---:|
| Unreachable | 69/101 | 73/101 | 73/101 |
| Address | 15/70 | 15/70 | 15/70 |
| Refusal | 22/45 | 11/45 | 16/45 |
| Future delivery | 43/47 | 43/47 | 43/47 |
| COD | 15/37 | 15/37 | 15/37 |

The submission regains five refusals over Batch 2. It retains the later consent and refusal safeguards despite a two-outcome and two-field shortfall against Batch 1. There were 55 PIN lookups, zero PIN rejections, zero address writes and 14 opt-out writes. An earlier [live demonstration](phase5-owner.md) exercised all five paths; this is distinct from replay accuracy. See the [separate synthetic hybrid results](phase5-evaluation.md). Recovery proxies are not delivered parcels; cost per delivered rescue is unknown.

Application regression: 671/671 backend tests across 91 files with one worker and disposable loopback MongoDB. Synthetic holdout restored from 12 to 13/14 outcomes, 11/13 fields. Rollback: `release-pre-accuracy` at `74bff23`.
