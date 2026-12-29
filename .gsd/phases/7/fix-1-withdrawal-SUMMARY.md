# Phase 7 Batch 1 — withdrawal RED baseline

1. `71dc87c` locked synthetic direct and turn labels before testing. `npm.cmd test --workspace backend -- withdrawal7.test.js --maxWorkers=1` exited 1 as required for RED: 17 failed, 17 passed.
2. `6f1321e07fa6af33ce21e56317c07d83d6b493c8` added real orchestration with cloned in-memory state, jobs and verified dispatch. Same command exited 1: 34 failed, 35 passed (69). Literal STOP sanity passed through proposal removal, suppression, job cancellation, single verified opt-out, one ack and silence on assent. No harness errors.

| Language | Positive / negative | Direct FN / FP | Turn FN / FP | Missed IDs at both boundaries |
|---|---:|---:|---:|---|
| English | 5 / 5 | 5 / 0 | 5 / 0 | phone, list, sms, unsubscribe, competing |
| Hindi | 4 / 4 | 4 / 0 | 4 / 0 | phone, texts, list, mixed |
| Hinglish | 4 / 4 | 4 / 0 | 4 / 0 | voice, phone, sms, optout |
| Tamil | 4 / 4 | 4 / 0 | 4 / 0 | phone, voice, mixed, list |

Every miss first failed deterministic recognition (`isStopCommand` false); first turn assertion failed on immediate stored suppression (false). No claim about downstream behavior for missed cases. Ordinary inbound turns retire silence timers regardless of STOP; controls check no suppression, cancellation proposal, confirmation or dispatch.

`git diff 3705ca2 --exit-code -- backend/src` exited 0. `git hash-object backend/test/withdrawal7.test.js` and post-commit `git rev-parse HEAD:backend/test/withdrawal7.test.js` both returned `ad615761c7dac383d1fbfab33a9660e4c7f75841`. Both test-only commits confirmed by git log. No deviations. Safety gate open; hand off only to `fix-1-withdrawal-policy`. Next: `git status -sb`.
