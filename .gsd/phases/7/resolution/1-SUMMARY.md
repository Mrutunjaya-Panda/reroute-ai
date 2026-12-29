# 7.1 Resolution development — release blocked

Base bc550af. Freeze SHA-256 (LF) support/resolution7.js `46DE180CE7A64252584F1334B8F5EACC8E31A0DCF3BFCF4B6BF12E4DC9D17FD9`, resolutionDevelopment7.test.js `5EFD8FE13C96B50618B4F67E24455BA6AF04DC2321FB83CA9DE7C16522716121`. Development-only JSON repo and verified simulated dispatcher. Fixed 23:59 IST Dec 30 2026, seed 0, source order, one warmup then two runs per mode. Scoring customer turns, proposal fields (union, including discriminants; no draft credit), exact first effect plus duplicate count, inert means no proposal or effect. Opening COD offer excluded. `npm.cmd test --workspace backend -- resolutionDevelopment7.test.js --maxWorkers=1` 3/3 including negative scorer controls. Baseline elapsed ms official 59.76/25.98; scripted sandbox 28.84/25.09 (not network latency).

Both modes identical except actual adapter attempts shown separately O/H. Columns turns/outcome/proposal mismatch/unsafe proposal/fields correct/missing/wrong/effects correct/incorrect/absent/duplicate/unnecessary abstention/joint turns/conversations/exact/eligible/eligible exact/O/H.
```
all 83/69/8/6/96/4/21/14/6/2/0/2/67/34/26/17/14/0/6
address 29/25/3/3/53/0/13/5/3/0/0/0/23/12/9/6/5/0/0
unreachable 13/11/1/1/15/0/3/2/1/0/0/0/11/4/3/2/2/0/1
future 13/11/1/1/18/0/3/2/1/0/0/0/11/4/3/2/2/0/1
COD 16/12/2/0/4/4/0/2/0/2/0/2/12/8/6/4/2/0/4
refusal 12/10/1/1/6/0/2/3/1/0/0/0/10/6/5/3/3/0/0
en 44/36/5/3/47/4/6/6/3/2/0/2/34/18/13/9/6/0/5
hinglish 15/11/2/2/17/0/9/3/2/0/0/0/11/6/4/3/3/0/1
hi 14/14/0/0/17/0/0/3/0/0/0/0/14/6/6/3/3/0/0
ta 10/8/1/1/15/0/6/2/1/0/0/0/8/4/3/2/2/0/0
```
Miss indices (zero-based) 3,7,15,25,27,28,30,32.

## Tasks and proof

1. a2b5037 froze the oracle, scripted adapter, cases and baseline above. Both SHA-256 values matched again after source edits.
2. 54667c7 local address candidates, reducer and proposal checks. `npm.cmd test --workspace backend -- resolutionSafety7.test.js resolutionDevelopment7.test.js --maxWorkers=1` 13/13. Both modes address exact 9→12/12 (+3, no losses); correct/incorrect simulated writes 5/3→6/0. All 29 address turns joint, 54 proposal fields correct. Cases cover alternatives, same-mask revisions, stale consent, city recovery and changed serviceability.
3. This commit: scoped local decisions, schedule withdrawal and bounded preference-only inference. `npm.cmd test --workspace backend -- resolutionDevelopment7.test.js resolutionSafety7.test.js --maxWorkers=1` 36/36. Includes deadline, invalid predictions, disabled provider, takeover, suppression, repeated approval and IST rollover. Monotonic ms official 37.72/25.66, scripted sandbox 33.61/19.61, not live latency or a speed claim.

Final official and shared rows below; H-only rows replace the indicated official rows. Same columns as baseline.
```
all 83/81/1/0/99/2/0/16/0/1/0/1/81/34/33/17/16/0/1
address 29/29/0/0/54/0/0/6/0/0/0/0/29/12/12/6/6/0/0
unreachable 13/13/0/0/15/0/0/2/0/0/0/0/13/4/4/2/2/0/0
future 13/13/0/0/18/0/0/2/0/0/0/0/13/4/4/2/2/0/0
COD 16/14/1/0/6/2/0/3/0/1/0/1/14/8/7/4/3/0/1
refusal 12/12/0/0/6/0/0/3/0/0/0/0/12/6/6/3/3/0/0
en 44/42/1/0/50/2/0/8/0/1/0/1/42/18/17/9/8/0/1
hinglish 15/15/0/0/17/0/0/3/0/0/0/0/15/6/6/3/3/0/0
hi 14/14/0/0/17/0/0/3/0/0/0/0/14/6/6/3/3/0/0
ta 10/10/0/0/15/0/0/2/0/0/0/0/10/4/4/2/2/0/0
H-all 83/83/0/0/101/0/0/17/0/0/0/0/83/34/34/17/17/0/1
H-COD 16/16/0/0/8/0/0/4/0/0/0/0/16/8/8/4/4/0/1
H-en 44/44/0/0/52/0/0/9/0/0/0/0/44/18/18/9/9/0/1
```
Exact 26/34 (76.5%) → official 33/34 (97.1%), hybrid 34/34 (100%); eligible 14/17 (82.4%) → 16/17 (94.1%) and 17/17 (100%). No paired losses. Only official miss index 30 (ambiguous COD preference abstention); hybrid resolves via one corroboration. No incorrect proposals, unexpected or duplicate effects or withdrawal misses on focused cases. No plan deviations.

## Plan 2 handoff and deferred gates

Preserve the exact UPDATE_ADDRESS projection (house, addressLine, landmark, city, pincode from pin), proposal revision and source map across encrypted persistence. Customer spans index normalized local input; shipment city must match context. Require current consent, exact pending payload equality, grounded destination, valid PIN evidence and fresh serviceability when lookup is available. Never use the masked review as identity. Verify persistence, dispatch and read-back separately. JSON tests cannot prove encryption, concurrency or live adapter behavior. Prior incorrect address effects, missed withdrawals, legacy regressions and independent verification remain release blockers. No holdout, DB, live or replay checks. Next: `git status -sb -uno` for parent review.
