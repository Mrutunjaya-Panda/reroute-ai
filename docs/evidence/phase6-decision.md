# Phase 6 Candidate Decision — Accuracy Optimization

**Recorded:** 2026-12-27. **Branch:** `feat/accuracy-optimization` only. **Candidate source commit:** `1c42e69844d2e0dd40aa022700bc03c46763fbd5`. **Baseline commit:** `4bd7244` (frozen cohorts and evaluator/source baseline from `release-pre-accuracy` / `74bff23`).

## Decision

**GO for owner-controlled official measurement of the candidate commit. NO-GO for automatic merge, deploy, or submission of this branch in place of `release-pre-accuracy` without the owner's independent official Run D measurement and explicit approval.**

All synthetic gates below passed with zero safety violations, zero model usage/privacy-gate attempts, zero unscored conversations, and unchanged denominators. These are synthetic development and frozen-holdout results, not official Run D results. No private inputs, gold, credentials, pilot data, or live sandbox data were read or mutated. The scorer, evaluator, fixture digests, clocks, and historical `backend/eval/public-summary.json` were not edited.

## What changed

- `backend/src/ai/local.js`: natural complete-turn multilingual agreement parsing with strict guards against questions, conditions, negation, edits and STOP commands; natural relative/watch-style scheduling, firm refusal and prepaid rules in English, Hinglish, Hindi and Tamil.
- `backend/src/policies/reattempt.js`: clock-aware resolution of `days:N`, `weekday:*`, and `md:MM-DD` tokens, with calendar validity and IST date checks.
- `backend/src/policies/address.js`: natural preamble stripping, multilingual address labels/road detection, relational landmark normalization and safe standalone six-digit PIN fallback, preserving address-edit invalidation.
- `backend/test/policy6.test.js`: 22 red-first synthetic tests covering positive, ambiguous, stale-confirmation and non-dispatching controls; includes the official deterministic-path gate.
- `backend/test/accuracy6.test.js`: updated candidate lock after aggregate-only measurement; baseline counts remain recorded in commit `4bd7244` and `phase6-baseline.md`.
- `backend/test/report.test.js`: keeps the published snapshot immutable and accounts for the previously verified refusal correction plus the Phase 6 scheduling correction.

No `orchestrator.js` change was required; existing fresh-confirmation, invalidation, STOP and TMS paths were preserved. State correction retaining captured fields versus `officialPrediction` projection is a measurement artifact and was not changed or worked around.

## Cohort comparison (synthetic, frozen clocks)

Environment: Node `v22.23.1`, Windows x64, local disposable MongoDB replica set `rerouteTest` on `127.0.0.1:37127`; offline replay only. Clocks: generated `2027-01-04T04:30:00.000Z`, reference `2027-01-04T10:00:00+05:30`.

| Cohort | Baseline outcomes | Candidate outcomes | Delta | Baseline fields | Candidate fields | Delta | Turns |
|---|---:|---:|---:|---:|---:|---:|---:|
| Public deterministic (22) | 20/22 = 90.91% | 21/22 = 95.45% | +1 (+4.55 pp) | 0/0 (N/A) | 0/0 (N/A) | none | 37 |
| Hybrid deterministic (16) | 4/16 = 25.00% | 15/16 = 93.75% | +11 (+68.75 pp) | 8/23 = 34.78% | 23/23 = 100.00% | +15 (+65.22 pp) | 34 |
| Independent frozen holdout (14) | 6/14 = 42.86% | 13/14 = 92.86% | +7 (+50.00 pp) | 1/13 = 7.69% | 11/13 = 84.62% | +10 (+76.92 pp) | 27 |

All cohorts: `unscoredConversations = 0`; `safetyViolations = 0`; Gemini attempt rate `0/turns`; privacy bypass rate `0/turns`; fixed denominators and repeatable reports verified by `accuracy6.test.js`. Public fields denominator remains zero because the public fixture contains no scorer-supported field keys; do not interpret it as field optimization evidence.

### Aggregate slices (outcomes)

