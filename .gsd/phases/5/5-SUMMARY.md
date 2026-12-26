---
phase: 5
plan: 5
completed_at: 2026-12-26
---
# Replay and aggregate CLI

Three local tasks committed and confirmed with `git log -1 --oneline`. Offline evidence only.

| Task | Commit | Required backend Vitest filters | Result |
|---|---|---|---|
| Official deterministic harness and synthetic JSONL | 3daf87d | officialReplay.test.js replay.test.js boundaries.test.js | 22/22, 7.93s |
| Public hybrid, metering and fallback | a2c4131 | publicHybrid.test.js cost.test.js boundaries.test.js replay.test.js report.test.js | 28/28, 70.37s |
| CLI modes, output guards and strict merge | 4604f26 | replayCli.test.js replay.test.js report.test.js opsApi.test.js officialReplay.test.js publicHybrid.test.js | 11/11, 124.11s |

## Implementation and deviations
- Rule 2: tightened `eval/fixtures.js` because the original loader silently coerced malformed turns. `eval/replay.js` uses the actual `tmsApiKey` runtime parameter. Gold loads only after all disposable databases are dropped. A runtime option suppresses local-only usage writes in disabled-model replay.
- Rule 2: pinned the reviewed public corpus by path and parsed-content digest. Future edits require review and digest renewal. `src/runtime.js` and `src/db/usage.js` capture provider attempts separately from final routes. Extended `src/browser/report.js` for measured hybrid metadata. First check failed legacy section compatibility; restored the strict legacy variant alongside the new one and reran successfully.
- `scripts/replay.js` validates standalone sections separately because the served schema requires public aliases. CLI tests wrote only temporary ignored summaries. No tracked public summary change.

## Limits and handoff
The three synthetic official rows showed three turns, one init-only, two scored, zero model usage and zero address writes. The PIN count is a proxy for an unresolved synthetic unserviceable-PIN text with no write, not evidence of a TMS PIN lookup. Gold isolation is structural; tests check exported content, not a separate database dump. Hybrid tests used injected responses only. No private data, real provider, live deployment, push or official 300-row measurement. Owner-only verification remains pending. Return to orchestrator for `/execute 5` continuation.
