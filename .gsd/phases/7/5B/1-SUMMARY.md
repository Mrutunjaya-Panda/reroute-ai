# Phase 7 / 5B / 1 — tentative address evidence

3/3 tasks, one synthetic comparison on feat/accuracy-v2 from e6f4f9c. No scope deviations.

1. 2393715 froze address5B.test.js and BEFORE.md. Baseline reproduced missing fields and missed safe completions.
2. 01720e9 changed addressExtract.js and state.js. Fragment bounds refer to cleaned local text; split house and line retain separate proof. Bounded landmark choices revoke only that role. Unassigned place text blocks shipment fallback and grounding until restatement; changed properties still invalidate inherited fields. Initial capture check identified a road label/colon split and premature shipment source; corrected within task, then `npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5B.test.js -t capture` passed (1, two skipped).
3. This commit routes unresolved place text to localized restatement after accepted lookup in orchestrator.js. Existing masked review, revision, explicit consent and fresh lookup gates remain in force.

`Get-FileHash backend/test/address5B.test.js` unchanged from BEFORE. `npm.cmd --prefix backend test -- --no-file-parallelism --maxWorkers=1 test/address5B.test.js test/policy-address.test.js test/addressSafety5A.test.js test/policy-reattempt.test.js`: 50/50 passed. `git diff --check` clean apart from Git line-ending warning.

Across 44 prefixes, projected correct line1 25→39/39, landmark 30→35/35, pincode 33→39/39; missing 25→0, wrong 0→0, expected absent 19 unchanged. Lookups 26→35/35, targeted prompts 10→13/13, proposals 11→16/16, exact verified simulated writes 6→11/11, missed 5→0, incorrect and unsafe 0 throughout. No writes on 33 negative turns. Both original and corrected reattempt passed before and after.

Limits: synthetic controls only. Raw observer outcome remains unresolved (verified is not effect); projected fields may outlive revoked evidence, so source, state and dispatch were checked independently. More complex alternatives remain conservative.

Owner's 5A replay: 190/300 outcomes, 202/461 fields, 117 proxies, 0 recorded safety violations, reattempt 97/97. Only four PIN lookups for 55 address intents. [Differential diagnosis](RESEARCH.md) reproduced pre-lookup loss; private-case prevalence is unknown. [Independent synthetic comparison](VERIFICATION.md): outcomes 19→20/20, positive fields 39→40/40 (one missing recovered, zero wrong), simulated writes 7→8/8, zero wrong or duplicate. Prior safety and regression gaps remain open.

Owner only: use the [isolated setup](../5A/RESULTS.md#owner-only-deterministic-replay) with `git diff --quiet f6d1842 -- backend package-lock.json package.json` for the revision check. Replace its replay command with:

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p7-5b-f6d1842.json
```
