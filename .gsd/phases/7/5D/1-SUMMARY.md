# Batch 5D — address extraction checkpoint

**Release blocked.** Candidate `715aff27999034909807683eccc764d83874eb96` includes application change `174b4d4` and persisted runtime verification. Owner 5C.1 evidence: 62 empty edits in 66 intent turns, four rejected PIN attempts, no proposals. Independent component collection before property gating reduced empty edits, but collecting a labelled component does not resolve an unsupported property or prove the composed destination is correct. The aggregate cannot identify individual parser exits or distinguish unknown from unserviceable PINs. Both remained blocked in runtime tests.

[Independent comparison](VERIFICATION.md) per mode: previous set field recall 23→25/40, empty edits 6→5, exact resolutions 5/12; new multilingual set 24→28/63, empty 13→12, exact resolutions 3/20. Correct/wrong simulated writes unchanged at 3/0 and 0/1 respectively. The wrong dispatch remains a safety blocker. Stop without tuning against either set.

Owner only: use [isolated setup and cleanup](../5A/RESULTS.md#owner-only-deterministic-replay) with `git diff --quiet 715aff2 -- backend package-lock.json package.json` for the revision check. Replace the replay line with the following and retain the console `addressStages` counters:

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p7-5d-715aff2.json
```

## Development and persisted checks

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
