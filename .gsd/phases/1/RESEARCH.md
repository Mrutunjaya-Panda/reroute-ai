---
phase: 1
researched_at: 2026-12-24
discovery_level: 2
---

# Phase 1 Research

## Objective

Answer four focused planning questions for Phase 1 — **Discovery Evidence, Foundation and Early Deployment** — so `/plan 1` can produce executable, checkable plans without redoing project discovery or making live TMS, Gemini, Atlas or Render calls:

1. Which Phase 1 constraints and agreed decisions shape the plans, and what conflicts or missing details exist across SPEC, DECISIONS, REQUIREMENTS, ROADMAP and existing research?
2. What implementation-ready design should the planner encode for the npm-workspaces JavaScript ESM foundation (layout, app factory/lifecycle, config, logger/errors, health/readiness, Mongo lifecycle with offline tests, Express 5 static/SPA serving, honest landing shell, synthetic fixtures, discovery docs)?
3. Which dependency/compatibility pitfalls and runnable verification commands belong in the plans?
4. Which manual prerequisites, checkpoints, evidence requirements and no-fabrication rules must be preserved?

This research is planning-only. No application code, tests, configs, dependencies, plans, infrastructure, commits or pushes were created or changed. Only this artifact was written.

## Discovery Level

**Level 2** — Standard research. Synthesis of authoritative local planning artifacts plus existing sanitized research (`.gsd/RESEARCH.md`, researched 2026-12-24); no live provider/TMS/Atlas/Render calls, no tenant creation, no credential use. Local read-only checks confirmed Node `v22.23.1`, npm `10.9.8`, `process.loadEnvFile` available, `--env-file-if-exists` available (`node --help`), `main...origin/main` with only `.gsd/DECISIONS.md` modified, and no tracked application files yet. All new runtime/deployment behavior is explicitly unverified below.

## Key Decisions

> These are implementation recommendations **within** the approved `## Phase 1 Decisions` (`.gsd/DECISIONS.md:524-549`) and D-001–D-011; they do not change any approved decision.

### Decision 1: Repository and workspace structure
**Question:** How should the Phase 1 monorepo be laid out so it stays small, ESM-native and compatible with one Render service?
**Options Considered:**
1. Single npm-workspaces root with `backend/` + `frontend/`, one lockfile, root scripts: matches approved decision, one `npm ci`/build on Render, no workspace tooling dependency.
2. Two independent packages without workspaces: extra install/build coordination and two lockfiles; conflicts with the agreed single-install flow.
3. A framework/meta-framework: disallowed stack and unnecessary complexity.

**Decision:** Use root `package.json` workspaces `["backend", "frontend"]`, single root `package-lock.json`, `"type": "module"` in backend and frontend packages, Node engine `>=22.12 <23`; create only real Phase 1 directories and reserve `controllers/`, `services/`, `repositories/`, `integrations/`, `policies/` for later phases with no empty placeholder directories. Keep root `dev` via dev-only `concurrently`, root `build` for frontend, root `test` for backend Vitest, and root `start` for the backend server.
**Confidence:** High (`.gsd/DECISIONS.md:534-536`; `.gsd/ROADMAP.md:59-64`).

### Decision 2: App factory and server lifecycle
**Question:** How can health/readiness/static behavior be tested offline while the real server owns Atlas and Render binding?
**Options Considered:**
1. `createApp({ config, db, logger, staticDir })` dependency-injected Express factory (no `listen`, no env read on import) + separate `server.js` that loads config, creates dependencies, listens on `HOST`/`PORT`, connects Mongo and shuts down gracefully.
2. Import-time singleton app/config: fast to write but tests would need real env/DB and module state would leak between tests.
3. Separate test-only mocking of the DB module: hides wiring and is harder to verify.

**Decision:** Adopt option 1. `server.js` validates config first (fail clearly on missing/invalid values without echoing values), then listens immediately on `config.HOST`/`config.PORT` so `/health` stays fast and Render health checks do not depend on Atlas; Mongo connection proceeds with bounded timeouts and `/ready` reflects actual DB readiness. Tests inject fake config/DB/logger and never need Atlas.
**Confidence:** High (`.gsd/DECISIONS.md:537-541`; `.gsd/RESEARCH.md:323-330`; `.gsd/REQUIREMENTS.md:204-206`).

### Decision 3: Configuration and validation
**Question:** How should environment configuration be loaded and validated without `dotenv` or secret leaks?
**Options Considered:**
1. Pure `loadConfig(env = process.env)` using Zod 4 strict schema, Node built-in env loading (`--env-file-if-exists` locally, Render-injected env in production); tests pass plain env objects.
2. `dotenv` + module-level parsing: explicitly disallowed for Phase 1 and harder to test.
3. No schema validation: violates fail-fast and centralized-default requirements.

**Decision:** Use option 1. Validate the ten Phase 1 variables with centralized defaults and safe error summaries that name variables/constraints but never values or full parsed config. Set `MONGODB_URI` as required with a `mongodb://`/`mongodb+srv://` scheme check; treat explicitly empty numeric env strings as invalid rather than silently coercing to `0`.
**Confidence:** High (`.gsd/DECISIONS.md:536-537`; `.gsd/RESEARCH.md:384,388`; `.gsd/SPEC.md:392-407`).

### Decision 4: Sanitized logging and error envelope
**Question:** What minimal logging/error foundation satisfies safety now without adding a logger dependency?
**Options Considered:**
1. In-repo JSON logger with allowlisted metadata/drop-unknown-key behavior + centralized `{ "error": { "code", "message" } }` 404/error middleware.
2. Pino/other logger: disallowed in Phase 1 and unnecessary for a small pilot.
3. Log raw `err.message`/request details: risks leaking credentials, bodies or PII; rejected.

**Decision:** Use option 1. Allowlisted context only (method, path without query, status, duration, request ID, component, event, safe error name/code); never log bodies, headers, cookies, query strings, TMS/evaluator secrets, Mongo URIs, customer fields or raw error messages/stack traces. Central 404 handler returns sanitized JSON; central Express 5 error handler maps errors to sanitized status/envelope with no stack/secret/DB detail.
**Confidence:** High (`.gsd/DECISIONS.md:538-539`; `.gsd/SPEC.md:209,384-386`; `.gsd/RESEARCH.md:158,179,184`).

### Decision 5: Honest landing shell and production static/SPA routing
**Question:** How should Phase 1 serve the frontend same-origin without dead links or Express 5 wildcard issues?
**Options Considered:**
1. React 19 + Vite 8 + Tailwind 4 minimal static landing, no router/state library; Express 5 serves `frontend/dist` and uses a narrowly guarded HTML fallback that never captures `/api`, `/health` or `/ready`; Vite dev server proxies those paths to `127.0.0.1:5000`.
2. Add React Router or marketing links to `/chat`/`/ops`: dead links and scope creep; explicitly rejected by Phase 1 decisions.
3. Express 5 `app.get('*')`: invalid/deprecated wildcard behavior; use `/{*splat}` or explicit middleware guard.

**Decision:** Use option 1. Landing copy states Phase 1 foundation status honestly and labels future chat/console as planned (no clickable dead links, no fabricated metrics). Register API/health routes before static; static-only fallback for HTML navigation; JSON 404 for unknown `/api/*`.
**Confidence:** High (`.gsd/DECISIONS.md:540`; `.gsd/SPEC.md:276,353-356`; `.gsd/RESEARCH.md:325,379`).

### Decision 6: Deployment sequencing and real-evidence checkpoints
**Question:** How should Phase 1 handle deployment while Atlas/Render are user-provisioned and cold start cannot be rushed or invented?
**Options Considered:**
1. Fully automated autodeploy claim: impossible without user accounts/credentials and would invite fabricated evidence.
2. Three explicit human checkpoints (provision, live smoke, cold start) after automated code/tests/Render config/README, stopping whenever prerequisites are missing and recording a measurement gap if an idle window cannot be observed.
3. Defer deployment to Phase 5: violates early-deployment requirement and risks late discovery of free-tier issues.

**Decision:** Use option 2. Include `render.yaml` plus manual dashboard fallback instructions; never commit `MONGODB_URI`; stop at checkpoints if Atlas/Render are unavailable; measure cold start only after a real >15-minute idle window or record the exact gap honestly.
**Confidence:** High (`.gsd/DECISIONS.md:542,545-549`; `.gsd/ROADMAP.md:66-88,96-101`; `.gsd/REQUIREMENTS.md:206-207`).

## Findings

### 1. Phase 1 constraints, decisions and cross-artifact checks (Question 1)

