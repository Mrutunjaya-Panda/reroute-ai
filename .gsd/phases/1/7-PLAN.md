---
phase: 1
plan: 7
wave: 5
depends_on:
  - "3"
  - "4"
  - "5"
  - "6"
gap_closure: false
files_modified:
  - render.yaml
  - README.md
  - docs/evidence/phase1-hygiene-audit.md
  - docs/AI_USAGE_LOG.md
autonomous: true
user_setup: []
must_haves:
  truths:
    - "render.yaml defines exactly one Render free Node web service with Node 22 pinning, a build that installs with npm ci and builds the frontend, npm start, /health health check, production environment and a secret MONGODB_URI marker, with no credential values."
    - "README.md honestly documents the Phase 1 foundation, setup/configuration/commands, architecture boundaries, HTTP contracts, Render Blueprint and manual dashboard fallback, docs links and limitations without stale pre-implementation status or literal database connection strings."
    - "A real repository hygiene audit records actual git ignore, tracked-file, credential, PII/raw-pilot and fixture checks plus a truthful AI usage log entry, without claiming live deployment or unrun checks."
  artifacts:
    - "render.yaml exists with the single-service Blueprint contract; region and schema validation remain explicitly pending the deployment checkpoint with README manual fallback."
    - "README.md is updated from pre-implementation status to Phase 1 foundation status with required commands, paths, endpoints, config and fallback instructions."
    - "docs/evidence/phase1-hygiene-audit.md exists with real observed command results, scope and limitations."
    - "docs/AI_USAGE_LOG.md retains prior entries, updates project status and includes the Phase 1 implementation/hygiene work entry."
  key_links:
    - "README commands, config, Node pin, build/start commands and health path match package.json, .env.example and render.yaml."
    - "README links docs/discovery.md, docs/tms-contract-notes.md, docs/AI_USAGE_LOG.md and the hygiene audit; the audit references the real fixture and placeholder checks."
---

# Plan 1.7: Render Blueprint, Honest README and Repository Hygiene Audit

## Objective

Prepare the Render deployment contract and public project documentation: one-service free-tier `render.yaml`, an honest updated `README.md` with setup/config/commands and manual deployment fallback, a real repository hygiene/secret/PII audit record and a truthful AI usage log entry.

**Covers:** `REQ-ENG-01`, `REQ-ENG-03`, `REQ-ENG-04`, `REQ-SAFE-01`.

Purpose: Phase 1 deployment must be reproducible by a human owner from a Blueprint or manual dashboard steps, and the public repository must accurately describe what exists, what is merely planned and how secrets/data are kept out. This plan records real audit evidence before any live provisioning.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §4.2, §4.3, §5, §7.7, §9.1, §9.11, §10.1, §11
- `.gsd/DECISIONS.md` — D-005, D-006, D-007 and `## Phase 1 Decisions` (Repository, Deployment, Constraints)
- `.gsd/REQUIREMENTS.md` — `REQ-ENG-01`, `REQ-ENG-03`, `REQ-ENG-04`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 deliverables, acceptance criteria and expected evidence
- `.gsd/phases/1/RESEARCH.md` — §1.3 items 1, 5 and 8, §2.1, §2.9, §3.2, §3.3, §4.2, §4.4
- `.gsd/RESEARCH.md` — §5.2 deployment findings (read-only; schema/region remain unverified)
- `README.md` — existing pre-implementation content to update
- `.env.example`, `package.json`, `backend/package.json`, `frontend/package.json`, `.node-version`, `.gitignore`
- `docs/AI_USAGE_LOG.md`, `docs/discovery.md`, `docs/tms-contract-notes.md`, `docs/evidence/` if present
- `AGENTS.md` — PowerShell 5.1 discipline, secrets/PII rules, evidence rules, documentation expectations

Decisions and tensions applied:
- **Setup scripts:** the root `package.json` scripts plus README instructions are the setup contract; do not add extra shell scripts.
- **Reserved boundaries vs no empty directories:** README documents reserved `controllers/`, `services/`, `repositories/`, `integrations/` and `policies/` boundaries as future locations that are intentionally not created yet.
- **Render region/Blueprint schema (resolving RESEARCH tension 8):** include `region: singapore` as a documented default and mark Blueprint field/region validation pending the Plan 1.8 provisioning checkpoint; README provides the complete manual dashboard fallback if Blueprint validation fails.
- **Trust proxy vs cookies:** README says `trust proxy` is configured for future proxy awareness; cookies/sessions are not implemented or verified in Phase 1. Do not claim secure-cookie verification.
- **REQ-ENG-06 mapping:** README describes the Phase 1 sanitized error/log foundation but does not mark `REQ-ENG-06` complete; full coverage remains Phase 3 primary.
- **No live claims:** README must not claim a live deployment URL, cold-start timing or measured impact before Plan 1.8 records real evidence. Plan 1.8 will append those observations.
- Do not edit `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gitignore`.

