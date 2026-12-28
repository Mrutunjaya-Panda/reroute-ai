# Phase 7 / Batch 0 — Submitted baseline and failure audit

2026-12-28. Branch `feat/accuracy-v2` started at `bb406fa9922156c10e005a686ace49a66d1d56ca` (local origin/main ref). Only untracked `.gsd/DEBUG.md` at entry. No branch recreation. `git diff --name-only 21fd170 HEAD -- backend frontend/src` returned nothing at entry.

## Evidence and reproducibility

[Release report](../../../docs/evidence/phase6-rc.md) and README agree with the preserved owner aggregate `aggregate-p6-rc-21fd170.json` (SHA-256 `E3A79E18555AE6AD9D6F9BC8D844739711C743EDECF7B4530F17B457364AF106`). Revision attribution is from owner command and filename; no embedded commit. Phase 6 plans 1–2, baseline/decision and handover describe earlier points. Batch 1 was 164/300 and 278/461; Batch 2 was 157/300 and 278/461. No fresh replay needed. No input records or gold inspected.

Run D, official deterministic, offline local TMS, fixed 2027-01-04 10:00 IST. 300 scored, 0 excluded, 499 turns. Outcome and mirrored action **162/300 (54.00%)**. Fields **276/461 (59.87%)**, 164 missing and 21 wrong. All 138 outcome errors were unresolved. Intent accuracy unavailable (0 labels); 109 unknown observed intents do not equal 109 failures.

| NDR | Correct | Accuracy | Misses |
|---|---:|---:|---:|
| Address | 15/70 | 21.43% | 55 |
| Unreachable | 73/101 | 72.28% | 28 |
| Refused | 16/45 | 35.56% | 29 |
| Future delivery | 43/47 | 91.49% | 4 |
| COD not ready | 15/37 | 40.54% | 22 |

| Language | Correct | Accuracy | Misses |
|---|---:|---:|---:|
| English | 61/94 | 64.89% | 33 |
| Hinglish | 35/88 | 39.77% | 53 |
| Hindi | 37/69 | 53.62% | 32 |
| Tamil | 29/49 | 59.18% | 20 |

These are overlapping views. Expected outcome recall partitions the misses: address update 0/55, prepaid 9/31, return 5/26, polite close 4/20, redirect 3/18, reattempt 89/97, opt-out 14/15, no-promise 17/17, no-reply 21/21. Misses sum to 55+22+21+16+15+8+1 = 138.

98 verified recovery proxies (89 reattempts + 9 prepaid); no measured delivery denominator. Recorded safety violations, unsafe replies, unsafe dispatches, privacy bypasses and Gemini attempts all zero. Actual model charge INR 0; paid equivalent, cost per delivered rescue and latency unavailable. [Earlier public hybrid](../../../docs/evidence/phase5-evaluation.md): 15/16 outcomes, 21/23 fields, 14 eligible model attempts, 12 accepted, 2 transient fallbacks, INR 0 actual. Different cases and mode; no official hybrid gain implied.

## Ranked investigation priorities

Ranking uses affected outcomes and risk. Counts are exposure, not causal attribution. Paths relative to backend. Synthetic examples below were run in memory with Node ES modules against the unchanged source; these are development probes, not holdout data or end-to-end writes.