#### 1.1 Scope boundary and required deliverables
- Phase 1 scope is exactly 8 requirements: `REQ-DISC-01`, `REQ-DISC-02`, `REQ-SAFE-01`, `REQ-EVAL-01`, `REQ-ENG-01`, `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04` (`.gsd/DECISIONS.md:529`; `.gsd/ROADMAP.md:56`; `.gsd/REQUIREMENTS.md:268`).
- Deliverables: `docs/discovery.md` (≤2 pages, sanitized aggregates, professional roles not named personas), sanitized TMS contract notes, centralized validated config, Express app/server separation, MongoDB lifecycle, health/readiness, centralized error handling/safe logging, React/Vite/Tailwind honest landing, production same-origin static serving, automated foundation tests, synthetic fixture conventions, Render deployment config and early deployment/cold-start evidence (`.gsd/DECISIONS.md:530`).
- Explicitly **out of scope** in Phase 1: later-phase business features, authentication/sessions, TMS client, Gemini integration, evaluator endpoints, router/state libraries, dotenv, pino, auth/CSRF/session deps, Gemini SDK, alternative databases, empty placeholder directories (`.gsd/DECISIONS.md:531,535-536`).
- Zero-cost objective; one Render free web service; preserve Git/GSD history; no force push (`.gsd/DECISIONS.md:545`).

#### 1.2 Approved runtime/config defaults that plans must encode
- Node 22 (`>=22.12 <23`, local/Render pin `22.23.1` where available), JavaScript ES modules, root npm workspaces with single lockfile (`.gsd/DECISIONS.md:534`; `.gsd/RESEARCH.md:373`).
- Backend deps: `express` 5.3.0, `mongoose` 9.13.6, `zod` 4.6.7, `helmet` 9.0.0. Frontend: `react`/`react-dom` 19.3.1, `vite` 8.4.5, `@vitejs/plugin-react` 6.4.0, `tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5. Testing/tooling: `vitest` 5.1.2, `supertest` 7.3.2, dev-only `concurrently` (version not fixed by decision; lock exact resolved version) (`.gsd/DECISIONS.md:536`; `.gsd/RESEARCH.md:375-412`).
- Phase 1 env defaults: `NODE_ENV=development`, `PORT=5000`, `HOST=0.0.0.0`, `MONGODB_MAX_POOL_SIZE=10`, `MONGODB_MIN_POOL_SIZE=0`, `MONGODB_SERVER_SELECTION_TIMEOUT_MS=5000`, `MONGODB_CONNECT_TIMEOUT_MS=5000`, `LOG_LEVEL=info`, `TRUST_PROXY_HOPS=1`, plus required `MONGODB_URI`. Gemini/TMS/session/evaluator env vars are deferred (`.gsd/DECISIONS.md:537`). `.env.example` documents placeholders only and stays at repo root (`.gsd/DECISIONS.md:535,537`; `.gitignore:4-8`).
- Business-timezone/rule defaults elsewhere in SPEC (`Asia/Kolkata`, no-Sunday new scheduling, 30-min SLA, reminder/handoff 10/20 min, TMS limits, etc.) must live in centralized config as later phases consume them, but Phase 1 must not implement later-phase behavior or scatter magic numbers (`.gsd/SPEC.md:392-407`; `.gsd/REQUIREMENTS.md:204`).

#### 1.3 Cross-artifact conflicts/ambiguities the planner must navigate
1. **Reserved boundaries vs "no empty directories":** ROADMAP lists backend `controllers/services/repositories/integrations/policies` (`.gsd/ROADMAP.md:59`) and `REQ-ENG-01` expects clear boundaries (`.gsd/REQUIREMENTS.md:204`), while Phase 1 Decisions say reserve those boundaries and create each only when its first real module lands, with no empty placeholder directories (`.gsd/DECISIONS.md:535`). **Resolution:** follow the later, more specific Phase 1 Decision; document reserved boundaries in plan context/README and create only `config/`, `db/`, `routes/`, `middleware/`, `utils/`, `app.js`, `server.js`. Do not create `.gitkeep` placeholders.
2. **`REQ-ENG-06` phase mapping vs Phase 1 logging/error deliverable:** `REQ-ENG-06` (centralized error handling + sanitized structured logging) is mapped primarily to Phase 3 (`.gsd/REQUIREMENTS.md:209,270`), yet Phase 1 Decisions explicitly require centralized error handling and safe logging now (`.gsd/DECISIONS.md:530,538-539`). **Resolution:** implement the Phase 1 foundation and tests as Phase 1 deliverables; treat `REQ-ENG-06` as not "complete" for verification purposes until Phase 3 covers all later error sources (TMS/AI/evaluator); do not edit REQUIREMENTS.md.
3. **Plan frontmatter mismatch:** `.gsd/templates/PLAN.md:6-11` only shows `phase`, `plan`, `wave`, `gap_closure`, while ROADMAP requires `wave`/`depends_on` (`.gsd/ROADMAP.md:39`), the planner adapter requires `wave`/`depends_on` (`.opencode/agents/gsd-planner.md:62`), and planner skill marks `depends_on`, `files_modified`, `autonomous`, `must_haves` as required (`.agents/skills/planner/SKILL.md:269-278`). The plan-checker parses `phase, plan, wave, depends_on` (`.agents/skills/plan-checker/SKILL.md:80,199`). **Resolution:** include full planner-skill frontmatter plus `gap_closure: false`, and ensure wave numbers satisfy `max(deps)+1` (`.agents/skills/plan-checker/SKILL.md:90-93`).
4. **Plan filename convention:** execution discovers `*-PLAN.md` and invokes `.gsd/phases/{phase}/{n}-PLAN.md` (`.agent/workflows/execute.md:105-110,188`); planner adapter also uses `{n}-PLAN.md` (`.opencode/agents/gsd-planner.md:62`); plan-checker examples use IDs like `01` (`.agents/skills/plan-checker/SKILL.md:69,199`). **Resolution:** use one consistent `{n}-PLAN.md` scheme (e.g., `1-PLAN.md`, `2-PLAN.md` or `01-PLAN.md`), keep `plan` frontmatter matching the filename, and use the same IDs in `depends_on`.
5. **"Setup scripts" deliverable:** ROADMAP mentions "setup scripts" (`.gsd/ROADMAP.md:60`) while Phase 1 Decisions define root commands covering install/dev/build/test/start and a proposed structure without a required `scripts/` directory (`.gsd/DECISIONS.md:534-535`). **Resolution:** treat root `package.json` scripts + README setup instructions as the setup contract; do not add extra shell scripts unless genuinely needed, and keep any command PowerShell 5.1-safe. Existing ignored validation/search scripts under `/scripts/` are local tooling and must not be modified (`.gitignore:119-124`; `AGENTS.md:17`).
6. **`trust proxy` vs cookie settings:** ROADMAP acceptance says "proxy-aware cookie settings configured" (`.gsd/ROADMAP.md:69`), but Phase 1 has no session/cookie dependencies (`.gsd/DECISIONS.md:536`). **Resolution:** configure and test `app.set('trust proxy', config.TRUST_PROXY_HOPS)` only; do not add cookies/sessions or claim secure-cookie verification until Phase 4 (`REQ-AUTH-01`, `.gsd/REQUIREMENTS.md:131`; `.gsd/RESEARCH.md:588,618`).
7. **TMS contract notes path/format unspecified:** deliverables call for "sanitized TMS contract notes" (`.gsd/DECISIONS.md:530`) and ROADMAP says "initial sanitized TMS contract notes from RESEARCH" (`.gsd/ROADMAP.md:63`) without a filename. **Resolution:** create a separate tracked `docs/tms-contract-notes.md` (so `docs/discovery.md` stays ≤2 pages) sourced only from `.gsd/RESEARCH.md` §§2–3 and 10.3, with placeholders only; do not call TMS or create tenants.
8. **Render region and Blueprint schema not specified:** no region choice appears in SPEC/DECISIONS, and `.gsd/RESEARCH.md` §5.2 verified Render free-tier docs but not the current `render.yaml` Blueprint schema or exact Node patch availability. **Resolution:** keep region an explicit decision/checkpoint item or documented default; validate `render.yaml` against Render docs during execution and rely on the documented manual dashboard fallback (`.gsd/DECISIONS.md:542`); mark as pending verification if unvalidated.
9. **Discovery page-count measurement method not fixed:** "≤2 pages" appears in SPEC/ROADMAP/REQUIREMENTS (`.gsd/SPEC.md:145,167,448`; `.gsd/ROADMAP.md:70,99`; `.gsd/REQUIREMENTS.md:56`) but no word count/renderer is defined. **Resolution:** keep content concise, manually review rendered/printed page count at a checkpoint, and record the method/word count honestly; do not invent a hidden hard word limit as a pass/fail gate.
10. **Phase title variation:** ROADMAP title is "Discovery Evidence, Foundation and Early Deployment" (`.gsd/ROADMAP.md:50`), SPEC §12 says "Discovery Evidence, Foundation and Deployed Skeleton" (`.gsd/SPEC.md:446`); use ROADMAP title in plans to match phase lookup/validation (`.agent/workflows/plan.md:156-169`).
11. **`/ready` response body and bound not fully specified:** decisions define 200 when connected or 503 sanitized when not ready with a bounded timeout (`.gsd/DECISIONS.md:538`) but not exact JSON body or timeout config name. **Resolution:** plan should define one exact body and test it; reuse a centralized timeout (e.g., `MONGODB_SERVER_SELECTION_TIMEOUT_MS`) or add a documented config default rather than a scattered constant (`.gsd/SPEC.md:392-407`).
12. **Sequential execution vs waves:** ROADMAP/planner expect wave/depends_on ordering, but OpenCode runs same-wave plans sequentially and has no worktrees (`.opencode/agents/gsd-planner.md:62`; `AGENTS.md:78`). **Resolution:** still supply correct waves/dependencies, but do not plan any shared-file parallelism; expect one plan at a time in wave order.

**Sources:** `.gsd/DECISIONS.md:524-549`, `.gsd/ROADMAP.md:34-44,50-101`, `.gsd/SPEC.md:442-449`, `.gsd/REQUIREMENTS.md:52-57,175-209,262-303`, `.gsd/RESEARCH.md:301-419,598-623`, `.gsd/templates/PLAN.md:5-70`, `.agents/skills/planner/SKILL.md:207-295`, `.agents/skills/plan-checker/SKILL.md:75-93,138-166,186-202`, `.agent/workflows/execute.md:101-143,188`, `.opencode/agents/gsd-planner.md:58-65`, `AGENTS.md:72-99`.

---

### 2. Implementation-ready Phase 1 foundation design (Question 2)

#### 2.1 Workspace layout and scripts
- Root: `package.json` (`private: true`, workspaces `["backend","frontend"]`, `engines.node: ">=22.12 <23"`), single `package-lock.json` committed after install, `.env.example`, `render.yaml`, updated `README.md` (`.gsd/DECISIONS.md:534-537,542`; `.gsd/ROADMAP.md:59-64`).
- Backend: `backend/package.json` (`"type": "module"`), `backend/vitest.config.js`, `backend/src/{app.js,server.js,config/index.js,db/mongoose.js,routes/health.js,middleware/notFound.js,middleware/errorHandler.js,middleware/requestLogger.js,utils/logger.js}`, tests/fixtures under `backend/test/` (`.gsd/DECISIONS.md:535,541`).
- Frontend: `frontend/package.json` (`"type": "module"`), `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/{main.jsx,App.jsx,index.css}` (`.gsd/DECISIONS.md:535,540`).
- Recommended root scripts (single-command, cross-platform; `npm` lifecycle runs `pretest` internally):
  - `"dev": "concurrently -k -n backend,frontend \"npm run dev --workspace backend\" \"npm run dev --workspace frontend\""`
  - `"build": "npm run build --workspace frontend"`
  - `"pretest": "npm run build"` + `"test": "npm run test --workspace backend"` so root `npm test` always serves a freshly built `frontend/dist` for the static smoke test (`.gsd/DECISIONS.md:541`).
  - `"start": "node --env-file-if-exists=.env backend/src/server.js"` (loads root `.env` locally if present; on Render the flag is a no-op when absent and Render injects env vars; local Node 22.23.1 supports the flag — verified via `node --help`).
- Backend scripts: `"dev": "node --env-file-if-exists=../.env --watch src/server.js"` (workspace cwd is `backend/`), `"start": "node src/server.js"`, `"test": "vitest run"`. Frontend: `"dev": "vite"`, `"build": "vite build"`.
- Do **not** add TypeScript, dotenv, pino, router/state libraries, auth/session/CSRF deps, Gemini SDK, or other databases (`.gsd/DECISIONS.md:536`).

#### 2.2 Config module (`backend/src/config/index.js`)
- Export pure `loadConfig(env = process.env)` returning a validated, frozen config object; never read/parse env at module import so tests/app factory do not depend on process state (`.gsd/DECISIONS.md:537,541`).
- Zod 4 schema (note Zod 4 syntax: `error` option, `z.strictObject` for strict shapes — `.gsd/RESEARCH.md:384`):

| Variable | Rule / default | Notes |
|---|---|---|
| `NODE_ENV` | enum `development\|test\|production`; default `development` | Server enables production static serving only when `production` |
| `PORT` | coerced int `1..65535`; default `5000` | Render injects `PORT`; bind it directly |
| `HOST` | non-empty string; default `0.0.0.0` | Pass to `app.listen(PORT, HOST)` |
| `MONGODB_URI` | required non-empty; prefix `mongodb://` or `mongodb+srv://` | Never logged/echoed; missing/invalid fails clearly |
| `MONGODB_MAX_POOL_SIZE` | int `>=1`; default `10` | Maps to Mongoose `maxPoolSize` |
| `MONGODB_MIN_POOL_SIZE` | int `>=0` and `<= maxPoolSize`; default `0` | Maps to `minPoolSize` |
| `MONGODB_SERVER_SELECTION_TIMEOUT_MS` | int `>=1`; default `5000` | Maps to `serverSelectionTimeoutMS`; reusable readiness bound |
| `MONGODB_CONNECT_TIMEOUT_MS` | int `>=1`; default `5000` | Maps to `connectTimeoutMS` |
| `LOG_LEVEL` | enum `debug\|info\|warn\|error`; default `info` | Logger threshold |
| `TRUST_PROXY_HOPS` | int `>=0`; default `1` | `app.set('trust proxy', value)` |