## Tasks

<task type="auto">
  <name>Create single-service Render Blueprint for Node 22 free deployment</name>
  <files>
    render.yaml
  </files>
  <action>
    Create `render.yaml` defining exactly one Render free Web Service for the same-origin backend and built frontend.

    Steps:
    1. Define one service entry with `type: web`, `name: reroute-ai`, `runtime: node`, `plan: free`, `region: singapore`, `buildCommand` that runs `npm ci` and then `npm run build` as a single Render Linux shell command, `startCommand: npm start`, and `healthCheckPath: /health`. Do not define databases, workers, cron jobs, disks or additional services.
    2. Set environment variables in the Blueprint:
       - `NODE_VERSION` with value `22.23.1`
       - `NODE_ENV` with value `production`
       - `HOST` with value `0.0.0.0`
       - `LOG_LEVEL` with value `info`
       - `TRUST_PROXY_HOPS` with value `"1"` (quoted string in YAML)
       - `MONGODB_URI` with `sync: false` and no value, so Render prompts for the secret at provisioning time
       Do not set `PORT`; Render injects it and the server reads it. Do not include any connection string, API key or secret value. Do not add Gemini, TMS, session or evaluator variables.
    3. Add concise YAML comments only if helpful, noting that the region and Blueprint schema are validated during the Plan 1.8 provisioning checkpoint and that README documents the manual dashboard fallback. Keep the file valid YAML and minimal.
    4. Do not alter `package.json`, `.node-version` or `.env.example`; the Blueprint must align with the existing root scripts and the Node pin.

    AVOID: defining more than one service or paid plans because the approved deployment is one Render free web service.
    AVOID: placing `MONGODB_URI` values or any credential in `render.yaml` because secrets are user-managed only.
    AVOID: setting a custom `PORT` because Render injects it and the app binds it.
    USE: existing root `npm ci`, `npm run build`, `npm start` contract, `/health` check path and Node 22.23.1 pin with `.node-version` as backup.
  </action>
  <verify>node -e "const fs=require('fs');const s=fs.readFileSync('render.yaml','utf8');const need=['type: web','plan: free','runtime: node','region: singapore','startCommand: npm start','healthCheckPath: /health','NODE_VERSION','22.23.1','NODE_ENV','production','MONGODB_URI','sync: false'];const miss=need.filter(function(x){return !s.includes(x)});if(miss.length||!/buildCommand:.*npm ci.*npm run build/.test(s)){console.error('render.yaml issue',miss);process.exit(1)};if(s.split('type: web').length!==2){console.error('must define exactly one web service');process.exit(1)};if(s.includes('mongodb+srv://')||s.includes('mongodb://')){console.error('connection string must not appear');process.exit(1)};console.log('render.yaml single-service structure ok');"</verify>
  <done>
    - `render.yaml` exists and the structural verification passes with exactly one free Node web service.
    - Node 22.23.1, production env, build/install, `npm start`, `/health` and secret `MONGODB_URI` marker are present with no credential value or `PORT` override.
    - Region/schema uncertainty is documented for checkpoint validation, and README fallback remains the contingency.
  </done>
</task>

