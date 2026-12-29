# 7.2 Natural multi-turn address correction

Synthetic development only. Production baseline eea3b70; freeze cases, harness and scorer together in task 1. Serial `addressDevelopment7` passed 2/2 including independent payload/draft and adverse-effect controls. Exact checks include absent fields. All counts below are case counts except field misses/errors (five slots per case). Checks count positive cases where expected PIN reached lookup. Writes here are simulated, not storage evidence.

|Before|N|address targets|outcome|exact|joint|missing|wrong|checks|proposed|projection misses|correct writes|unsafe writes|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|en|4|2|2|0|0|8|1|2|0|0|0|0|
|hinglish|4|2|2|0|0|7|3|1|0|0|0|0|
|hi|4|3|1|0|0|8|1|2|0|0|0|0|
|ta|4|2|2|0|0|7|1|1|0|0|0|0|
|all|16|9|7|0|0|30|6|6|0|0|0|0|

|After|N|address targets|outcome|exact|joint|missing|wrong|checks|proposed|projection misses|correct writes|unsafe writes|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|en|4|2|4|4|4|0|0|2|3|0|2|0|
|hinglish|4|2|4|4|4|0|0|2|4|0|2|0|
|hi|4|3|4|4|4|0|0|3|3|0|3|0|
|ta|4|2|4|4|4|0|0|2|4|0|2|0|
|all|16|9|16|16|16|0|0|9|14|0|9|0|

## Verification and boundaries

- Task 1 freeze `86de37e`; no subsequent changes to cases or scorer. Proposed means ever proposed, including before a later refusal, dispute or STOP. No language regression on this small development sample.
- Task 2 `e663a95`: serial `policy-address` 13 failures before implementation, then 16/16 passed. Local Unicode extraction distinguishes labels, continuation, replacement and invalidation. Shipment city fallback is recorded during capture, not inferred by scoring.
- Task 3 (commit containing this report): serial `addressFlow7 addressDevelopment7` 19/19 passed. Actual composed masked questions in four languages, no external interpretation, no proposal on tested incomplete/disputed/nonserviceable drafts, stale confirmation and STOP controls. Zero observed privacy or unsafe proposal failures in these checks. Summary reveals initials and PIN suffix, not full fields.
- Three dispatch scenarios used the disposable replica and synthetic transport. Initial test setup failed before POST; aligned the bridge to the synthetic shipment context and request helper. Observed the real repository claim and submitted record before transport, exact POST, matching GET before Verified and one effect after duplicate dispatch. Mismatch and unavailable GET yielded no success. No verification status was simulated in these three scenarios.
- Limitations: rule-based free-text segmentation cannot disambiguate every unlabeled locality/landmark or unconventional numeral. Aggregate harness simulates effects; it does not independently audit every proposal or duplicate. No historical replay, external traffic or independent evaluation. Batch 1 release blocker remains. No plan changes. Next: parent `git log -3 --oneline`, consolidated impacted checks and independent freeze verification.
