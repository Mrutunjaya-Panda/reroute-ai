---
phase: 5
plan: 5
completed_at: 2026-12-27
---
# Offline Run D v3 corrections

2/2 tasks verified locally. No phase verdict or official result.

## C9 — 2c80111
Compared identical synthetic schedule proposals and replies using isolated in-memory e4af200 source and the working tree. Matching simulated shipment writes for explicit replies: 3/5 baseline, 1/5 with inherited polite fix, 5/5 after repair. Negative controls: 5/5 unsafe baseline writes, 0/5 before and after repair. Current observer recognition, revision approval, simulated POST, verification and matching stored fields each moved from 1 to 5. Four negative turns invalidated proposals; one suppressed instead. One additional mismatched readback produced no verified success. No observer change indicated. Diagnostic self-test only: 5 cases, 8 turns, 1 recognized, 1 approved, 1 dispatched, 2 invalidations, 1 prefix rejection.

Integrated both incoming edits in local.js and runDConsent.test.js. Added anchored English, Hinglish, Hindi and Tamil confirmations without relaxing revision or STOP checks. Focused consent/confirmation/metrics/policy: 43/43 passed.

## C10 — ef24ca2
Two relative date forms were missed, a two-date conflict resolved to one date, and two address labels leaked into field values. Extended date recognition in local.js and normalized explicit field-boundary labels before private address extraction in orchestrator.js. No validator, scorer or contract changes. Frozen-clock schedule/address tests check draft reload, correction, conflict clearing, PIN recheck and confirmed payload. Independent synthetic transport cases: 2/2 outcomes, 5/5 fields, 1 address and 1 schedule write, 0 safety flags.

Focused schedule/address/consent: 32/32. Consolidated build passed; backend 580/580 across 85 files; Playwright 14/14. Both task commits confirmed via git log. No deviations.

## Limitations and handoff
The owner’s 0 recognized, 0 approved, 89 prefix rejections and 89 schedule invalidations do not establish overlap or cause. Coverage is bounded to explicit forms; synthetic improvements do not predict official scores. No private replay, model call, deployment or push. Owner evidence left unstaged. Stop before owner checkpoint.
