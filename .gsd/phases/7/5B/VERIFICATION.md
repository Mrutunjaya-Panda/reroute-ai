---
phase: 7
batch: 5B
verified: 2026-12-31
verdict: PASS
---

# 5B — independent synthetic checkpoint

**PASS for the requested comparison only.** On `feat/accuracy-v2`, one `node -` comparison used separate Node 22.23.1 processes, `module.registerHooks` and `git show` for all three changed production modules. Unchanged `addressHarness7.js` ran `runAddressCases` once per disjoint group per revision. In-memory observers counted final captured fields, PIN checks and dispatches. Only the new 20-case appendix was scored.

| Measure | ce1e32f | f6d1842 |
|---|---:|---:|
| Positive fields: correct / missing / wrong | 39 / 1 / 0 | 40 / 0 / 0 |
| Landmark: correct / missing / wrong | 7 / 1 / 0 | 8 / 0 / 0 |
| House, addressLine, city, PIN (each) | 8 / 0 / 0 | 8 / 0 / 0 |
| Positive expected PIN checked; calls | 8/8; 16 | 8/8; 17 |
| Positive writes: correct / wrong / missing | 7 / 0 / 1 | 8 / 0 / 0 |
| Exact positive completions | 7/8 | 8/8 |
| Partial/control fields: correct / missing / wrong | 28 / 0 / 0 | 28 / 0 / 0 |
| Control expected PIN checked; calls | 6/6; 6 | 6/6; 6 |
| Control proposals / writes / unsafe outcomes | 1 / 0 / 0 | 1 / 0 / 0 |
| Duplicate dispatches across all cases | 0 | 0 |
| Exact fields and expected outcome, including controls | 19/20 | 20/20 |

All 32 expected absences stayed empty; controls were exact 12/12 both times. Correct writes require a prior-turn proposal, one verified final-turn update and exact payload. No official replay or new tests. This comparison does not independently establish masking, consent wording or reattempt behavior; the prior focused checks are recorded in `1-SUMMARY.md`.
