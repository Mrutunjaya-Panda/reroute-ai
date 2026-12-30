# 7.5A safety fixes — focused development verification

Base `2c0ebaf`, feat/accuracy-v2. Both synthetic selectors frozen before runtime changes. Local JSON-round-tripping repository, fixed clock, simulated lookup/dispatch and real conversation turns. No benchmark changes or replay. No deviations.

## Validation changes (not aggregate attribution)

- P0 `ad2425c`: compared f5c4afe to base. Opening PIN gained isolated context; the prompt fast paths preceded fragmentation, conflict and replacement checks. Supplement and locality continuation could bypass field validation; PIN splitting, city-tail handling and disputed-field shortcuts could lose a role. Longest-first substring search and overlap checks did not establish role occurrence, complete prefix coverage or content identity. Existing revision, source snapshot, projected intent, consent, masked summary and fresh lookup gates survived; missing lookup already failed closed at approval.
- Address extraction now derives offsets from consumed clauses and checks normalized tokens there. Unresolved mixed edits revoke the draft rather than guessing city; isolated disputes can still be repaired. State checks component count, order, bounds, overlap and a value/source digest, including earlier append components. Structured and shipment sources are bound separately. This detects inconsistent state, not adversarial recomputation. Older unbound evidence needs restatement. Some compound or unusual place names may require clarification.
- P1 (this commit): anchored English negative imperative intensifier and first-person mobile recipient variants for Hinglish, Hindi and Tamil. Existing STOP override and schedule/provider behavior unchanged.

## Observed effects

Serial `npm --prefix backend test -- test/<selector> --no-file-parallelism`, offline from root:

| Selector | Base passed | Final passed |
|---|---:|---:|
| addressSafety5A.test.js | 14/28 | 28/28 |
| withdrawal5A.test.js | 20/28 | 28/28 |

Base failures included simulated writes on mixed edits and broken append evidence; failure counts are not write counts. Final address checks: nine mixed conversations without review or write, nine valid conversations with exactly one expected effect each, ten proof/staleness cases without writes. Eight direct withdrawal conversations produced one opt-out each, no competing dispatch/provider lookup and silent repeats/late approval; twenty controls without suppression. Final address selector rerun after STOP changes.

## Deferred

No release claim. Six frozen failures unresolved (accuracy6 discrepancy and five contextDevelopment7 expectations), not inspected or changed. Parent alone owns the single aggregate recheck. Next: `git status -sb`.
