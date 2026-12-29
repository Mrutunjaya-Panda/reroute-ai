# Phase 7 — Batch 1 regression fixes

Both tasks completed on feat/accuracy-v2. No deviations. Original assertions and evaluator unchanged; new cases added to understanding7.test.js.

1. `781ccbf` — language.js now checks a leading delimited language choice without consuming the edit. A new mixed acknowledgement case initially switched to Hindi; ignoring that weak prefix during hint detection resolved it. `npm test --workspace backend -- runDIntent understanding7 --maxWorkers=1`: 189/189 passed, including Tamil with evening and uncertain follow-ups.
2. `5992a20` — local.js previously treated return preferences as corrections. Standalone positive send-back preferences now yield to inference; negated and conditional requests remain guarded locally. `npm test --workspace backend -- hybridPolicy runDConsent understanding7 --maxWorkers=1`: 186/186 passed. Mock inference received context once; dispatch required explicit confirmation.

Independent frozen probe and full serial verification remain with the verifier. Next: `/verify 7` within approved Batch 1 scope.
