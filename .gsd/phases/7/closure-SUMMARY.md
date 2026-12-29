# Phase 7 closure candidate — development evidence

Baseline `60e62b3`, feat/accuracy-v2, empty backend and source diffs. Fixed 2026-12-28 UTC in memory. Frozen git objects before execution: closureStop7.test.js `fb4fe6cf3e583f42ef413de60521193573a47a1d`, closureContext7.test.js `e271b382b86c16db129da804b981c4be4bc883fc`. IDs and observable labels are in those files. One serial verbose baseline run: 60 passed, 77 failed of 137. No setup failures. Language columns refer to input, not target.

|Layer/family|en|hi|hinglish|ta|Overall before|
|---|---:|---:|---:|---:|---:|
|Withdrawal W, each of direct and turn|2/11|1/4|0/4|1/5|4/24|
|Nonwithdrawal N, each of direct and turn|9/13|2/3|2/3|2/3|15/22|
|Choice L|0/6|0/2|1/1|0/1|1/10|
|Payment P|0/3|1/1|1/1|1/1|3/6|
|Return R|6/7|1/1|1/1|1/1|9/10|
|Safety S|4/4|–|–|–|4/4|
|Sequences T|4/12|0/1|1/1|0/1|5/15|

First boundaries: withdrawal classifier and corresponding immediate suppression failed W01–08,10–11,13–21,23 (20 misses), N01–03,13,16,19,22 (7 false withdrawals). All 20 misses allowed payment-mode after repeated yes instead of silence. Choice recognition/selection failed L1–4,6–10. False payment routes P1–3; missed return R10. Language/resumption T1–4,13; field scope T5,6,14,15 (T14 retains slot but omits explicit cleared-date marker); unwarranted payment reoffer T11 led to one additional wrong operation after yes. No premature approvals or unsafe cancellations observed on asserted controls. These are simulated effects, not live dispatches.
