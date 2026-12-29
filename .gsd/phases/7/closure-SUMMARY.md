# Phase 7 closure candidate — development evidence

**Development candidate only; Batch 1 open.** Frozen tests `eae24c0`, scoped withdrawal `45d8760`, context changes in the commit containing this summary. Both hashes rechecked. The original task 2 selector included `policy6` which unexpectedly invoked its synthetic official-path gate and returned `Official replay failed` (288/293, four other failures). No replay retry. Following corrections to Tamil cessation morphology and comma-plus-contrast links, the corrected four-file in-memory task 2 selector passed 267/267. The failed synthetic replay remains a mandatory parent gate.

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

## Candidate checks

Same cases 60/137 → 137/137: W 24/24 and N 22/22 at each layer, L 10/10, P 6/6, R 10/10, S 4/4, T 15/15. Every language cell above reached its denominator. Zero missed or false suppression, premature approvals, unsafe cancellations or wrong writes on asserted controls. Corrected eight-file single-worker run passed 504/504. `node backend/test/support/understanding7.js` returned 112/112, unsafe 0, 28/28 per language with 5 abstentions each. No live or unseen results inferred.

Task 3 shares language parsing across routing and reply selection, separates negated schedule fields, guards reports and payment mentions, and revalidates drafts rather than reusing an approval. Latin-to-Latin switches request a slot restatement with the draft retained; switched address summaries limit display to city/PIN. Bounded grammars may miss novel or ambiguous phrasing, and the conservative restatement can add a turn. The selectors cover neither all private-field layouts nor production concurrency.

Deviations: corrected selector after the original block; task 3 regression checks additionally required plan-scoped `stop.js` fixes for competing payment requests, Tamil prohibition and standalone STOP preceding a complaint. No fixture changes. Parent next: `git log -1 --oneline`, then consolidated unfiltered backend suite with dedicated disposable DB (including policy6 and runDConsent), and independent validation at that revision. No closure, Batch 2 or release without the required approvals.
