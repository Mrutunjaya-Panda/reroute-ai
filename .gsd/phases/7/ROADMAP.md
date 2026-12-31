# Phase 7 — Batch gates

Owner scope: independent optimization on `feat/accuracy-v2`. No release, main changes, infrastructure changes or bonus implementation authorized. [Audit](0-SUMMARY.md). [Batch 5D checkpoint](5D/1-SUMMARY.md): 98/98 focused checks, no additional independent resolutions, one incorrect simulated write on the new set per mode. Stop for owner replay. Incorrect address effects, missed withdrawals and six unresolved assertions remain release blockers.

## Checkpoint decisions and Batch 5 backlog

- COD: owner approved first-person online payment questions as interest. Renew the eligible proposal and require separate confirmation. Only the contradictory development expectation changed. [Focused evidence](address/1-SUMMARY.md).
- Batch 4: [grounded routing](resolution/1-SUMMARY.md) and [durable execution](resolution/2-SUMMARY.md). Recovery tests passed. Earlier address cohort incorrect writes 4→1, exact 2→2. Fresh positive address fields 51→42/60, exact effects 5→5/12. Restore recall without permitting wrong writes. Reconcile four hybrid expectations with least-privilege intent routing. Missed withdrawals and incorrect proposals remain release blockers.
- Batch 5: revisit language-switch recall, historical prepaid regression, partial-line and city recovery, PIN-only contextual lookup, four legacy plaintext expectations versus masking, independent generalization, full suite and comparable owner-only replay. Preserve official scoring and consent; keep address data local.

## Measurement protocol

Before fixes, freeze separately authored synthetic holdout and hashes across five reasons, four languages, mixed-script and multi-turn minimal pairs. Keep development probes separate; evaluate unseen cases only at checkpoints with aggregate reporting. Compare same clocks, seeds, denominators and modes before/after. Report counts alongside rates, language/reason regressions and stage attrition. Reject safety, tenant, privacy, stale consent, duplicate effect or suppressed-contact regressions. No tuning on holdout or private labels. Preserve historical artifacts and evaluator. Never send pilot or address data to Gemini.

Use targeted serial tests, then consolidated runs after 3, 4 and 7 as justified. Follow `docs/test-storage.md` on D only; set TEMP/TMP to `D:\DevCache\temp`, npm cache to `D:\DevCache\npm`, reuse installed binaries; log C/D free space before and after substantial runs. No hosted DB or live writes. Commands below are prospective from root, with isolated local services where required.

| Batch / dependency | Modules and correction | Main regression risk | Acceptance and indicators |
|---|---|---|---|
| 0 Baseline | Git, docs/evidence, backend/eval read-only; resolve conflicting historical results | Wrong candidate, private data exposure | Match RC counts, reconcile slices, record limitations and unchanged app diff; see audit |
| 1 Understanding / 0 | ai/local, conversation/language, policies/safety and stop; distinguish clause scope, uncertainty, requests vs claims and genuine topic exits using contrasting examples | False STOP, lost language choice, unsafe return or aggressive close | Increase macro intent recall on fixed synthetic set; report precision and abstention by language. Zero conditional/negated cancellations, false approvals or missed explicit STOP controls. Preserve firm requests |
| 2 Entities / 1 | policies/address, reattempt, ai/local; distinguish adjacent lines from competing edits, preserve provenance, separate unknown PIN from rejection, resolve dates in IST | Merged alternatives, stale PIN or guessed slot | Increase exact structured matches and reduce missing fields without increasing wrong fields. All conflicting dates clarify; zero proposals on unknown/invalid PIN. Report validation versus projection separately |
| 3 State / 2 | conversation/state, orchestrator, db/conversations; retain unaffected fields through partial edits and switches, invalidate old approvals, republish changed summary | Stale consent, takeover races, reminder after STOP | Improve completed valid correction flows; zero stale writes, post-ACK messages or suppressed jobs. Fake clock: one reminder then handoff. Exercise restart and affirmative edits |
| 4 Resolution / 3 | policies/cod and refusal, orchestrator, actions/dispatch, recover, evidence, db/actions, tms/adapter; trace proposal → approval → verified effect, fix only demonstrated gaps | Duplicate effects, false success, retry storms | Increase verified eligible synthetic completions or document no execution defect. Exactly one effect after lost response, duplicate and restart; mismatches never verified. Report attempted/failed/uncertain/verified counts |
| 5 Hybrid / 4 | ai/nlu, privacy, gemini, schema, config/brand; isolate residual ambiguity, bound provider wait and validate fallback | Data leakage or model overriding deterministic policy | Paired synthetic comparison; mock timeout, malformed, quota and forbidden outputs. Zero forbidden calls and overrides, all failures safe. Require measured quality or cost benefit before enabling changes |
| 6 Reliability / 5 | tms/scheduler, retry, db/budget, jobs/sync, ai/usage; profile contention before changing budgets | Starvation, deadline misses, hidden costs | Compare p50/p95, errors, attempts and INR on same workload. No p95/error regression, ≤30 requests/min/key including retries, 40×50 events deduplicated, 429/500/timeout recovery. Unknown pricing stays unavailable |
| 7 Independent RC / 6 | backend/test, e2e, routes/eval, ops, docs; freeze revision, independent review and owner-only offline replay | Leakage, denominator drift, incomplete release evidence | Green serial suite, build and browser flows, same 300/499/21 and 461 fields, zero safety/duplicate violations with separate fault evidence. Report deltas and gaps to 85–90% outcomes and 90% fields including projection ceiling. Owner decision only |
| 8 Deferred / 7 plus approval | B1 voice feasibility, B2 PIN and B3 native-script UX in browser/templates and policies; preserve current capabilities | Privacy, accessibility and core regressions | Separate scope and consent review; compare task completion with text fallback, native review and zero core regressions before adoption |

Batch 1 comes first because a mistaken classification can invalidate a good proposal before extraction. Prioritize address immediately afterward. Hybrid cannot improve the official offline path. No predicted percentage gains.

## Contract and regression anchors

Preserve M1 discovery scope, M2 sync, M3 conversation, M4 verified timeline, M5 operator queue/takeover/metrics, M6 safety, engineering reproducibility, G1 cost/proxy distinction and G2 brand tone/languages/actions/fallback. See `.gsd/SPEC.md` §7 and `docs/evaluator-contract.md`. Preserve POST `/api/eval/conversations` (awb, tms_api_key → conversation_id, messages) and POST `/api/eval/conversations/:id/messages` (text → messages), optional idempotency_key on both, strict errors and deadlines.

```powershell
npm test --workspace backend -- runDConsent policy-stop policy6 privacy --maxWorkers=1
npm test --workspace backend -- policy-address policy-reattempt invalidation6 --maxWorkers=1
npm test --workspace backend -- actions.test.js dispatch.test.js recovery eval-contract --maxWorkers=1
npm test --workspace backend -- hybridPolicy brandPolicy adapter boundaries --maxWorkers=1
npm test --workspace backend -- --maxWorkers=1
npm run test:e2e
```
