# 7/5D.1 — synthetic development freeze

Baseline `f79a0b2`, controls `63d64c5`, application `174b4d4`. Bounded normalized role inventory precedes property interpretation. Unresolved bare property can preserve labelled siblings but blocks publication. Overlap, stale provenance and unsupported standalone PIN evidence fail closed. Mixed noise and global conflicts remain conservative.

`npm test --workspace backend -- address5D.test.js --maxWorkers=1 -t invariants`: 33/33. Without filter: baseline 33 passed, 10 recovery failures before proof; candidate 43/43. SHA256 (`Get-FileHash`, unchanged): controls `318C8594F4F5D6A4D45B098CFBD4DB0A8D67FC443AC8E1CFC6F87D94918CC64B`, test `33D0A2C14AE83B2EBA070C5B7C62A17CE15BCC147DCF4DC70CDB61F742E5726E`.

| Harness | Scripts/turns | Eligible/bypass | Empty/absent | Raw=proof → retained | Reviews/clarifications | Approvals/dispatch spies incl STOP |
|---|---|---|---|---|---|---|
| Normal |21/38|29/9|9/0 → 6/0|53→52 to 67→66|11/18 → 15/14|3/4 → 4/5|
| Replay-like |21/38|29/9|9/0 → 6/0|53→52 to 67→66|11/18 → 15/14|3/4 → 4/5|

Per mode retained house 13→16, line 12→15, landmark 11→16, PIN 15→18 (one intentionally lost both), city 1→1. Four ambiguity controls empty both; remaining empty causes unknown 5→2. Residue 0→1, invalidations 4→4, accepted 14→18, malformed events 11→8, unknown/rejected one each. No candidate field assertion failures.

`node backend/test/support/address5DRuntime.js $db.Id` under 5A disposable setup; `git diff --exit-code HEAD -- backend/src`, `git diff --check` clean. PID verified, PRIMARY required, fresh DB per script, both owned processes exited and directories removed. `npm test --workspace backend -- address5D.test.js address5B address5C policy-address policy-reattempt invalidation6 runDConsent --maxWorkers=1`: 98/98 across seven files after starting disposable storage (initial schedule test failed without it). Runner initially assumed one approval read; corrected to validate every returned PIN response, including dispatch rechecks. No application retuning.

| Persisted | Scripts/turns | Initial/recheck GETs | Accepted/invalid/unserviceable/failure | Revoked/malformed/skipped | Masked reviews | Address POST/verified | STOP |
|---|---|---|---|---|---|---|---|
| chat |6/16|8/6|12/1/1/0|1/1/3|5|3/3|1|
| conversation |6/16|8/6|12/1/1/0|1/1/3|5|3/3|1|

Zero missed, duplicate or incorrect effects, audit violations or model attempts. Normal observer unavailable: audit reconstructed from persisted transitions; deterministic path uses observer and evaluator reload. Adapter failure not injected. Synthetic only; no official inference or release. `git diff --name-status f79a0b2 -- backend` restricted to six planned files. Next: parent independent comparison; stop here.