- Pitfall: `z.coerce.number()` turns an empty string into `0`; reject empty/whitespace numeric strings before coercion (especially `MONGODB_MIN_POOL_SIZE` and `TRUST_PROXY_HOPS`, where `0` is valid) so malformed env fails rather than silently changing behavior.
- Error reporting: catch `ZodError`, map issues to `VariableName: reason` text (paths and safe rule messages only), throw/return a sanitized error; no raw values, URI, or full env dump; `server.js` logs the safe summary and exits non-zero. Tests must assert secret-like invalid URI values never appear in thrown message/log output (`.gsd/DECISIONS.md:537`; `.gsd/REQUIREMENTS.md:204-205`).
- `.env.example`: placeholders for the ten variables above only (`MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<database>?retryWrites=true&w=majority`); no real credentials/URIs, no Gemini/TMS/session/evaluator variables (`.gsd/DECISIONS.md:537`; `.gsd/SPEC.md:235`). `.gitignore` already ignores `.env`, `.env.*` except `.env.example`/`.env.*.example` (verified: `.gitignore:4-8`; `git check-ignore` confirms `.env` ignored by line 5 and `.env.example` unignored via `!` line 7).

#### 2.3 App factory, middleware order and server lifecycle
- `createApp({ config, db, logger, staticDir })` returns an Express app without listening and without reading env (`.gsd/DECISIONS.md:538`). Recommended wiring order:
  1. `app.disable('x-powered-by')`; `app.set('trust proxy', config.TRUST_PROXY_HOPS)`.
  2. `app.use(helmet())` — remember to verify the landing shell still loads with the chosen CSP in the deployed smoke; adjust CSP minimally only if required and document it (`.gsd/DECISIONS.md:536,540`; `.gsd/RESEARCH.md:385`).
  3. Request logging middleware using the sanitized logger (method, `req.path` without query string, status, duration, request ID; no body/headers/cookies/query).
  4. `GET /health` and `GET /ready` routes (before static serving).
  5. Production-only `express.static(staticDir)` + guarded SPA fallback (Section 2.6).
  6. Central `notFound` middleware (404 JSON envelope).
  7. Central Express 5 error middleware `(err, req, res, next)` (`.gsd/DECISIONS.md:538-539`; `.gsd/RESEARCH.md:379`).
- `backend/src/server.js` responsibilities: call `loadConfig(process.env)` first; create logger from config; create Mongo lifecycle; create app; `const server = app.listen(config.PORT, config.HOST, ...)`; start Mongo connection with bounded timeouts; log sanitized startup metadata (`port`, `host`, `nodeEnv`, `nodeVersion`) without secrets/URI; handle `server.on('error')`; graceful shutdown on `SIGTERM`/`SIGINT` closing HTTP server then DB with a bounded wait; handle `unhandledRejection`/`uncaughtException` by logging sanitized error metadata and exiting non-zero (`.gsd/DECISIONS.md:538`; `.gsd/RESEARCH.md:315,323-330`).
- Listen-before/independent-of-Atlas is deliberate: Render health checks (2xx/3xx within 5s) must not fail due to Atlas slowness (`.gsd/RESEARCH.md:316,326`), while `/ready` reports the truth. Missing/invalid `MONGODB_URI` still fails before listening, satisfying fail-fast config validation (`.gsd/DECISIONS.md:537`; `.gsd/REQUIREMENTS.md:205`).
- Tests never start `server.js` against a real DB; Supertest calls the factory app with injected fakes. Add a small unit test if useful for exported lifecycle helpers, but no real network/Atlas access.

