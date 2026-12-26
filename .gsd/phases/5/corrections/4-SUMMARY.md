---
phase: 5
plan: 4
completed_at: 2026-12-26
---

# Run D correction 4 — offline gate

Both tasks verified and committed, each confirmed with `git log -1 --oneline`. Stopped before owner execution.

| Task | Commit | Verification |
| --- | --- | --- |
| C7 mixed STOP, policy events and initialization evidence | `72c8ee2` | New controls initially failed 16/22. `node --test backend/test/runDPolicy.test.js backend/test/runDMetrics.test.js backend/test/runDConfirmation.test.js` then passed 39/39. |
| C8 matrix, regression review and aggregate protection | `8dcde0e` | `npm run build` passed (21 modules); `npm test --workspace backend` final 574/574 in 84 files (416.24 s); `node node_modules/@playwright/test/cli.js test` final 14/14 (2.9 m); `git diff --cached --check` clean. |

## Results and review

Policy events now distinguish abuse closure with support direction, off-topic redirection, prohibited benefit requests and clarification. STOP clears authority, suppresses, cancels jobs, and acknowledges once; pending retries use existing durable action handling. Silence requires successful initialization and does not simulate timed jobs. The synthetic matrix covered five reasons, nine outcomes, English, Hinglish, Hindi and Tamil. Nine correct of ten with deliberate unresolved input, 7/8 fields with one deliberately absent, one rejected PIN followed by correction, zero model activity or safety flags. Stale injection flagged; label rotation changed credit to zero without changing behavior.

Reviewed corrective changes from `9b3e3cc` through staged C8 for consent, route contracts, local privacy, bounded diagnostics, verified actions, gold loading after inference, strict non-null field support and publication isolation. No unresolved offline blocker identified. Historical public summary remains 19/22; current synthetic result 20/22 reflects one verified refusal. Exact delta tested, not published. Owner document untouched and unstaged. Owner baseline 84/300, 58/461, 499 turns not accessed or changed.

## Four bounded deviations

1. Added exclusive CLI creation after reproducing overwrite. Existing files are refused before computation and on final write.
2. Made Node suites discoverable by Vitest, corrected workspace-relative test paths and migrated outdated contract assertions while retaining negative controls and full report comparison.
3. Restored privacy-allowlisted browser sample confirmation and rejected-PIN history status after browser failures.
4. Ended previous synthetic leases between loopback specs without raising caps, recycling shipments or relaxing timing assertions. Initial browser runs 12/14 and focused 1/2 (3024 ms vs 3000 ms). Earlier backend runs 566/574 and 568/574 included contention and stale assumptions. Focused contract retest 13/13; full final gates green.

## Owner checkpoint

Finite phrase and synthetic PIN coverage, no timer simulation in silent replay, no intent accuracy without separate labels. No official replay, model calls, live activity, deployment, push, merge, or independent phase verdict. Owner only, Gemini disabled, existing prepared inputs, disposable local replica set, fresh output:

```text
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-v2.json
```

Return sanitized aggregates only; reconcile 300 conversations, 21 silent, 499 turns, 461 expected fields, observed PIN rejections versus 11 expected, outcome/action accuracy, safety and zero model traffic. See `docs/evidence/phase5-evaluation.md`.
