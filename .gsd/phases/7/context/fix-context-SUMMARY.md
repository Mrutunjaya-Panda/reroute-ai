---
phase: 7
plan: fix-context
completed_at: 2026-12-30
---
# Batch 3 context corrections

Started at 8b99730 on feat/accuracy-v2. Both task commits confirmed by git log. No push.

1. `0459964` — 10/15 new probes failed before changes. Orchestrator now requires current proposal provenance and matching schedule evidence across reloads. Local whole-request preference checks corroborate only the corresponding hybrid intent, never provider fields or consent. COD switches require a live replacement or initial language selection; this also closes the legacy prepaid switch path. Task 1 serial verification: 70/70 in 3 files, including both unchanged hybrid checks.
2. `b172db1` — 3/22 probes still failed before the schedule fix. Local interpretation now clears disputed fields before merging, including interrupted edits and whole-request withdrawals. Added fresh schedule, live prepaid review, payment claim and rejection controls. Task 2 serial verification: 309/309 in 11 files. Frozen 143/143 checkpoints, 51/51 exact conversations (19 eligible, 32 controls), effects correct/incorrect/missing/duplicate 19/0/0/0. No frozen losses. New safety controls passed without legacy, invented or stale effects.

No scope deviations. Synthetic JSON reloads and simulated dispatch only; provenance distinguishes trusted application row formats, not malicious storage changes. No DB, live, sealed or release validation. Prior address and withdrawal release blockers remain. Next: `git status -sb` and independent review before advancing.