#### 2.4 Sanitized logger and centralized error contract
- `backend/src/utils/logger.js`: `createLogger({ level, stream })`; methods `debug/info/warn/error`; each writes one JSON line with `time` (ISO), `level`, `message`, and allowlisted context keys only (e.g., `component`, `event`, `requestId`, `method`, `path`, `statusCode`, `durationMs`, `errorName`, `errorCode`). Drop/deny unknown keys; never log request bodies, headers, cookies, query strings, `authorization`, `tms_api_key`, Mongo URI/credentials, customer/address/phone/PIN/AWB fields, payment links, raw error messages, stack traces or raw TMS details (`.gsd/DECISIONS.md:539`; `.gsd/SPEC.md:384-386`; `.gsd/RESEARCH.md:158,179,184`).
- Error serialization: log safe `error.name` and validated alphanumeric `error.code`/status; do not serialize `err.message` by default for unexpected errors. Operational code can log explicit safe event/message strings.
- Central error middleware: always return `{ "error": { "code": "...", "message": "..." } }`; 404 code `NOT_FOUND`; generic server failure `INTERNAL_ERROR` with HTTP 500; known readiness failure `NOT_READY` with 503; if `res.headersSent`, delegate to Express default handling (`.gsd/DECISIONS.md:538`). Never include `stack`, `details`, DB errors, credentials, PII, raw upstream errors (`.gsd/SPEC.md:209`; `.gsd/REQUIREMENTS.md:209`).
- Tests (real behavior, negative cases): missing route returns 404 envelope; thrown error containing a sentinel secret/PII returns 500 envelope with no sentinel/stack; logger drops unknown secret keys and redacts/omits sentinel values while preserving safe allowlisted fields and level filtering; malformed JSON behavior only if JSON parsing is added (not needed in Phase 1 routes) (`.gsd/ROADMAP.md:77-79`; `.agent/workflows/plan.md:343-355`).

#### 2.5 `/health`, `/ready` and MongoDB lifecycle with offline tests
- `GET /health`: fast liveness, no DB access, no auth; returns HTTP 200 with a minimal JSON body such as `{ "status": "ok" }`. Must respond even when Atlas is down/unconfigured at runtime (`.gsd/DECISIONS.md:538`; `.gsd/RESEARCH.md:326`).
- `GET /ready`: calls injected DB readiness with a bounded timeout; 200 `{ "status": "ready" }` when ready; 503 sanitized envelope (e.g., `{ "error": { "code": "NOT_READY", "message": "Service is not ready" } }`) when not ready/timeout/error. Define and test one exact response shape; never include DB host/URI/error details (`.gsd/DECISIONS.md:538`; `.gsd/REQUIREMENTS.md:205`).
- DB module `backend/src/db/mongoose.js`: factory (e.g., `createMongoConnection({ config, logger })`) exposing `connect()`, `disconnect()`, `isReady()`, `checkReadiness()`; uses one shared Mongoose connection with `maxPoolSize`, `minPoolSize`, `serverSelectionTimeoutMS`, `connectTimeoutMS` from config (`.gsd/DECISIONS.md:537`; `.gsd/RESEARCH.md:339,347`). `isReady`/`checkReadiness` uses `mongoose.connection.readyState === 1` plus optional bounded ping; log only sanitized connection event names (`connected`, `disconnected`, `reconnected`, `error` category), never URI/credentials/raw messages (`.gsd/RESEARCH.md:345-350`).
- Offline test strategy: inject fake DB objects: `{ checkReadiness: () => true }` → 200; false/reject → 503; never-resolving promise with a small configured timeout (e.g., test config `MONGODB_SERVER_SELECTION_TIMEOUT_MS: 20`) → 503 quickly. `/health` test still returns 200 when DB is disconnected/throws. Call-spy test asserts `/health` never invokes DB readiness (`.gsd/DECISIONS.md:541`; `.gsd/REQUIREMENTS.md:191`).
- No real Atlas connection or credential is used by automated tests; real connectivity from Render is a deployment smoke item (`.gsd/RESEARCH.md:342,617`; `.gsd/DECISIONS.md:541,547`).

#### 2.6 Production static serving and Vite dev proxy (Express 5)
- In production, resolve `frontend/dist` from module location with ESM-safe paths (`import.meta.dirname`/`fileURLToPath`, not `__dirname`; from `backend/src/app.js`, `../../frontend/dist`), and serve it with `express.static(staticDir)`. `dist/` is git-ignored and produced by `npm run build` (`.gitignore:10-15`; `.gsd/DECISIONS.md:540`).
- SPA fallback must be Express 5-compatible: use `app.get('/{*splat}', ...)` or explicit middleware after routes; guard so fallback serves `index.html` only for `GET`/`HEAD` HTML navigations, never for `/api/*` (including unknown `/api/...`), `/health`, `/ready` or non-HTML requests; unknown `/api/*` falls through to JSON 404 (`.gsd/RESEARCH.md:325,379`; `.gsd/DECISIONS.md:540`).
- In development, Vite dev server proxies `/api`, `/health` and `/ready` to the backend; use `http://127.0.0.1:5000` rather than `localhost` to avoid Windows Node IPv6 resolution issues when the backend binds `0.0.0.0` IPv4 (`.gsd/DECISIONS.md:540`; local env Windows/PowerShell 5.1, `AGENTS.md:85-86`).
- Static-serving tests should use the built `frontend/dist` (root `pretest` builds it): `GET /` returns 200 HTML, a client route (e.g., `/planned`) returns `index.html`, a built asset returns 200, `GET /health` and `GET /ready` still hit their handlers, and `GET /api/unknown` returns JSON 404 (not HTML). These test actual routing behavior, not just Express (`.gsd/DECISIONS.md:541`; `.gsd/ROADMAP.md:78-79`; `.agent/workflows/plan.md:343-355`).

#### 2.7 Honest React/Vite/Tailwind landing shell
- React 19 + Vite 8 + Tailwind 4 minimal single-page landing, no router/state library; `vite.config.js` uses `@vitejs/plugin-react` and `@tailwindcss/vite`; CSS starts with `@import "tailwindcss";` (no PostCSS/autoprefixer/tailwind.config required) (`.gsd/DECISIONS.md:536,540`; `.gsd/RESEARCH.md:398-399`).
- Visual direction: professional logistics SaaS, deep navy navigation, emerald/teal accents, light high-contrast surfaces, accessible typography, minimal animation (`.gsd/SPEC.md:353-356`; `.gsd/DECISIONS.md:540`).
- Content: honest Phase 1 status ("foundation deployed / customer chat and operations console planned for later phases"), planned capabilities summary, no fabricated metrics, no fake receipts/completed functionality, no dead `/chat` or `/ops` links/buttons. Links/buttons for future features should be absent or clearly disabled/non-interactive labels (`.gsd/DECISIONS.md:540`; `.gsd/SPEC.md:43-54`).
- No frontend env/secrets; no API calls required for the landing shell in Phase 1; build must succeed offline (after install) and work under Helmet CSP in deployed smoke (`.gsd/RESEARCH.md:385`).

#### 2.8 Synthetic fixture conventions and foundation tests
- Fixtures live under `backend/test/fixtures/` (outside production code), use obviously synthetic values (e.g., names `"Synthetic Customer"`, IDs prefixed `SYNTH-`, zero/placeholder phone/PIN/AWB values), never copy raw `pilot-data/` or sandbox payloads, and include a `fixtures/README.md` documenting the rules (`.gsd/DECISIONS.md:531,541`; `.gsd/RESEARCH.md:179,683`; `.gitignore:67-75,97-98`).
- Define Zod schemas (e.g., `fixture-schemas.js`) for small Phase 1 fixtures used by tests (health/ready/error response examples or minimal synthetic event shell); validate every fixture against its schema and include a negative test asserting an invalid sample is rejected (`.gsd/ROADMAP.md:78`; `.gsd/REQUIREMENTS.md:191`).
- Test suites (Vitest 5 + Supertest 7): config tests (defaults, overrides, missing `MONGODB_URI`, malformed URI/number/PORT, empty numeric strings, no secret values in error output); health/ready tests with injected DB states incl. timeout/error; 404/error-envelope and logger redaction tests; fixture schema tests; static-serving smoke; test-runner smoke. All run offline, never read `pilot-data/`, no real network/Atlas credentials (`.gsd/DECISIONS.md:541`; `.gsd/REQUIREMENTS.md:191`).
- Keep test assertions specific and behavior-driven; avoid mock-only/tautological tests (`.agent/workflows/plan.md:343-355`; `AGENTS.md:94-95`).

#### 2.9 Discovery documentation and AI usage log
- `docs/discovery.md` (≤2 pages) must cover people, workflow, metrics, scope, exclusions, risks and assumptions, using sanitized aggregates only and professional roles (no named personas/raw PII) (`.gsd/DECISIONS.md:530`; `.gsd/SPEC.md:145,167`; `.gsd/REQUIREMENTS.md:56`).
- Content sources (aggregates only): business context and roles in `.gsd/SPEC.md:242-247`; sanitized aggregate pilot figures in `.gsd/SPEC.md:249-269` (2,000 NDR events; 300 sample conversations; reason/language/action breakdowns; COD/reach/RTO cost context; 30-minute observable chat-initiation SLA definition); metrics definitions and proxy labels in `.gsd/SPEC.md:371-381`; business 4-week targets always labelled goals, never measured results (`.gsd/SPEC.md:96-97,414`; `.gsd/REQUIREMENTS.md:57`). Do not read/copy raw `pilot-data/` (`.gsd/RESEARCH.md:30,643,683`; `.gitignore:97-98`).
- `docs/tms-contract-notes.md` (recommended separate tracked file): fixed host `https://d2fx6o52qv8n2b.cloudfront.net/`, verified endpoint/error/idempotency/read-back summary and sanitized placeholder shapes from `.gsd/RESEARCH.md:78-186,189-243`; state research date 2026-12-24; explicitly label unverified items (429 not triggered, full 40-page traversal Phase 2, evaluator semantics unproven, no new tenants, no live calls in Phase 1) (`.gsd/DECISIONS.md:530`; `.gsd/ROADMAP.md:70`; `.gsd/RESEARCH.md:32,598-627`). No keys, tenant IDs, raw AWBs, addresses, customer fields, timeline detail or payment links (`.gsd/RESEARCH.md:681-683`).
- Update `docs/AI_USAGE_LOG.md` by appending real Phase 1 entries using the documented future format (`docs/AI_USAGE_LOG.md:71-96`), recording actual commands/evidence and limitations only; no secrets/raw prompts/PII (`docs/AI_USAGE_LOG.md:7,91-96`). Existing README already links the log (`README.md:119`).
- Update `README.md` from "pre-implementation" status (`README.md:5,59-77`) to honest Phase 1 status with setup/build/test/dev/start commands, `.env.example` setup, deployment/Render manual fallback instructions, docs links and remaining limitations (`.gsd/ROADMAP.md:67`; `.gsd/DECISIONS.md:542`).

