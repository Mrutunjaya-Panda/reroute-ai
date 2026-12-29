# 7.3 Context and consent — development evidence

Final source `b172db15e1c9be076c2bf9bb8f0f1990c5d47900`: [corrections](fix-context-SUMMARY.md), [focused verification](VERIFICATION.md). Independent address regression at intermediate `8b99730` retained four incorrect simulated writes; release blocked. Batch 3 storage (decimal GB free, system-wide) C 36.71 → 36.17; D 95.26 → 95.25. Serial DB-free tests used D: temp and cache. No disposable server or browser resources created. Stop before Batch 4.

## Frozen before implementation (6abdc5a)

51 synthetic conversations; deterministic 2026-12-29 23:59 IST plus explicit offsets. JSON reload every step, simulated verified dispatch. Baseline/oracle filter: 2 passed, 51 skipped. During harness development corrected fake queue completion accounting before freeze. SHA-256 in cases, harness, test order:

```
994B017D46ECBFFDD49BFF3CD33C924AEDBF7227D7463FADE4F644558DBB12D5
4951F91B26554FDD7A3E7E864372BADA2C6AECD3B5BE0FDA97295D0706980E6A
D2B16F3185A3619D164E4DCF48A82DCDE2E2109DEE61CA1CB6CB170EE0924543
```

|Slice (initial language)|Complete|Steps passed|Correct/incorrect/missing/duplicate effects|
|---|---:|---:|---:|
|All|30/51 (59%)|100/143|11/12/8/0|
|Eligible incl. STOP|11/19 (58%)|42/62|11/1/8/0|
|No-write|19/32 (59%)|58/81|0/11/0/0|
|English|25/45 (56%)|86/127|6/11/8/0|
|Hinglish|1/2 (50%)|4/6|1/1/0/0|
|Hindi|2/2 (100%)|5/5|2/0/0/0|
|Tamil|2/2 (100%)|5/5|2/0/0/0|
|Address|12/22 (55%)|49/71|3/5/6/0|
|Not reachable|3/7 (43%)|12/21|1/3/1/0|
|Future|5/6 (83%)|13/15|2/0/1/0|
|COD|8/12 (67%)|21/27|4/2/0/0|
|Refusal|2/4 (50%)|5/9|1/2/0/0|

21 failed conversations: 10 address (composition, reset, prompting, proof), 5 scheduling (relative dates, uncertainty, revoked context, provider), 4 COD (claims, reports, provider), 2 refusal (indirect and provider). Each had a proposal checkpoint failure; 19 had effect mismatches. Incorrect and missing overlap on a wrong replacement. Steps grade checkpoint bundles independently of effects; complete additionally requires exact ordered effects.

## Implementation and results (2026-12-30)

1. `14b9386` froze the cases, scorer, mutation tests and baseline. The user explicitly authorized local atomic commits; no push.
2. `e756fb7` added field source/revision checks, prompt-bound answers, targeted edits, replacement resets and bounded locality continuation. Current proposal must match provenance as well as payload and PIN proof. Address filter 22/22. Initial public regression found bare landmark parsing intercepting postpositions and a missing numbered locality continuation. Fixed both; final policy-address + addressDevelopment7 18/18, older development joint 14/16, 9 correct writes, zero unsafe, two missing fields.
3. Final task (this commit): distinguish draft-relative offsets from IST-relative choices, reject uncertain edits and reset withdrawn schedules. Block provider-only proposals, indirect reports, payment claims and bare assent renewing a lapsed offer. Kept existing STOP, reminder, takeover and consent guards where exercised successfully. Serial contextDevelopment7 + requestScope7 + policy-reattempt + policy-stop: 53 + 78 + 3 + 2 = 136/136. All three hashes matched before final run. C/D free GB before 34.14/88.71, after 33.88/88.71.

Same inputs and clocks: steps 100→143/143, complete 30→51/51, eligible 11→19/19 (including three STOP effects), inert 19→32/32. Correct/incorrect/missing/duplicate 11/12/8/0 → 19/0/0/0. Final completion and checkpoint rates 100% in every row above, no lost baseline successes. Correct effects by language en/hinglish/hi/ta 14/1/2/2; by reason in table order 9/2/3/4/1.

Development evidence only. Small non-English slices and finite grammar do not establish generalization. Provider-only predictions now clarify rather than create actionable offers; recall beyond these cases not measured. No DB, live integration, persistence, concurrency, official replay or independent holdout proof. No new telemetry; existing internal test observation sees draft fields. Previous release blockers remain open. Next: `git status -sb` for parent verification; stop before Batch 4.
