---
phase: 7
plan: 1
batch: '1.1'
status: candidate
---

# Directed requests in context

Executed on `feat/accuracy-v2` from `8f9d49c`. Three local tasks complete; Batch 1 remains open.

| Task | Revision | Evidence |
| --- | --- | --- |
| Freeze independent controls and turn recorder | `0cdcdf9` | 68 collected, 42 passed, 26 assertion failures. Withdrawal 15/26 (missed directives, contact timing), switch 9/19 (missed targets and false conditional/report choices), prepaid 18/23 (missed choices and availability false positive). No setup failures. |
| Shared request frames, withdrawal and contact timing | `82aad23` | 26/26 withdrawal passed; 42 excluded by group filter. |
| Language target and COD evidence | Commit containing this summary | 68/68 passed, no skips. `git diff --check` exit 0; line-ending warnings only. |

Verification: `npm.cmd test --workspace backend -- test/requestScope7.test.js --maxWorkers=1 --no-cache` (task 2 added `-t withdrawal`). Serial, offline, fixed-clock in-memory orchestrator with simulated repository, jobs, limited-brand policy and dispatch. The controls check suppression at dispatch, cancellation, ACK then silence, retained language, correction, private address handling and a current proposal before a separate payment confirmation. No service, DB or protected data accessed.

`requestScope.js` retains original offsets and weak links while annotating speaker, timing, conditions and polarity. `stop.js` binds normalized directives to contact objects; `language.js` removes recognized choice spans from the raw edit; `local.js` filters contact timing and requires positive payment evidence. No dispatch, consent, eligibility or model authority changes.

Limitations: reviewed vocabulary and clause boundaries cannot cover all dialects, punctuation, implied actors or competing intentions. Latin-script reply checks establish script and retained target, not translation quality. No live durability or independent accuracy claim. No plan deviations. Next parent command: `git status -sb`; consolidated regression and independent assessment still required. No Batch 2 or release.