**Sources:** `.gsd/DECISIONS.md:530-542`, `.gsd/ROADMAP.md:58-88`, `.gsd/SPEC.md:175-211,235,242-269,353-356,371-386,392-421,446-449`, `.gsd/RESEARCH.md:78-186,301-419,633-683`, `.gsd/REQUIREMENTS.md:56-57,179,191,204-207`, `docs/AI_USAGE_LOG.md:7,71-96`, `README.md:119`, `.gitignore:4-24,67-75,97-98`, `AGENTS.md:85-99`, local Node command checks (v22.23.1/npm 10.9.8; `process.loadEnvFile`; `--env-file-if-exists`).

---

### 3. Dependency compatibility pitfalls and runnable verification commands (Question 3)

#### 3.1 Dependency matrix (metadata-verified in RESEARCH; not installed yet)
| Package | Version | Placement | Key requirement / pitfall |
|---|---|---|---|
| `express` | 5.3.0 | backend | Node >=18; async errors forward automatically; use `/{*splat}` or `app.use` fallback, never `app.get('*')` (`.gsd/RESEARCH.md:379`; `.gsd/DECISIONS.md:536`) |
| `mongoose` | 9.13.6 | backend | Node >=20.19.0; supports MongoDB 8.x; single shared client; tune pool/timeouts (`.gsd/RESEARCH.md:380`; `.gsd/DECISIONS.md:537`) |
| `zod` | 4.6.7 | backend | Zod 4 differs from v3 (`error` vs `message`, `z.strictObject`/`z.looseObject`, `z.email()`/`z.uuid()`) (`.gsd/RESEARCH.md:384`) |
| `helmet` | 9.0.0 | backend | Node >=22.0.0; verify CSP with built Vite assets in deployed smoke (`.gsd/RESEARCH.md:385`) |
| `react`, `react-dom` | 19.3.1 | frontend | Ensure no React 18 assumptions (`.gsd/RESEARCH.md:395`) |
| `vite` | 8.4.5 | frontend | Node `^20.19 || >=22.12`; Node 22.23.1 ok; Render must not use default Node 26 (`.gsd/RESEARCH.md:314,396`) |
| `@vitejs/plugin-react` | 6.4.0 | frontend | Peer `vite ^8` (`.gsd/RESEARCH.md:397`) |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | frontend | Tailwind 4 via Vite plugin; `@import "tailwindcss";`; no PostCSS/autoprefixer (`.gsd/RESEARCH.md:398-399`) |
| `vitest` | 5.1.2 | testing/tooling | Node `^22.12 || ^24 || >=26`; peer `vite ^6.4–^8` — verify workspace peer resolution (`.gsd/RESEARCH.md:410`) |
| `supertest` | 7.3.2 | testing/tooling | Works with Express app (`.gsd/RESEARCH.md:411`) |
| `concurrently` | exact pin TBD at install (dev-only) | root dev | Runs backend/frontend dev servers; lock exact resolved version (`.gsd/DECISIONS.md:534,536`) |

#### 3.2 Compatibility pitfalls for plan actions and verification
- **Node 22 pinning on Render:** services created on/after 2026-12-21 default to Node 26.15.1; pin Node 22 via `engines` plus `.node-version`/`.nvmrc`/`NODE_VERSION` and confirm the Render build log shows Node 22.x (>=22.12), not 26 (`.gsd/RESEARCH.md:314,324,373`; `.gsd/DECISIONS.md:534`). Exact Render availability of `22.23.1` is unverified until deploy.
- **Never install/run `dotenv`:** use Node's built-in env loading. `--env-file` fails if the file is missing; prefer `--env-file-if-exists` (local Node 22.23.1 supports it — verified) so Render's injected-env/no-file environment works without errors (`.gsd/DECISIONS.md:537`; `.gsd/RESEARCH.md:388`).
- **ESM everywhere:** set `"type": "module"` in backend/frontend packages; use `import`, `import.meta.dirname`/`fileURLToPath` instead of `__dirname`/`require`; Vitest config ESM; import CJS deps (`express`, `mongoose`, `supertest` default) using standard ESM default imports.
- **Windows/PowerShell 5.1 shell discipline:** one command per shell call, never `&&`/`||`; list commands separately in plan `<verify>` blocks or use a single npm script (e.g., root `pretest` runs build internally) (`.gsd/DECISIONS.md:549`; `AGENTS.md:85-86`; `PROJECT_RULES.md:191-206`).
- **Vite/Tailwind placement:** use `@tailwindcss/vite` in `vite.config.js`; no Tailwind v3 `tailwind.config.js`/PostCSS setup required; frontend `index.html` at `frontend/index.html` with module script `/src/main.jsx` (`.gsd/RESEARCH.md:398-399`).
- **Vitest/Vite peer:** Vitest 5 expects `vite ^6.4–^8`; because `vite` lives in the frontend workspace, check `npm ls vite vitest` after install for a single compatible tree; if npm warns/installs a second Vite copy, resolve by pinning the shared `vite` as a root dev dependency rather than adding another version (`.gsd/RESEARCH.md:410,415`).
- **Mongoose `connect-mongo` peer not in Phase 1:** `connect-mongo`/`mongodb` peer resolution is a Phase 4/earlier-install check, not Phase 1; do not add `connect-mongo` now (`.gsd/DECISIONS.md:536`; `.gsd/RESEARCH.md:382,415-416`).
- **Express 5 fallback:** `app.get('*')` is invalid/deprecated in Express 5; use `/{*splat}` or guarded middleware; register `/health`/`/ready` and `/api` handling before static fallback (`.gsd/RESEARCH.md:325,379`).
- **IPv4 loopback on Windows:** Vite proxy and local smoke should target `http://127.0.0.1:5000` since server binds `0.0.0.0`; avoids `localhost` resolving to IPv6 first.
- **Config coercion:** empty string + `z.coerce.number()` silently yields `0`; validate non-empty numeric strings before coercion (Section 2.2).
- **Helmet CSP:** verify built landing loads and assets load on the deployed URL; adjust CSP only with a documented rationale (`.gsd/RESEARCH.md:385`).
- **Lockfile/`npm ci`:** commit root `package-lock.json`; Ensure `npm ci` succeeds from a clean checkout (Render build) (`.gsd/RESEARCH.md:373,419`; `.gsd/DECISIONS.md:542`). `dist/` stays ignored and built on Render (`.gitignore:10-15`).

#### 3.3 Runnable verification commands (for plan `<verify>` blocks; not yet executed by researcher)
Each line is a separate command; run from repo root in PowerShell 5.1. No command was run against application code because none exists yet.

