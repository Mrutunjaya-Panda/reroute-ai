# Phase 1 repository hygiene audit — 2026-12-24

Scope: local tracked tree at `32832b7` plus the audit and AI log updates. This is a pre-deployment review, not Git history forensics. Checks used tracked paths, match counts, masked context and manual review. No private environment files or raw pilot data were opened.

| Check | Observation |
|---|---|
| `git status --short` | No changes before writing the audit and log. |
| `git ls-files` and `git ls-files -- ".env*"` | Only `.env.example` tracked among environment files. No raw pilot, evaluation output, key, log, coverage or build files. No reserved backend directories tracked; `Test-Path` also returned false for controllers, services, repositories, integrations and policies under backend/src. |
| `git check-ignore -v` | `.env` and `pilot-data/` matched lines 5 and 99. Tracked `.env.example` returned no match (exit 1). Local and production env variants, PEM/key, log, tmp directory and file, coverage, frontend dist, data/raw, eval-outputs, local-eval and local-evaluation probes all matched ignore rules. |
| `git grep -lE` for secret patterns | No matches (exit 1) for long Google, GitHub, OpenAI-style or Slack tokens, AWS access key IDs or private-key headers. |
| `git grep -cE` for database schemes, then masked match review | 26 matching lines in 14 files; classification below. No real deployment URI found. |
| `git grep -cE` for email and contiguous ten-digit Indian mobile patterns | No matches (exit 1). Reviewed the synthetic event and response fixtures, schema tests and privacy guidance in README and discovery notes. No customer PII observed. |
| `npm test` | Vite build succeeded; 114/114 tests in nine files passed, including 19 fixture-schema and 19 hygiene tests. |

Database matches: `.env.example` contains a placeholder. Phase 1 plans 1, 2, 4, 6, 7 and 8, summary 1 and phase research contain examples, test sentinels and scheme checks. Backend config names accepted prefixes in validation text. Config, errors, hygiene and server-lifecycle tests use placeholders, prefix checks or synthetic test endpoints/sentinels.

`backend/test/fixtures/foundation-fixtures.json` contains probe/error envelopes and one explicitly synthetic event with invented labels and placeholders. `backend/test/fixture-schemas.test.js` checks shapes, synthetic identifiers and rejection of unexpected fields. Path and regex checks plus manual sampling cannot rule out all PII or secrets. User-managed Atlas and Render dashboard secrets are outside scope; live log inspection remains for Plan 1.8.