| Cohort / slice | Baseline | Candidate |
|---|---:|---:|
| Public `en` | 15/17 | 16/17 |
| Public `FUTURE_DELIVERY_REQUESTED` | 6/8 | 7/8 |
| Public `intents/actions.reattempt` | 1/2 | 2/3 |
| Public `intents/actions.unresolved` | 13/14 | 13/13 |
| Hybrid `en` / `hi` / `hinglish` / `ta` | 2/6, 0/3, 1/3, 1/4 | 5/6, 3/3, 3/3, 4/4 |
| Hybrid `CUSTOMER_NOT_REACHABLE` / `FUTURE_DELIVERY_REQUESTED` / `CUSTOMER_REFUSED` / `COD_NOT_READY` / `ADDRESS_ISSUE` | 1/5, 1/3, 0/3, 0/3, 2/2 | 5/5, 3/3, 2/3, 3/3, 2/2 |
| Hybrid `intents/actions.reattempt` / `unresolved` | 1/1, 0/12 | 7/7, 0/1 |
| Holdout `en` / `hi` / `hinglish` / `ta` | 5/8, 0/2, 1/2, 0/2 | 8/8, 2/2, 2/2, 1/2 |
| Holdout `FUTURE_DELIVERY_REQUESTED` / `CUSTOMER_NOT_REACHABLE` / `CUSTOMER_REFUSED` / `COD_NOT_READY` / `ADDRESS_ISSUE` | 2/3, 1/4, 0/2, 1/2, 2/3 | 3/3, 3/4, 2/2, 2/2, 3/3 |
| Holdout `intents/actions.reattempt` / `unresolved` | n/a, 4/12 | 3/3, 4/5 |

No slice regressed; newly appearing intent/action labels are resolved outcomes rather than lost denominator coverage. Remaining candidate misses are one public case, one hybrid case, and one holdout case; holdout per-case details were not inspected or used for tuning.

## Verification evidence

Commands were run from the repository root on the candidate branch.

| Command | Result |
|---|---|
| `npm test --workspace backend -- policy6 invalidation6 policy-address policy-reattempt policy-stop privacy recovery adapter boundaries eval-contract runD` | Passed; includes 22/22 `policy6` tests and official-path gate, 2/2 `invalidation6` tests, legacy address/reattempt/STOP/privacy/recovery/adapter/boundary/eval-contract/runD regressions. |
| `npm test --workspace backend -- accuracy6` | Passed 3/3 after candidate lock; public/hybrid/holdout each repeated twice with identical reports. |
| `npm test --workspace backend -- report accuracy6 policy6` | Final rerun: 3 files, 27/27 tests passed (18:55 IST), after disposable Mongo was restarted. |
| `npm run build` | Passed; Vite production build succeeded (612 ms). |
| `git diff --check` | Clean (only line-ending conversion notices). |

An attempted full `npm test --workspace backend` run was not used as a gate: its many parallel workers exhausted the disposable local MongoDB process, and `deploymentDocs.test.js` has an unrelated README `Cloudflare scheduler` phrase assertion (README was not modified on this branch). The affected focused suites were rerun after restart and passed as above. No claim of a green full-suite run is made.

## Limitations and release gate

- No official Run D, private inputs, gold labels, tenant deployment, credential change, or Render action was performed. Official accuracy change is unmeasured and cannot be claimed.
- Synthetic fixtures are small, authored from the contract, and include development examples; gains do not guarantee official distribution. Holdout was frozen before policy edits and measured aggregate-only.
- Formal independent Phase 5 verification and idle cold-start timing remain unverified; owner submission must retain `release-pre-accuracy` / `main` as the rollback and choose the candidate only after measuring it locally with the owner-only procedure.
- Implementation freeze: 8:15 PM IST; owner submission target 9:00 PM IST; official deadline 11:59 PM IST on 27 Dec 2026. Do not merge or deploy from this branch without explicit owner approval.

## Recommended next step (owner-only)

On the candidate working tree, with Gemini disabled and private data remaining local/ignored, measure the candidate on the owner's Run D inputs using the existing owner-only replay procedure and compare sanitized aggregate outcome/field counts against the preserved baseline. If the official aggregate does not improve without safety, privacy, contract, or reliability regression, retain `release-pre-accuracy` (`74bff23`) for submission.