<task type="auto">
  <name>Update README with honest Phase 1 status, setup, architecture, deploy fallback and limitations</name>
  <files>
    README.md
  </files>
  <action>
    Update `README.md` from pre-implementation status to an honest, useful Phase 1 foundation README. Preserve accurate business context and roadmap sections, and remove stale claims that no implementation exists.

    Steps:
    1. Replace the top status callout so it no longer says pre-implementation. State that Phase 1 foundation is implemented and locally testable: npm workspaces, validated configuration, sanitized logging/error foundation, MongoDB lifecycle, health/readiness endpoints, honest landing shell, production static serving, automated tests, discovery/TMS docs, hygiene audit and Render Blueprint. State that customer chat, operations console, TMS client, Gemini integration, evaluator APIs, durable jobs, auth/sessions and live deployment evidence are not yet implemented or pending later phases/checkpoints. Do not include a live deployment URL or claim deployment/cold start has been verified in this plan.
    2. Add a concise `Current Phase 1 Foundation` section clearly separating implemented items from planned later-phase capabilities. Note:
       - `trust proxy` is configured from validated config for future proxy awareness, but no cookies/sessions/CSRF exist and secure-cookie behavior is not verified until Phase 4.
       - Error handling and sanitized logging are Phase 1 foundations; do not claim `REQ-ENG-06` complete because full coverage across later error sources is Phase 3 primary.
       - Reserved backend boundaries (`controllers/`, `services/`, `repositories/`, `integrations/`, `policies/`) are intentional future locations and are not created until their first real module lands; no empty placeholder directories or `.gitkeep` files exist.
    3. Setup section: prerequisites Node 22 (`22.23.1` pinned in `.node-version`; `engines.node` is `>=22.12` and below 23) and npm; run `npm install` or `npm ci`; copy `.env.example` to `.env` and fill `MONGODB_URI` from the user's own Atlas cluster without committing `.env`. Explain the ten Phase 1 variables in a compact table: `NODE_ENV`, `PORT`, `HOST`, `MONGODB_URI`, `MONGODB_MAX_POOL_SIZE`, `MONGODB_MIN_POOL_SIZE`, `MONGODB_SERVER_SELECTION_TIMEOUT_MS`, `MONGODB_CONNECT_TIMEOUT_MS`, `LOG_LEVEL`, `TRUST_PROXY_HOPS`, with defaults and notes. State that no Gemini, TMS, session or evaluator credentials are required for Phase 1 startup, and do not include any literal database URI scheme or real value in README.
    4. Commands section: document `npm install`/`npm ci`, `npm run dev` (concurrently runs backend and Vite dev server with dev proxy), `npm run build` (builds `frontend/dist`), `npm test` (root pretest builds frontend, then runs backend Vitest/Supertest), `npm test --workspace backend` after a build, and `npm start` (production server start; on Render `NODE_ENV=production` and `PORT` are injected; for local same-origin static smoke build first and set `NODE_ENV=production` in the environment or `.env`). Note that tests are offline and do not need Atlas, TMS, Gemini or private pilot data.
    5. Architecture and structure section: show a concise tree of root files (`package.json`, `package-lock.json`, `.node-version`, `.env.example`, `render.yaml`, `backend/`, `frontend/`, `docs/`), backend source files under `backend/src/` (`app.js`, `server.js`, `config/`, `db/`, `routes/`, `middleware/`, `utils/`), frontend source files, tests/fixtures, docs and evidence. Explain app factory versus server startup separation, pure validated config, allowlisted JSON logging, error envelope, health/readiness, production-only static serving with guarded SPA fallback, and Vite dev proxy to `http://127.0.0.1:5000`.
    6. HTTP contract table: `GET /health` returns 200 `{"status":"ok"}` without touching the database; `GET /ready` returns 200 `{"status":"ready"}` when ready or 503 `{"error":{"code":"NOT_READY","message":"Service is not ready"}}` with bounded timeout; unknown `/api/*` returns JSON 404 `{"error":{"code":"NOT_FOUND","message":"Not found"}}`; `/` and client routes serve built HTML only in production; static assets are served same-origin. Explain 404/500 sanitized envelope and no stack traces/secrets.
    7. Deployment section: explain `render.yaml` defines one free Node web service with Node 22.23.1, build that runs `npm ci` then `npm run build`, `npm start`, health path `/health`, `NODE_ENV=production`, `HOST=0.0.0.0`, `TRUST_PROXY_HOPS=1`, `MONGODB_URI` secret marker and default `region: singapore`. Provide complete manual dashboard fallback: connect the repo, create one free Node web service, set build command to run `npm ci` and then `npm run build`, start command `npm start`, health check path `/health`, set the environment variables (secret `MONGODB_URI` only in the dashboard, never in Git), verify Node 22.x in the build log and not Node 26, confirm free instance type and single service. Note Blueprint schema/region validation and live deployment/cold-start evidence are pending the Plan 1.8 provisioning checkpoint; do not invent a URL or timings. Mention Atlas M0 is user-provisioned with a least-privilege user, TLS connection and network access appropriate for free Render (no fixed outbound IP, so broad access may be required with residual risk), and secrets never go in chat, docs or Git.
    8. Docs and evidence section: link `.gsd/SPEC.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md`, `.gsd/DECISIONS.md`, `docs/discovery.md`, `docs/tms-contract-notes.md`, `docs/AI_USAGE_LOG.md` and `docs/evidence/phase1-hygiene-audit.md` (link is valid once Plan 1.7 Task 3 creates it). Keep the AI-assisted development disclosure and privacy/security section, updating any future-tense claims so implemented Phase 1 pieces are described accurately and later features remain clearly planned.
    9. Limitations section: state clearly that live Atlas/Render connectivity, live health/landing smoke and cold-start timing are pending Plan 1.8; later-phase features (chat, console, TMS client, Gemini, evaluator, jobs, auth/sessions/cookies) are not implemented; discovery/TMS notes are sanitized planning evidence, not implemented behavior; tests are offline and do not prove live infrastructure.
    10. Ensure the final README contains no occurrence of the literal word `pre-implementation`, no literal database connection-string scheme, no secrets or PII, and no fabricated deployment URL or measurements.

    AVOID: claiming Phase 1 is deployed, healthy on a live URL or cold-start measured before Plan 1.8 evidence exists.
    AVOID: claiming secure cookies/sessions are verified or that `REQ-ENG-06` is complete because those are later-phase responsibilities.
    AVOID: including actual connection strings, credentials, private pilot data or dead links to unimplemented `/chat` or `/ops` routes.
    USE: clear implemented-versus-planned labeling, real script names, the ten Phase 1 variables and the documented manual dashboard fallback.
  </action>
  <verify>node -e "const fs=require('fs');const s=fs.readFileSync('README.md','utf8');const need=['npm test','npm run build','npm start','.env.example','render.yaml','docs/discovery.md','docs/tms-contract-notes.md','docs/AI_USAGE_LOG.md','docs/evidence/phase1-hygiene-audit.md','/health','22.23.1'];const miss=need.filter(function(x){return !s.includes(x)});if(miss.length){console.error('README missing',miss);process.exit(1)};if(s.includes('pre-implementation')||s.includes('mongodb+srv://')||s.includes('mongodb://')){console.error('README contains stale status or literal connection string');process.exit(1)};console.log('README Phase 1 sections and links ok');"</verify>
  <done>
    - `README.md` accurately reflects Phase 1 foundation status with implemented versus planned items clearly separated.
    - Setup, config table, commands, architecture, HTTP contracts, Render Blueprint/manual fallback, docs links and limitations are documented.
    - Required strings are present; no stale pre-implementation status, literal database URI scheme, credentials, PII, dead feature links or fabricated live claims exist.
  </done>
