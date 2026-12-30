---
phase: 7
plan: 5A.3
status: blocked
---
# Context corrections and routing evidence

Base 2d98c06, feat/accuracy-v2. Both required test selectors exit 1; retain changes under plan criteria but do not claim green verification. Serial public synthetic checks only.

1. fc35954: contextDevelopment7 before 46/53, 131/143 steps, 44/51 conversations, 17/19 effects (2 missing); after 48/53, 136/143, 46/51, 19/19 (0 incorrect, missing or duplicate). Address 71/71 steps, 22/22 conversations. Repeating a supplement previously sought the whole compound line in the last turn; now the unchanged line inherits its component spans. Explicitly named house and line changes previously reset the destination; now each changed slot gets current evidence and untouched slots retain theirs. Both append and target passed fresh masked proposal, PIN proof and exact approved dispatch checks, including affirmative-prefixed correction. No consent, serviceability or dispatch changes.
2. contextSafety7 35/35, combined 83/88. Frozen three-file diff against base exit 0. invent-confirm, invent-pay, invent-return and invent-day each fail only turn 1 mock count. Generic interest lacks a supported preference; separate probes observed zero calls, no takeover, one reply per turn and no proposal or effect through yes for all four. In takeover the harness expects ownership from the interrupt flag but only injects inside infer. Zero calls skip injection, explaining turn 1 mock, replies on 1 and 2 and absent ownership on 1–3; no job-send failure. A separate grounded COD request using the same harness passed 3/3 checkpoints: one inference, real engine takeover before matching PREPAID output, retained ownership, no stale reply, proposal, effect or reminder through yes and late jobs. No runtime routing fix indicated.

No scope deviations or rescoring. Mocked adapter, in-memory repository and simulated effects only. Next: `git status -sb`; parent owns consolidated regression and independent review.