- Toolchain precheck (verified locally as of research): `node --version` → `v22.23.1`; `npm --version` → `10.9.8`.
- Install/lockfile: `npm install` (creates `package-lock.json`; execution only, not planning).
- Dependency tree: `npm ls express mongoose zod helmet react react-dom vite @vitejs/plugin-react tailwindcss @tailwindcss/vite vitest supertest concurrently` and `npm ls vite vitest` (check single compatible Vite).
- Full foundation tests (builds frontend via `pretest`, then Vitest/Supertest): `npm test`.
- Frontend production build alone: `npm run build` (expects `frontend/dist/index.html`; check exit code/output).
- Targeted backend tests (after install/build): `npm test --workspace backend` (runs `vitest run`) or `npm test --workspace backend -- test/config.test.js` if planner adds script args; verify actual syntax during execution.
- Local dev servers: `npm run dev` (long-running; run separately/background, then in another call query `Invoke-RestMethod http://127.0.0.1:5000/health` and `Invoke-RestMethod http://127.0.0.1:5000/ready`).
- Local production smoke: `npm run build` then `npm start` in a separate terminal, then `Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5000/health` (expect HTTP 200 JSON) and `Invoke-WebRequest -UseBasicParsing http://127.0.0.1:5000/ready` (expect 200 when Atlas connected or 503 sanitized JSON when not; document which was observed).
- Config fail-fast check (no `.env` or with invalid value): `node backend/src/server.js` with missing `MONGODB_URI` should exit non-zero with a sanitized variable-level error and no secret value; do not print `.env`.
- Git ignore audit (verified patterns exist; re-run as evidence): `git check-ignore -v .env`; `git check-ignore -v pilot-data/`; `git check-ignore -v .env.example` (expect negation pattern line 7); `git ls-files | Select-String -Pattern '(^|/)\.env'` (expect only `.env.example` if present).
- Tracked secret/PII scan (run as plan/verification evidence; no new dependency): `git grep -n -I -E "(MONGODB_URI=.+mongodb|api[_-]?key|secret|password|BEGIN (RSA|OPENSSH|EC) PRIVATE KEY)" -- . ":(exclude)docs/AI_USAGE_LOG.md"` — treat matches manually; avoid false positives (`AI_USAGE_LOG`/docs mention words like secrets/keys without values). Also `git status --short` and `git ls-files` review.
- Docs evidence: `(Get-Content docs/discovery.md -Raw).Split([char[]]" `t`r`n",[System.StringSplitOptions]::RemoveEmptyEntries).Count` for word count (record manually with rendered page count); check required section headings with `Select-String`.
- Live Render smoke (manual checkpoint, after user provisioning): `Invoke-WebRequest -UseBasicParsing https://<render-service-url>/health` (expect 200; record status/body); same for `/ready` and `/`; incognito browser screenshot and Render dashboard/log inspection (manual).
- Cold-start measurement (manual checkpoint): after a real >15-minute no-traffic window, time a request to `/health` and `/` (record UTC/IST start/end, duration, HTTP result, Render log evidence); no keep-alive pings beforehand; if not measurable before phase close, record the exact gap instead of a number.

**Sources:** `.gsd/RESEARCH.md:371-419,410,415,598-623`, `.gsd/DECISIONS.md:534-542,549`, `AGENTS.md:83-99`, `.gsd/ROADMAP.md:66-88`, `.gsd/REQUIREMENTS.md:191,204-207`, `.gsd/SPEC.md:425-432`, verified local shell outputs (`node --version`, `npm --version`, `node --help`, `git check-ignore`).

---

### 4. Deployment prerequisites, checkpoints, evidence and no-fabrication rules (Question 4)

#### 4.1 Manual prerequisites (user-only; never handled by agent or committed)
- **MongoDB Atlas M0:** user creates free cluster, dedicated least-privilege application database user with strong unique password, TLS/`mongodb+srv` URI, network access entry as required (free Render has no stable outbound IP, so `0.0.0.0/0` may be necessary; document residual risk). Store `MONGODB_URI` only in local root `.env` and Render environment. Do not add paid dedicated IPs (`.gsd/DECISIONS.md:546`; `.gsd/RESEARCH.md:336-346,587`).
- **Render:** user creates/connects the route service via Blueprint or manual dashboard, sets `MONGODB_URI` as a secret env var, confirms Node 22 (not default Node 26 for new services), free instance type, build/start commands, health check path `/health`, and single service only (`.gsd/DECISIONS.md:542,546`; `.gsd/RESEARCH.md:311-330`).
- **No TMS/Gemini/provider credentials or calls in Phase 1:** no tenant creation, no reuse of unapproved research credentials, no raw pilot data, no live TMS/Gemini/Atlas/Render calls during planning (`.gsd/DECISIONS.md:531,547`; `.gsd/REQUIREMENTS.md:297`).
- **Never paste credentials** into chat, project files, docs, plans, logs, fixtures or Git; never read/print `.env`; `.env.example` is the only shareable env artifact (`.gsd/DECISIONS.md:546`; `AGENTS.md:26,87`; `.gsd/STATE.md:80`).

#### 4.2 `render.yaml` and README deployment contract
- Include `render.yaml` for one Render free Web Service: Node runtime, Node 22 selection (e.g., `NODE_VERSION`/`.node-version`/`engines` — exact mechanism validate during execution), root `npm ci` + root build, production start (`npm start`), `healthCheckPath: /health`, `NODE_ENV=production`, `HOST=0.0.0.0`/`PORT` from Render, `TRUST_PROXY_HOPS=1`, and secret env marker for `MONGODB_URI` (e.g., `sync: false`) — no real secret value (`.gsd/DECISIONS.md:542`; `.gsd/RESEARCH.md:314-316`). Blueprint YAML schema/field names are not verified in RESEARCH; validate against Render docs/Blueprint UI or fall back to documented manual dashboard setup.
- README must include manual dashboard fallback instructions (repo connect, build `npm ci` then `npm run build`, start `npm start`, health path `/health`, env vars, Node version), plus local setup (copy `.env.example` to `.env`, fill `MONGODB_URI`), test/build/dev/start commands, landing/API same-origin behavior, docs links, and honest status/limitations (`.gsd/DECISIONS.md:542`; `.gsd/ROADMAP.md:67`; `.gsd/REQUIREMENTS.md:207`).
- Start command must bind `0.0.0.0` and `process.env.PORT`; server sets `trust proxy` 1 (no cookie/session claims yet) (`.gsd/DECISIONS.md:538`; `.gsd/RESEARCH.md:315,317`; `.gsd/ROADMAP.md:69`).

#### 4.3 Required checkpoints (must stop; never auto-advance)
1. **`checkpoint:human-verify` — provisioning prerequisite:** after config/Render config/README are written, user provisions Atlas/Render and sets env vars; if Atlas/Render are unavailable, stop and return checkpoint/blocked—do not fabricate deployment (`.gsd/DECISIONS.md:542,546-547`; `.gsd/ROADMAP.md:90-101`).
2. **`checkpoint:human-verify` — live deployment smoke:** deploy, then verify build/start logs (sanitized), free instance type, Node 22 line in build log, live `https://<url>/health` HTTPS 200, `/ready` 200 (Atlas connected), `/` loads incognito with landing shell, unknown `/api` returns JSON 404, security headers present, no sensitive data in logs; capture incognito screenshot and HTTP/status evidence (`.gsd/ROADMAP.md:81-88`; `.gsd/DECISIONS.md:548`; `.gsd/REQUIREMENTS.md:206`).
3. **`checkpoint:human-verify` — cold-start measurement:** after a real >15-minute idle window with no traffic (no keep-alive probes), time first request(s) to `/health` and `/` and record timestamp, duration, HTTP behavior, Render log evidence; if the idle window cannot be observed before phase close, record observed wake behavior and exact measurement gap honestly—never claim a cold-start number without measurement (`.gsd/ROADMAP.md:73,84`; `.gsd/DECISIONS.md:542,547`; `.gsd/REQUIREMENTS.md:206`; `.gsd/RESEARCH.md:312,329`).
- Plans containing checkpoints must mark `autonomous: false` and list manual items in `user_setup` (planner skill structure, `.agents/skills/planner/SKILL.md:269-295`). Executors are leaf agents and must return checkpoint status without asking the user directly or bypassing the gate (`AGENTS.md:77,42`).

#### 4.4 Required evidence and no-fabrication rules
- Automated evidence: real `npm test` runner output (config validation, health/readiness, error/log sanitization, fixture schema, static-serving smoke, test-runner smoke) and real `npm run build` output (`.gsd/ROADMAP.md:76-79,88`; `.gsd/REQUIREMENTS.md:191`).
- Manual/deployed evidence: live URL and `/health` HTTP capture; `/ready` behavior; incognito landing screenshot; Render settings/build/start logs (sanitized) and free-tier instance type; cold-start timing log or explicit gap; docs page-count/section checklist; repository ignore/secret/PII scan output (`.gsd/ROADMAP.md:81-88`; `.gsd/DECISIONS.md:548`; `.gsd/REQUIREMENTS.md:205-207`).
- No-fabrication rules: do not claim dependency compatibility, Atlas/Render connectivity, cold-start latency, screenshots, health responses, test results, deployment URL or docs page counts before real evidence exists; report `blocked`/`partial`/`checkpoint` honestly when checks cannot run. Keep deployment URL/measurements labelled with observation date/time (`.gsd/DECISIONS.md:547-548`; `AGENTS.md:24-25`; `.gsd/STATE.md:69-70`; `.gsd/RESEARCH.md:598-627`).
- Evidence artifacts: executor SUMMARY per plan (`.gsd/phases/1/{n}-SUMMARY.md`), verifier `VERIFICATION.md` (`.gsd/ROADMAP.md:428`; `.gsd/REQUIREMENTS.md:301-303`); plans should not pre-create verification verdicts. Do not edit SPEC/ROADMAP/REQUIREMENTS/DECISIONS in plans (`.gsd/DECISIONS.md:549`; `AGENTS.md:17`).
- Privacy/no-PII: all docs, fixtures, logs, screenshots and evidence must be sanitized; no raw `pilot-data/` records, customer PII, API keys, tenant IDs, raw AWBs or raw TMS payloads; README/docs links must not expose ignored local files as public links (`.gsd/SPEC.md:86-92`; `.gsd/REQUIREMENTS.md:179`; `.gitignore:97-118`).

