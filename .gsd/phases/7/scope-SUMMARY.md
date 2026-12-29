# Phase 7 — Batch 1 schedule scope

On `feat/accuracy-v2` from `b181b1c`, `65ec624` pinned the loss at the parser/merge boundary. `edb2654` limited invalidation to the disputed field and corrected the synthetic clock to a callback.

The `60e62b3` comparison traced both public failures to `interpretLocal` replacing `scheduleFields` with `scopedSchedule`: two explicit nulls prevented `reattempt.js:85–92` from revalidating the compatible capture. The orchestrator consumes that merge, not an earlier proposal. Reversals, mixed choices and unknown branches still clear both fields. The language conflict, reported instruction, payment reversal and STOP guards are distinct from this loss. No other direct-intent regression was established in the scoped review.

Serial public checks reproduced both failures before the fix and passed afterward, including reload, fresh confirmation, fake dispatch and differential guards. Used the existing workspace Vitest at `../node_modules/vitest/vitest.mjs` from `backend` because the backend-local path was absent. No evaluation output retained. Next: independent verification, starting with `git status -sb`.
