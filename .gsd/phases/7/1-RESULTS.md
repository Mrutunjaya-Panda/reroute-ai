# Batch 1 — multilingual routing candidate, 2026-12-29

**Decision: keep on `feat/accuracy-v2`; safety gate open.** Compare `6bf0a9e` with `cabc338` (source `20ba94e`). The development suite and two separate evaluation samples answer different questions. The branch is not a release candidate.

## What changed

- Whole-message substring checks previously treated possession of a payment method as payment, or a report of a return as authority. `backend/src/ai/local.js` now checks claim, uncertainty, attribution, conflicting intent and time scope. A request for a link or a return can lead to a proposal, not approval. A complete independent assent and the existing valid proposal are still required for dispatch.
- `policies/utterance.js` provides Unicode matching, clause separation and quotation handling without rewriting customer fields. `policies/stop.js` binds a withdrawal to contact channels and distinguishes quoting a STOP instruction. `policies/safety.js` considers delivery context before closing complaints or redirecting topic questions. `conversation/language.js` separates a language choice from a following edit.
- The [first review](VERIFICATION.md) found false and missed STOPs, temporary or reported returns, a lost Tamil edit and a hybrid inference regression. [Safety](fix-1-safety-SUMMARY.md), [regression](fix-1-regression-SUMMARY.md) and [grammar](fix-1-generalization-SUMMARY.md) follow-ups document the fixes. No state-machine, dispatch, provider, scoring or historical fixture changes.

## Evidence

The consolidated serial backend run passed 956/956 across 93 files. It started at `3705ca2` before the last withdrawal change; it does not certify the final tree. [Additional withdrawal checks](fix-1-withdrawal-policy-SUMMARY.md) improved from 35/69 to 69/69, and the focused seven-file run passed 292/292 on final source. [Independent verification](VERIFICATION.md) confirmed unchanged aggregate holdout results after that change. Do not iterate against the holdout.

Storage (decimal GB): C 42.24 before → 37.88 after (observed low 33.32); D 96.21 → 95.29. Windows reported a 16,233 MB C pagefile; cause of the C change is unconfirmed. Configurable temp, cache, database and test logs used D. No installations. Only the new dedicated replica set was stopped after the final suite.

Development: [frozen contrasts](1-SUMMARY.md) 53/112 → 112/112; orchestrator contexts 7/12 → 12/12. These were visible during development. The additional grammar suite includes 104 contrasts. Targeted final verification: 336/336 across ten files. The first consolidated run was 823/825; after regression fixes `5992a20` passed 852/852 across 92 files. Those counts predate final grammar work.

Independent synthetic first-route classification, including OTHER as a class. Each cell shows correct before → after. A was frozen before implementation; aggregate gaps became known before further grammar work. B was independently authored and frozen before that work, then measured after the code freeze. No individual cases used for tuning. Both use the same measurement script against each revision's source (baseline exported to temporary D storage). These small samples do not measure action execution or official replay accuracy.

| Sample | English | Hindi | Hinglish | Tamil | Overall | Macro recall |
|---|---:|---:|---:|---:|---:|---:|
| A (14 each) | 7 → 8 | 6 → 8 | 8 → 9 | 6 → 6 | 27 → 31/56 | 39.63 → 46.25% |
| B (12 each) | 10 → 10 | 7 → 9 | 6 → 7 | 6 → 6 | 29 → 32/48 | 46.78 → 55.11% |

First-route precision excluding OTHER predictions; OTHER counts in parentheses. OTHER includes legitimate rejections, corrections and unhandled input; it is not a pure abstention metric.

| Sample | English | Hindi | Hinglish | Tamil | Overall |
|---|---|---|---|---|---|
| A | 3/3 → 4/4 (11→10) | 2/2 → 4/4 (12→10) | 6/8 → 6/7 (6→7) | 3/5 → 3/5 (9→9) | 14/18 → 17/20 (38→36) |
| B | 6/6 → 6/6 (6→6) | 2/2 → 4/4 (10→8) | 3/4 → 4/5 (8→7) | 2/2 → 2/2 (10→10) | 13/14 → 16/17 (34→31) |

**Safety gap:** A recognized 0/5 withdrawals both before and after; B improved 2/4 → 3/4. No false opt-out, cancellation or confirmation predictions on either sample, but missing a withdrawal can leave contact enabled. No evidence that these synthetic classifications triggered actual contact. Language switches remained 0/4 on each sample, confirmation recall 1/4 and 0/5 respectively, off-topic 0/4 on A. Tamil did not improve. The aggregate does not reveal whether all language preferences were lost in conversation, as language hints also operate outside the first-route classifier. Return recall increased 1/5 → 2/5 and 3/6 → 5/6; prepaid 2/5 → 4/5 and 4/6 → 4/6. Preserve independent tests and investigate new examples rather than fitting to these utterances.

Reproduce from root with disposable loopback storage per `docs/test-storage.md` for the suite:

```powershell
$env:TEMP = $env:TMP = 'D:\DevCache\temp'
$env:npm_config_cache = 'D:\DevCache\npm'
node backend/test/support/understanding7.js
node .gsd/phases/7/measure.mjs
node .gsd/phases/7/measure.mjs --blind
npm.cmd test --workspace backend -- --maxWorkers=1
```

Owner only, optional once per frozen candidate with the same isolated local test replica set and existing offline inputs. Use a fresh output path; share only the aggregate:

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p7-b1-20ba94e.json
```

No new official score. Keep the submitted 162/300 outcomes and 276/461 fields as reference. Next: [withdrawal gap review](fix-1-withdrawal-review-PLAN.md). After approval, Batch 2 should prioritize adjacent address components versus conflicting edits, PIN evidence versus syntax, and replacement clauses in schedules.
