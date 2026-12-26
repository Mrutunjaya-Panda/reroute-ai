---
phase: 5
plan: 4
completed_at: 2026-12-26
---
# Public deterministic replay and adversarial coverage

Three tasks completed locally. Each commit was confirmed with `git log -1 --oneline`.

| Task | Commit | Verification |
|---|---|---|
| Version 2 synthetic corpus, strict loader and hygiene audit | 143e204 | hygiene + replay: 22/22 |
| Contract-compatible TMS, isolated runtime replay, CLI, stored aggregate and API/report tests | 8d5456e | CLI: 22 conversations, 37 turns; replay + report + opsApi + hygiene: 25/25 |
| Adversarial runtime, provider spy, invalid inputs and source scan | 454c6a3 | adversarial + hygiene + replay + report: 28/28 |

The CLI regenerated `backend/eval/public-summary.json` from the public corpus. Report tests independently reran the engine and compared the strict aggregate. Outcome accuracy was 19/22 (86.36%); three mismatches remain, not safety passes counted as successful resolutions. Safety violations, detected leaks, unauthorized writes, provider attempts and privacy bypasses were zero in these tests. Intent/action slices use outcome labels, not separate classifier predictions. No live, private or official data was used.

## Deviations
1. Updated the stale two-fixture assertion in task 1 rather than task 2 to keep its verification valid.
2. Extended the strict browser report allowlists for the missing contract reasons and replay outcomes; otherwise the expanded summary was not representable.
3. Removed the disabled adapter from the runtime NLU path when Gemini is off, so deterministic fallback cannot invoke inference.

## Limitations
The public suite exercises synthetic fixtures and loopback rerouteTest only. The provider failure test uses an in-memory spy. This is not an independent phase verification or an official score. Resume via the parent `/execute 5` workflow.