**Sources:** `.gsd/DECISIONS.md:542,545-549`, `.gsd/ROADMAP.md:66-101`, `.gsd/REQUIREMENTS.md:179,191,204-207,289-297`, `.gsd/RESEARCH.md:301-351,598-627,633-683`, `.gsd/STATE.md:50-72`, `AGENTS.md:24-26,41-44,77-99`, `.agents/skills/planner/SKILL.md:280-295`.

## Patterns to Follow

- **Pure dependency injection:** config loader accepts an env object; app factory accepts `config/db/logger/staticDir`; server owns real env/Atlas/listen/shutdown (`.gsd/DECISIONS.md:537-538,541`).
- **Single error envelope everywhere:** `{ "error": { "code": "...", "message": "..." } }` for 404/500/503; no stack/secret/DB detail; consistent with evaluator sanitized error shape (`.gsd/DECISIONS.md:538`; `.gsd/SPEC.md:209`; `.gsd/RESEARCH.md:162`).
- **Allowlist logging only:** safe metadata keys; drop unknown keys; never log bodies/headers/query/secrets/customer fields/raw errors (`.gsd/DECISIONS.md:539`; `.gsd/SPEC.md:386`).
- **Fast liveness / truthful readiness:** `/health` never waits/uses Atlas; `/ready` checks injected DB readiness with bounded timeout and returns 200/503 truthfully (`.gsd/DECISIONS.md:538`; `.gsd/RESEARCH.md:326`).
- **Route order before static:** health/ready/API routes first; Express 5 static + guarded HTML fallback; unknown `/api` stays JSON 404 (`.gsd/DECISIONS.md:540`; `.gsd/RESEARCH.md:325,379`).
- **Honest UI copy:** landing states Phase 1 status and planned capabilities; no dead Chat/Console links, no fabricated metrics (`.gsd/DECISIONS.md:540`).
- **Synthetic-only fixtures:** obvious placeholders, schema-validated, under `backend/test/fixtures/`, never sourced from `pilot-data/` or live sandbox payloads (`.gsd/DECISIONS.md:531,541`; `.gsd/RESEARCH.md:179,683`).
- **Stop at checkpoints and cite real evidence:** provisioning, live smoke, cold-start; record gaps honestly (`.gsd/ROADMAP.md:81-88`; `.gsd/DECISIONS.md:547-548`).
- **One command per shell call / PowerShell-safe verification:** plan `<verify>` blocks use single commands; avoid `&&`/`||` (`.gsd/DECISIONS.md:549`; `AGENTS.md:85-86`).

## Anti-Patterns to Avoid

- Importing config/env at module load or starting a real Atlas connection in unit tests (makes offline tests impossible) (`.gsd/DECISIONS.md:541`).
- Adding `dotenv`, pino, TypeScript, React Router/state libraries, session/auth/CSRF deps, Gemini SDK or alternative DBs in Phase 1 (`.gsd/DECISIONS.md:536`).
- Logging request bodies/headers/query strings or raw `err.message`/stack traces, or returning stack/DB details in error responses (`.gsd/SPEC.md:209,386`; `.gsd/RESEARCH.md:158`).
- Using `app.get('*')` or registering SPA fallback before routes so `/api`, `/health` or `/ready` get swallowed (`.gsd/RESEARCH.md:325,379`).
- Creating empty `controllers/services/repositories/integrations/policies` directories or `.gitkeep` placeholders (`.gsd/DECISIONS.md:535`).
- Committing `.env`, `MONGODB_URI`, `frontend/dist`, `pilot-data/`, raw sandbox payloads, or copying raw pilot aggregates beyond the sanitized fields already in SPEC/RESEARCH (`.gitignore:4-24,67-75,97-98`; `.gsd/RESEARCH.md:681-683`).
- Fabricating live health, screenshots, cold-start duration, deployment URL, test output or dependency compatibility; or claiming `REQ-ENG-06` complete or secure cookies verified in Phase 1 (`.gsd/DECISIONS.md:547`; `AGENTS.md:24-25`; `.gsd/REQUIREMENTS.md:209,270`).
- Chaining shell commands with `&&`/`||` in plans or invoking bash-only examples on Windows PowerShell 5.1 (`.gsd/DECISIONS.md:549`; `AGENTS.md:85-86`).
- Treating "setup scripts" as a reason to add unrequested tooling/directories (`.gsd/DECISIONS.md:534-535`; `.gsd/ROADMAP.md:60`).
- Relying on Render's default Node version (26.15.1 for new services) or leaving `render.yaml` Blueprint syntax unvalidated while claiming deployment success (`.gsd/RESEARCH.md:314`; `.gsd/DECISIONS.md:542,547`).

## Dependencies Identified

| Package | Version | Purpose |
|---|---|---|
| `express` | 5.3.0 | Backend HTTP/API/static server (`.gsd/DECISIONS.md:536`; `.gsd/RESEARCH.md:379`) |
| `mongoose` | 9.13.6 | MongoDB Atlas connection/lifecycle (`.gsd/RESEARCH.md:380`) |
| `zod` | 4.6.7 | Centralized env config validation and fixture schemas (`.gsd/RESEARCH.md:384`) |
| `helmet` | 9.0.0 | Security headers; verify CSP with built assets (`.gsd/RESEARCH.md:385`) |
| `react`, `react-dom` | 19.3.1 | Landing shell UI (`.gsd/RESEARCH.md:395`) |
| `vite` | 8.4.5 | Frontend dev/build; Node >=22.12 (`.gsd/RESEARCH.md:396`) |
| `@vitejs/plugin-react` | 6.4.0 | React Vite plugin matching Vite 8 (`.gsd/RESEARCH.md:397`) |
| `tailwindcss` | 4.3.5 | Styling (`.gsd/RESEARCH.md:398`) |
| `@tailwindcss/vite` | 4.3.5 | Tailwind v4 Vite integration (`.gsd/RESEARCH.md:399`) |
| `vitest` | 5.1.2 | Backend test runner (`.gsd/RESEARCH.md:410`) |
| `supertest` | 7.3.2 | HTTP app tests (`.gsd/RESEARCH.md:411`) |
| `concurrently` | dev-only, exact version locked at install | Runs backend + frontend dev servers (`.gsd/DECISIONS.md:534,536`) |

No `dotenv`, logger framework, router/state library, session/CSRF/auth deps, Gemini SDK, `@google/generative-ai`, `csurf`, Redis/BullMQ or alternate DB in Phase 1 (`.gsd/DECISIONS.md:536`; `.gsd/RESEARCH.md:382-388,415-419`).

## Risks

- **Dependency install/lockfile resolution is unverified:** registry metadata only; Vitest 5/Vite 8 peer resolution, Tailwind 4 build, React 19 build and Express 5 behavior may surface issues. Mitigation: exact pins, single lockfile, early `npm install`/`npm test`/`npm run build` evidence, `npm ls vite vitest` check, no silent version substitutions (`.gsd/RESEARCH.md:371-373,415-419`; `.gsd/DECISIONS.md:536`).
- **Render Node pin / Blueprint mismatch:** new services default Node 26.15.1; Blueprint schema and exact Node patch availability unverified. Mitigation: pin Node 22 through engines + Render config, inspect build log, keep manual dashboard fallback in README (`.gsd/RESEARCH.md:314,324`; `.gsd/DECISIONS.md:542`).
- **Cold start and free-tier sleep:** Render spins down after 15 min idle (~1 min cold start per docs, exact latency unmeasured); cold start can exceed a 25s evaluator budget later. Mitigation: fast `/health`, listen without waiting on Atlas, measure after real idle window, record gap honestly; Phase 2 durable jobs (`.gsd/RESEARCH.md:312,321,326,329,585`; `.gsd/SPEC.md:503`).
- **Atlas/Render connectivity and network posture:** Render→Atlas connectivity unmeasured; M0 requires `0.0.0.0/0` allowlist because free Render has no static outbound IP; residual security risk. Mitigation: least-privilege app user, strong password, TLS, env-only secrets, small pool/timeouts, document residual risk; verify `/ready` on deployment (`.gsd/RESEARCH.md:336-351,587`; `.gsd/DECISIONS.md:546`).
- **Deployment checkpoint delay/time pressure:** Phase 1 target is before Friday 25 Dec demo checkpoint and hard deadline is 27 Dec (`.gsd/ROADMAP.md:379,402`; `.gsd/SPEC.md:70-74`). Mitigation: deliver code/tests/docs/Render config first; checkpoint only when user provisioning is ready; if unavailable, stop honestly rather than fabricate or block all automated work.
- **Helmet CSP vs Vite assets:** default CSP might block some built asset behavior; only discoverable in browser/deployed smoke. Mitigation: test headers and landing render locally with production build and incognito deployed; adjust CSP minimally if needed and document (`.gsd/RESEARCH.md:385`; `.gsd/DECISIONS.md:540`).
- **Secret/PII leakage in early setup/docs/logs:** new logger, `.env.example`, fixtures and discovery docs are leak surfaces. Mitigation: allowlist logger, placeholder-only env example, synthetic fixtures, secret/ignore scans, manual doc review (`.gsd/DECISIONS.md:548`; `.gsd/REQUIREMENTS.md:179`).
- **Scope creep in foundation:** ready/logging/config work can expand into later-phase features. Mitigation: enforce Phase 1 scope list, no later-phase routes/libs/collections, plan-checker and verifier gates (`.gsd/DECISIONS.md:531`; `.gsd/ROADMAP.md:93,96-101`).

