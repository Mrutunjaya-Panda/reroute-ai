---
phase: 5
plan: 13
wave: 8
depends_on: [12]
gap_closure: false
autonomous: true
---
# Plan 5.13: Final audits, ONE consolidated regression and Phase 5 evidence index
## Objective
Run the final read-only secret/PII/tracked-file/Git-history audits and exactly one consolidated final regression across build, backend tests, Playwright E2E and focused docs/evaluation tests; capture real outputs in sanitized evidence, capture honest browser/visual evidence, index all Phase 5 evidence, and update the walkthrough and AI usage log with real results only.
## Context
- `.gsd/DECISIONS.md` Phase 5 submission/verification constraints (lines 613–626)
- `.gsd/ROADMAP.md` Phase 5 expected evidence and acceptance criteria
- `.gsd/phases/5/RESEARCH.md` §2, §5
- `docs/evidence/phase4-index.md`, `docs/evidence/phase4-browser.md`, `docs/evidence/phase4-regression.md`, `docs/evidence/phase4-owner.md`
- `docs/evidence/phase5-owner.md`, `docs/evidence/phase5-bonus.md`, `docs/evidence/phase5-evaluation.md`
- `docs/walkthrough.md`, `docs/AI_USAGE_LOG.md`, `docs/submission-summary.md`, `.env.example`
- `package.json`, `backend/package.json`, `frontend/package.json`, `e2e/`
## Tasks
<task type="auto">
  <name>Run final audits and ONE consolidated regression and write sanitized regression evidence</name>
  <files>docs/evidence/phase5-regression.md</files>
  <action>Run the final read-only audits and ONE consolidated final regression using the commands shown in the verify block, each in its own PowerShell 5.1 invocation (no `&&`/`||`), and record sanitized findings and actual outputs in `docs/evidence/phase5-regression.md`: secret/PII scan of tracked files and Git history (markers such as `AIza`, `sk-`, `ghp_`, `-----BEGIN`, `Bearer `, `mongodb://`/`mongodb+srv://`, `.env` contents, raw pilot/utterances, phone/email patterns); verify no `.env*` (except `.env.example`), `pilot-data/`, `local-evaluation/`, `.local-verification/`, logs, keys or raw datasets are tracked; verify `.env.example` allowlist unchanged; verify `docs/submission-summary.md` still has 3 non-empty lines under 600 characters; verify no dead relative doc links and walkthrough/incognito evidence review. If any real secret/PII is found, stop and report/remediate without printing or committing it and never fabricate a clean audit. Do not rerun the preserved Phase 4 full suite earlier; capture real outputs, counts and failures in `docs/evidence/phase5-regression.md`; reference only existing docs (do not link not-yet-created `phase5-browser.md`/`phase5-index.md` from this file yet) and include no secrets/PII/raw data. AVOID rerunning the full build/backend/Playwright suite more than once, fabricating passes or committing raw artifacts.</action>
  <verify>npm run build
npm test --workspace backend
node node_modules/@playwright/test/cli.js test
npm test --workspace backend -- docs.test.js evaluationEvidence.test.js deploymentDocs.test.js hygiene.test.js</verify>
  <done>`docs/evidence/phase5-regression.md` contains real sanitized audit results and actual captured build/backend/Playwright/focused outputs/counts/failures; no secrets/raw artifacts are tracked; failures are reported honestly.</done>
</task>
<task type="auto">
  <name>Record browser evidence, build the evidence index and update walkthrough and AI log</name>
  <files>docs/evidence/phase5-browser.md, docs/evidence/phase5-index.md, docs/walkthrough.md, docs/AI_USAGE_LOG.md</files>
  <action>Capture representative browser screenshots under ignored `.local-verification/` and record honest representative visual review in `docs/evidence/phase5-browser.md` (mobile 360px and desktop 1440px landing/chat/ops/evaluation, keyboard/reduced-motion where evidenced, preserve prior Phase 4 evidence; no PII/secrets in screenshots or docs). Create `docs/evidence/phase5-index.md` linking all existing Phase 5 evidence (`phase5-owner.md`, `phase5-bonus.md`, `phase5-evaluation.md`, `phase5-regression.md`, `phase5-browser.md`) plus preserved Phase 4 index/verification context; mention optional later B1 feasibility doc as inline code only, not a Markdown link, until/if created by plan 5.15. Update `docs/walkthrough.md` with honest rehearsal/actual timing results and now-valid Markdown links to `docs/evidence/phase5-evaluation.md`, `docs/evidence/phase5-regression.md`, `docs/evidence/phase5-index.md` while preserving its 20-minute outline, demo script and rehearsal checklist. Append a Phase 5 implementation/regression/live summary to `docs/AI_USAGE_LOG.md` recording only real results from this phase and honest limitations (independent verification pending or recorded by later plan; owner B1 decision pending), with no secrets/PII/transcripts. AVOID fabricated counts, dead links, overriding preserved Phase 4 evidence, or claiming final PASS before verification. Steps: 1) write browser evidence; 2) create index and update links; 3) update walkthrough/AI log; 4) run focused docs tests.</action>
  <verify>npm test --workspace backend -- docs.test.js evaluationEvidence.test.js deploymentDocs.test.js hygiene.test.js</verify>
  <done>Browser evidence recorded honestly; `docs/evidence/phase5-index.md` links all existing Phase 5 evidence; walkthrough has rehearsal results and valid new links while keeping required sections; AI usage log records real sanitized Phase 5 results; focused docs tests pass.</done>
</task>
## Must-Haves
- [ ] Final secret/PII/tracked-file/Git-history audits and ONE consolidated build/backend/Playwright/focused regression have real captured outputs and honest failure reporting.
- [ ] Browser evidence/visual review and Phase 5 evidence index exist with no dead links; walkthrough and AI usage log reflect real results only and preserve preserved Phase 4 evidence context.
- [ ] No secrets, raw pilot/PII or raw artifacts are committed; no premature Phase 5 final PASS is claimed.
## Success Criteria
- [ ] All tasks verified passing; consolidated regression and focused docs/evaluation/deployment/hygiene tests green (or failures recorded honestly).
- [ ] Evidence index/walkthrough/AI log are sanitized, complete and link-valid for the plan 5.14 verifier.
