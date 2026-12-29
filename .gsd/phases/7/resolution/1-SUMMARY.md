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
