---
phase: 7
plan: fix-1-safety
completed_at: 2026-12-29 00:22
---

# Batch 1 safety fixes

1. `5fb7214` — `stop.js` matches modified and coordinated contact channels. `utterance.js` keeps speech attribution attached across punctuation before STOP segmentation. Eight of 13 new withdrawal/report tests failed before changes. `npm test --workspace backend -- understanding7 policy-stop policy6 --maxWorkers=1`: 195/195 passed. Withdrawals dispatched one opt-out with replies `[1,0,0]`; reports did not suppress or dispatch.
2. `c04f7d2` — `local.js` distinguishes reported instructions and time-limited inability from refusal. Four unsupported requests reproduced before changes. The initial positive tests also assumed a cleared proposal after dispatch; corrected those to assert verified consent instead. `npm test --workspace backend -- understanding7 runDConsent --maxWorkers=1`: 179/179 passed. `understanding7.test.js` checks direct decisions and real turns before and after yes: unsupported requests had no proposal or write; firm returns proposed then dispatched `rto` once.

`node backend/test/support/understanding7.js`: 112/112, macro 100.00%, unsafe 0. SHA256 unchanged `45AE0C5CC8CBB3CE9993E6F9944E9467C2AC8350A8F77B2BD02AB1E96DDA659D`. Synthetic only. Free GB C 31.73 → 31.68, D 89.05 → 89.05. D-drive temp and npm cache; offline npm. Both staged checks clean and commits confirmed.

No plan deviations. Next: `git status -sb` before separate regression plan. Independent serial backend verification pending; no phase verdict or official measurement.
