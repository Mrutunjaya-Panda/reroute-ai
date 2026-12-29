---
phase: 7
plan: closure-regression
completed_at: 2026-12-29
---

# Batch 1 public regression controls

Three tasks completed on `feat/accuracy-v2` from `946898a`. No deviations.

1. `aa33274` — `policies/stop.js` accepts a separate refund imperative beside withdrawal without granting a refund. Mixed STOP: 4 passed, 26 filtered out. Withdrawal and generalization suites: 267 passed.
2. `395aeeb` — `ai/local.js` recognizes Tamil online choice, Hindi ability and Hinglish payment commitments as proposal interest. Existing refusal scoping passed unchanged. Natural refusal, payment and choice controls: 21 passed, 27 filtered out. Context, understanding, hybrid and generalization: 332 passed.
3. This commit — `ai/local.js` and `conversation/orchestrator.js` retain a null date only for scoped exclusions, not invalid or competing replacements. Schedule tests covered sibling retention, reload and fresh consent. The nine complete suites passed 519/519; three filtered suites passed 37 selected, 41 excluded by name. Final focused total: 556 passed, zero failed. Earlier counts overlap.

`git diff --check` reported only line-ending warnings. Backend diff against `946898a` listed only the three production files above. Tests and evaluators unchanged.

## Parent handoff

Candidate is the commit containing this summary. No DB, replay or holdout work performed. Synthetic replay and aggregate outcomes remain unverified. Parent only, under approved test isolation, next: `npm.cmd test --workspace backend -- accuracy6.test.js policy6.test.js runDChoices.test.js runDPolicy.test.js runDSchedule.test.js --maxWorkers=1`. Require zero failures and skips; aggregate results only for accuracy6. Consolidated regression and independent safety gates remain open. No Batch 2 or release approval.
