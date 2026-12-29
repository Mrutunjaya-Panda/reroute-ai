# 7.3 Context and consent — development evidence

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