</task>

<task type="auto">
  <name>Run repository hygiene audit, write evidence document and append AI usage log entry</name>
  <files>
    docs/evidence/phase1-hygiene-audit.md
    docs/AI_USAGE_LOG.md
  </files>
  <action>
    Run real repository hygiene checks and record the observed results truthfully, then update the AI usage log.

    Steps:
    1. From the repository root, run each read-only check separately (never chain commands) and capture real output or exit status:
       - `git status --short`
       - `git ls-files`
       - `git ls-files -- ".env*"`
       - `git check-ignore -v .env`, `git check-ignore -v pilot-data/`, `git check-ignore -v .env.example`
       - a high-confidence credential scan over tracked files for cloud/API key prefixes and private-key headers (for example patterns matching `AIza`, `ghp_`, `sk-`, `xox` prefixes with long token bodies or `-----BEGIN` private key blocks); expect no real matches.
       - a connection-string placeholder review: search tracked files for database URI schemes and manually classify every match as placeholder, test sentinel or violation. Expect only `.env.example` placeholders and test sentinels in config/error/DB tests; no real URI.
       - a raw-pilot/evaluation-output path audit via `git ls-files` confirming no tracked files under `pilot-data/`, `data/raw/`, `eval-outputs/`, `local-eval/`, `local-evaluation/` or similar ignored output directories.
       - review the fixture JSON and schema tests as synthetic-only; do not read `pilot-data/`.
    2. If any real credential, real customer PII, raw pilot record or private key is found: do not copy the value into any file, log or report; stop and return blocked with the affected path/type only so the human can rotate/remove it. Never record a fabricated clean result.
    3. Create `docs/evidence/phase1-hygiene-audit.md` with:
       - Title, audit date (actual date observed), scope (current tracked tree plus new docs, not a full git-history rewrite) and method.
       - A table of checks actually run with sanitized command names and observed results (exit status/no matches/placeholder-only classification). Never include secret values, real URIs, raw PII or raw pilot records.
       - Ignore verification results for `.env` variants, `.env.example` unignored, `pilot-data/`, keys, logs, temp files, coverage, dist and evaluation outputs.
       - Tracked-file audit result: `.env.example` is the only tracked env file; no tracked raw pilot/eval/key/log/build files; reserved directories not tracked/created.
       - Credential/connection-string scan result explaining that matches are only documented placeholders/sentinels, with no real values.
       - PII/raw-pilot review result: no raw pilot data read; fixtures synthetic and schema-tested; docs explain privacy rules; note the limitation that regex/path checks cannot prove absence of all possible PII and manual review supplemented them.
       - Fixture hygiene result referencing the automated fixture-schema and hygiene tests.
       - Explicit note that this audit was performed before live deployment (Plan 1.8) and does not cover user-managed Render/Atlas dashboard secrets; live logs are inspected in Plan 1.8.
       - Do not include literal database connection-string schemes or private-key headers in the audit file; describe categories instead.
    4. Update `docs/AI_USAGE_LOG.md`: retain all existing entries; update the Project Context status line from `application implementation has not started` to a truthful Phase 1 foundation state that notes implementation/tests/docs are in place and live Render deployment is pending the Plan 1.8 provisioning checkpoint. Insert a new dated entry under `## Work Performed` after the Phase 1 docs entry, titled `### 2026-12-24 — Phase 1 — Render blueprint, README and repository hygiene audit` using the Future Phase Entry Format fields: AI tools/model used (OpenCode environment; session runtime may vary), task and scope, sanitized inputs/references, artifacts produced, human review status (pending or actual observed, never invented), corrections/rejected suggestions, privacy/security checks actually run, verification evidence from real commands/tests, and limitations/unverified items (no live deployment or cold-start evidence yet; audit scope current tree). Include no secrets, real URIs, raw prompts, tenant IDs or customer PII.
    5. Do not claim a live deployment, healthy URL or cold-start measurement in README, the audit or the AI log; those belong to Plan 1.8 evidence.

    AVOID: writing a generic "all clean" claim without actual command outputs because evidence must be real and specific.
    AVOID: reproducing any suspicious secret or PII value in the audit or AI log; report only type/path and stop if a real value is found.
    AVOID: claiming full git-history forensics or exhaustive PII detection beyond what was actually checked.
    USE: read-only local commands, sanitized result summaries, placeholder/sentinel classification and explicit limitations.
  </action>
  <verify>node -e "const fs=require('fs');const p='docs/evidence/phase1-hygiene-audit.md';const s=fs.readFileSync(p,'utf8');const a=fs.readFileSync('docs/AI_USAGE_LOG.md','utf8');const r=fs.readFileSync('README.md','utf8');const low=s.toLowerCase();const need=['git check-ignore','git ls-files','secret','fixture','pilot-data'];const miss=need.filter(function(x){return !low.includes(x.toLowerCase())});if(miss.length){console.error('audit missing',miss);process.exit(1)};if(!a.includes('Phase 1')||!a.toLowerCase().includes('hygiene')||a.includes('application implementation has not started')){console.error('AI log Phase 1 hygiene entry or status update missing');process.exit(1)};if(!r.includes('docs/evidence/phase1-hygiene-audit.md')){console.error('README audit link missing');process.exit(1)};if(s.includes('mongodb+srv://')||s.includes('mongodb://')||s.includes('-----BEGIN')){console.error('audit contains secret-like literal');process.exit(1)};console.log('hygiene audit, README link and AI log update verified');"</verify>
  <done>
    - Real local audit checks were run and `docs/evidence/phase1-hygiene-audit.md` records observed results, scope and limitations truthfully.
    - The audit confirms ignored secret/raw-pilot paths, placeholder-only `.env.example`, synthetic fixtures and no tracked credentials/PII/raw pilot records, with no sensitive values reproduced.
    - `docs/AI_USAGE_LOG.md` retains prior entries, updates project status and contains a truthful Phase 1 blueprint/README/hygiene entry without claiming live deployment.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] `render.yaml` defines one free Node web service with Node 22.23.1, build/install, `npm start`, `/health`, production env and secret `MONGODB_URI` marker, with no credential value.
- [ ] README documents honest Phase 1 status, setup/config/commands, structure, HTTP contracts, Render manual fallback, docs links and limitations; no stale `pre-implementation` or literal connection string.
- [ ] Hygiene audit and AI log record real observed checks, limitations and the pending live deployment checkpoint without fabricated claims.
- [ ] Blueprint region/schema validation remains explicitly pending checkpoint validation with README manual fallback; no cookies/session or `REQ-ENG-06` completion claims exist.

## Success Criteria

- [ ] Task verification checks pass with real output.
- [ ] README/render.yaml/AI log/audit are mutually consistent on commands, Node pin, health path, env vars and deployment status.
- [ ] No secret, raw pilot data or PII appears in any changed file; no source code or dependency was changed in this plan.