## Unknowns and Pending Verification

All are explicitly **unverified**; plans must schedule honest checks or record gaps, never claim them validated:

1. **Install/build/runtime compatibility and lockfile resolution** — no `npm install`, build or tests have been run; Vitest/Vite peer tree, Tailwind 4, React 19, Express 5, Helmet CSP and Node env flag behavior on Render remain to be observed (`.gsd/RESEARCH.md:415-416,620`; `U-17`).
2. **Render Blueprint `render.yaml` schema and exact Node 22 patch availability** — not researched/validated; validate against Render docs/UI during execution or use README manual dashboard fallback (`.gsd/DECISIONS.md:542`; no `render.yaml` exists yet).
3. **Render region** — not chosen in SPEC/DECISIONS; needs a documented default or checkpoint decision (no source decision found; `.gsd/SPEC.md:275-280`; `.gsd/DECISIONS.md:524-549`).
4. **Atlas connectivity from Render, M0 latency/ops behavior, auto-pause wake and allowlist setup** — docs only; requires Phase 1 deployment smoke (`.gsd/RESEARCH.md:342,617`; `U-14`).
5. **Render cold-start actual latency, request timeout, memory/CPU under this workload, static SPA serving and health-check behavior** — docs only; requires deployment smoke and real >15-minute idle measurement or honest gap (`.gsd/RESEARCH.md:312,319-321,616`; `U-13`; `.gsd/ROADMAP.md:73`).
6. **Secure cookies/session/CSRF behind Render proxy** — not verifiable in Phase 1 because session dependencies/features are deferred; only `trust proxy` is configured/tested now; full check belongs to Phase 4 (`.gsd/DECISIONS.md:536`; `.gsd/RESEARCH.md:588,618`; `U-15`).
7. **TMS contract notes file naming and any further sanitized detail** — RESEARCH §2 is the only verified source; 429 behavior, full 40-page traversal, evaluator semantics, Gemini availability and Cloudflare cron remain pending later phases; no live TMS/Gemini calls are allowed in Phase 1 (`.gsd/RESEARCH.md:32,598-627`; `.gsd/ROADMAP.md:70`).
8. **`/ready` timeout value/config name and exact 503 body** — not fixed in DECISIONS; planner must define one centralized choice and document/test it (`.gsd/DECISIONS.md:538`; `.gsd/SPEC.md:392-407`).
9. **`docs/discovery.md` rendered page-count method** — no renderer/word limit defined; manual rendered page count + recorded method/word count needed (`.gsd/ROADMAP.md:70,85`; `.gsd/REQUIREMENTS.md:56`).
10. **`concurrently` exact version and workspace placement of `vitest`/`supertest`** — decisions omit exact `concurrently` version and hoisting layout; resolve during install and record in lockfile/plan evidence (`.gsd/DECISIONS.md:536`; `.gsd/RESEARCH.md:410-419`).
11. **Deployment URL, live health/ready results, incognito screenshot and Render settings/logs** — depend on user provisioning; unavailable until checkpoint; must not be invented (`.gsd/DECISIONS.md:546-548`; `.gsd/STATE.md:69-70`).
12. **`git status` note:** `.gsd/DECISIONS.md` is modified with the approved Phase 1 Decisions and uncommitted (verified via `git status --short --branch`; `.gsd/STATE.md:22`). Planning must not commit or push; execution commits follow GSD per-task convention later (`.gsd/DECISIONS.md:549`; `AGENTS.md:42,90`).

## Recommendations for Planning

1. **Fix plan frontmatter and naming before anything else:** use `phase`, `plan`, `wave`, `depends_on`, `gap_closure: false`, `files_modified`, `autonomous` (false when any checkpoint), `user_setup` (Atlas/Render manual prerequisites) and `must_haves` (`.agents/skills/planner/SKILL.md:207-295`; `.opencode/agents/gsd-planner.md:62`; plan-checker constraints `.agents/skills/plan-checker/SKILL.md:75-93,138-166,186-202`). Use one consistent `{n}-PLAN.md` filename matching the `plan` field and ids in `depends_on` (`.agent/workflows/execute.md:105-110,188`).
2. **Keep plans atomically scoped (2–3 tasks, ~5–8 files target, split if >10 warnings):** suggested non-binding decomposition in wave order (all sequential in OpenCode — `AGENTS.md:78`):
   - **Wave 1 — Plan 1.1: Workspace + validated config + `.env.example`.** Root/frontend/backend manifests, exact deps, single lockfile install, `.env.example`, `config/index.js` + config tests. Verify `npm install`, `npm test` (config), `npm ls` before committing.
   - **Wave 1 — Plan 1.2: Runtime foundation.** Logger, error/notFound middleware, DB lifecycle factory, app factory with injected deps, server lifecycle, `/health` + `/ready`, focused tests. Verify `npm test` (health/ready/error/logger).
   - **Wave 1 — Plan 1.3: Discovery evidence & TMS notes (docs).** `docs/discovery.md` (≤2 pages, required sections, sanitized aggregates), `docs/tms-contract-notes.md`, `docs/AI_USAGE_LOG.md` appended entry, manual page/section review checkpoint; no source changes, no live calls.
   - **Wave 2 — Plan 1.4: Landing shell + production static serving.** React/Vite/Tailwind landing, Vite proxy `127.0.0.1:5000`, Express 5 static/guarded fallback, static-serving smoke, fixture conventions/schema tests (or fixture task can sit in 1.1/1.2). Depends on 1.1/1.2. Verify `npm run build` and `npm test`.
   - **Wave 3 — Plan 1.5: Render config + deployment checkpoints + README status.** `render.yaml`, README setup/manual dashboard fallback/status, final README/docs log entry, then `checkpoint:human-verify` tasks for provisioning→live smoke→cold-start measurement/gap; `autonomous: false`, `user_setup`. Depends on 1.2/1.3/1.4.
   - Keep plans within 2–3 tasks; split docs/deployment checkpoints into separate plans if any plan exceeds task/file thresholds (`.agents/skills/plan-checker/SKILL.md:138-166`).
3. **Make every `<verify>` a single runnable command with real behavioral assertions:** use `npm test` (root `pretest` builds frontend), `npm run build`, targeted `npm test --workspace backend` commands, and manual checkpoint commands; include negative/edge tests (missing/invalid config, `/ready` false/throw/timeout, 404/error envelope, logger redaction, static fallback not swallowing API) (`.agent/workflows/plan.md:331-355`; `AGENTS.md:94-95`).
4. **Plan for offline tests by construction:** no `.env` reads, no Atlas/network, no `pilot-data/`; injected fakes for DB/config/logger; static smoke uses built frontend via root `pretest` (`.gsd/DECISIONS.md:541`; `.gsd/REQUIREMENTS.md:191`).
5. **Preserve all deployment guardrails in plan actions and checkpoints:** no secrets in chat/files/Git; no `MONGODB_URI` value in `render.yaml`; no live TMS/Gemini calls; no new tenants; no edits to `.env`/`.env.*` except `.env.example`; no edits to SPEC/DECISIONS/REQUIREMENTS/ROADMAP; stop at checkpoints and record gaps honestly (`.gsd/DECISIONS.md:531,542,545-549`; `AGENTS.md:68,77,87`).
6. **Record requirement IDs and must-haves in each plan:** map to the 8 Phase 1 requirements and ROADMAP acceptance/tests/evidence so `/verify 1` can check them directly; do not mark `REQ-ENG-06` complete or claim secure cookies in Phase 1 (`.gsd/ROADMAP.md:56,66-88`; `.gsd/REQUIREMENTS.md:209,268-270`).
7. **Update docs honestly as part of the work:** README must move from "pre-implementation" to actual Phase 1 state with setup/deploy/limitations; AI usage log entries must reflect actual commands/evidence and no sensitive content; discovery/TMS notes must label unverified items (`README.md:5,59-77`; `docs/AI_USAGE_LOG.md:71-96`; `.gsd/RESEARCH.md:598-627`).

**Sources:** `.gsd/DECISIONS.md:524-549`, `.gsd/ROADMAP.md:39-44,50-101`, `.gsd/REQUIREMENTS.md:56-57,179,191,204-207,262-303`, `.gsd/SPEC.md:442-449`, `.gsd/RESEARCH.md:301-419,598-627`, `.agents/skills/planner/SKILL.md:207-295`, `.agents/skills/plan-checker/SKILL.md:75-93,138-166,186-202`, `.agent/workflows/plan.md:331-355`, `.agent/workflows/execute.md:101-143,188`, `AGENTS.md:41-44,72-99`.

---

*Research artifact only — no application code, tests, configs, dependencies, plans, provisioning, commits or pushes occurred. All runtime/deployment claims remain pending real execution evidence.*