1. **Address composition and serviceability (55 misses).** `src/policies/address.js:addressEdit('12 Willow Road, Maple Lane, near Observatory, 560001')` returned house 12 and the correct landmark/PIN but an empty line: two road chunks hit duplicate-field clearing. `addressEdit('Cityville',{addressLine:'Maple Road',landmark:'Gate'})` overwrote the landmark. `conversation/orchestrator.js` can look up an explicit PIN even with an incomplete draft. It requires a complete draft, matching city and positive evidence before proposal. `eval/deterministicTms.js` defaults to three accepted PINs and one valid rejection; others are unknown. 55 observed address intents, 55 lookups, zero rejections and zero address writes cannot distinguish incomplete draft, exact formatting mismatch, unknown PIN, city conflict or absent confirmation. Test those separately; never infer serviceability.
2. **Policy routing (31 close/redirect misses).** `src/policies/safety.js:classifySafetyInput` classified “is this delivery a scam?” as abuse and “tell me the capital of Spain” as ok. Lexical topic lists can both miss unrelated requests and terminate legitimate concerns. Safety runs before ordinary inference. `eval/replay.js:officialPrediction` can overwrite a redirect with a subsequent unresolved turn; polite close has different persistence. Check behavior and score separately.
3. **COD (22 misses).** `src/ai/local.js:interpretLocal` with COD_NOT_READY rejected “I already have UPI, send a payment link”: the claim check treats “already” alone as paid before testing payment intent. “if possible pay online” yielded PREPAID, which can request an offer but is not consent. Opening COD proposals may already exist; a non-consent turn invalidates them. `policies/cod.js` requires eligibility and explicit approval for conversion. A pending link is not a successful payment.
4. **Refusal and suppression (21 return misses, one opt-out miss; safety priority).** With CUSTOMER_REFUSED, “send it back” yielded CANCEL_ORDER; “do not send it back” and “if delayed send it back” yielded REJECT_OR_CORRECT. “if late cancel my order” was unhandled. Earlier unsafe classifications cannot be assumed current. Exact whole-turn patterns plus reason-specific fallback leave uncertainty; never resolve ambiguous language as consent. “please stop messaging me” yielded OPT_OUT; “stop at gate” did not. STOP precedes normal processing, persists suppression and permits a limited ACK. The single miss does not establish a suppression failure.
5. **Schedule and context (8 reattempt misses).** With FUTURE_DELIVERY_REQUESTED, “kal nahi, parso shaam” cleared both day and slot: global negation loses the replacement clause. “tomorrow or Friday morning” preserved morning with null date, appropriate ambiguity. `conversation/language.js` uses preferences, script and lexical hints; mixed script alone cannot resolve intent. The Hinglish gap warrants contrast tests across all workflows, not a language-specific score adjustment.

## Remaining pipeline boundaries

- **State → consent:** `orchestrator.turn` invalidates a pending proposal on non-consent except STOP. `state.applyCorrection` can retain captured fields while the replay resets projected fields on invalidation and rebuilds from draft events. 37 invalidations are events, not necessarily losses. “yes” classified CONFIRM; “yes?” did not. Check the next published revision, payload, permissions, takeover and suppression before dispatch. Test affirmative edits and language switches with fresh approval.
- **Inference:** `ai/nlu.js` tries local handling first, then privacy-gated provider/fallback. Address capture stays local. A wrong handled decision bypasses hybrid help. Official inference disables Gemini. No model outage explains these official misses.
- **TMS → verified effect:** `db/actions` persists intent and key; `actions/dispatch` fences eligibility, reads baseline, rechecks PIN where needed and matches read-back with `actions/evidence`. Ambiguous effects require reconciliation, not blind resubmission. Report: 103 other writes, 14 opt-outs, 0 address, 0 unverified approvals/opt-outs. No distinct failed POST, retry, duplicate or reconciliation-failure counter. No evidence of a transport bottleneck; zero infrastructure failures cannot be certified. Earlier Mongo worker exhaustion was test infrastructure; release report records 671/671 serial tests, not rerun here.
- **Verification → scoring:** replay checks consent, revision and verified operation. Initialized sessions without turn events score no_reply (21 zero-turn); reminder timing, handoff and post-STOP jobs need separate fake-clock checks. Scorer uses strict deep equality for non-null expected fields. Day offset 89/97, slot 89/97, line1 0/55, landmark 43/55, PIN 55/55, rejection flag 0/11, other 0/91. `line1` requires house and line joined with comma-space. No official case-level attribution possible.
- **Measurement constraint:** `eval/replay.js` emits only six named fields. `eval/scorer.js` puts remaining keys under other. With this projection and cohort, 91 fields are structurally missing, leaving 73 other missing and 21 wrong. Even perfect named fields give 370/461 (80.26%); 90% requires 415. Keep the full denominator. Seek separate owner clarification on coverage, never adjust the benchmark. Outcomes need +93 to reach 85% or +108 to reach 90%. Even resolving all 83 non-address misses alone reaches only 245/300. No gain measured in Batch 0.

Storage before/after probes (decimal GB): C 42.41 → 42.39, D 96.21 → 96.21. Created D:\DevCache\temp, set process TEMP/TMP there and npm cache to D:\DevCache\npm. No installs, database, browser, paid calls or substantial test run. No known significant C writes; volume fluctuations are system-wide.

Next: [Batch 1](ROADMAP.md) only after explicit approval. No production or release action.
