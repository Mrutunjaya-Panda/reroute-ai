# 7.5A retention — focused development checks

Base `dcf227f`, feat/accuracy-v2. Two tasks complete; no deviations.

1. `47858d7` froze four in-memory conversation contrasts in addressRetention5A.test.js. Expected red on unchanged runtime: 3 passed, 1 failed. The PIN choice erased four supported fields instead of retaining their bound sources. Tail ambiguity, competing properties and mixed correction controls passed.
2. This commit changes only addressExtract.js at runtime. A complete postal choice consumes one clause as a blank PIN, preserving neighboring offsets. An isolated OTP clears PIN authority without replacing the property. Unlocalized mixed alternatives still clear the draft. Existing city and landmark ambiguity handling, revision and binding checks, masked review and fresh lookup gates remain unchanged.

Final serial Vitest run (`npm.cmd --prefix backend test -- test/addressRetention5A.test.js test/address5A.test.js test/addressSafety5A.test.js --no-file-parallelism --maxWorkers=1`): 35/35, including retention 4/4 and safety 28/28. Frozen A5 per synthetic mode (official and sandbox): 96/96 joint turns, 34/34 joint conversations, 423 correct draft fields, 162 correct proposal fields, 23/23 exact eligible effects. Zero missing or wrong fields, unsafe proposals, incorrect or duplicate effects or model calls.

Deferred: independent recovery and earlier regression gates remain unverified here. No release claim. Next: `git status -sb -uno`.
