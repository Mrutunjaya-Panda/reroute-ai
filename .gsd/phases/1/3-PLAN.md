---
phase: 1
plan: 3
wave: 3
depends_on:
  - "1"
  - "2"
gap_closure: false
files_modified:
  - backend/src/routes/health.js
  - backend/src/app.js
  - backend/src/server.js
  - backend/test/health-ready.test.js
  - backend/test/server-lifecycle.test.js
autonomous: true
user_setup: []
must_haves:
  truths:
    - "GET /health returns 200 {\"status\":\"ok\"} quickly without touching the database, even when the database is disconnected or throws."
    - "GET /ready returns 200 {\"status\":\"ready\"} only when readiness succeeds, and 503 {\"error\":{\"code\":\"NOT_READY\",\"message\":\"Service is not ready\"}} when false, rejected or timed out."
    - "The server validates config before listening, binds HOST and PORT, sets trust proxy, starts listening without waiting on Atlas, and shuts down HTTP then DB gracefully."
  artifacts:
    - "backend/src/app.js exports createApp({ config, db, logger, staticDir }) with no listen or env read at import."
    - "backend/src/server.js owns loadConfig, app creation, listen, DB connect errors and shutdown signal handling."
    - "backend/test/health-ready.test.js and server-lifecycle.test.js pass offline with injected fakes."
  key_links:
    - "createApp wires helmet, trust proxy, request logger, health router, notFound and errorHandler."
    - "server.js constructs logger, db and app from validated config and exposes testable startup/shutdown behavior."
---

# Plan 1.3: Express App Factory, Health/Readiness Routes and Server Lifecycle

## Objective

Split the Express app from process startup: an injectable `createApp` factory owns middleware/routes, and `server.js` owns validated config, listening on `HOST`/`PORT`, trust proxy, background Atlas connection and graceful shutdown.

**Covers:** `REQ-ENG-01`, `REQ-ENG-02`, `REQ-EVAL-01`, `REQ-SAFE-01`.

Purpose: Render health checks must get a fast 200 from `/health` independent of Atlas, while `/ready` tells the truth about DB readiness and offline tests prove both.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §9.1, §9.11, §10.1
- `.gsd/DECISIONS.md` — `## Phase 1 Decisions` (HTTP and runtime, Config and startup, Testing) and D-005–D-007
- `.gsd/REQUIREMENTS.md` — `REQ-ENG-01`, `REQ-ENG-02`, `REQ-EVAL-01`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 acceptance criteria (health endpoint, binding, proxy, missing DB URI behavior)
- `.gsd/phases/1/RESEARCH.md` — §2.3, §2.4, §2.5, §3.1, §3.2, §3.3
- `AGENTS.md` — PowerShell 5.1 discipline, Render free-tier constraints, evidence rules

Decisions and tensions applied:
- **Exact route contracts (resolving RESEARCH tension 11):** `GET /health` → `200` JSON `{ "status": "ok" }`; `GET /ready` → `200` JSON `{ "status": "ready" }` when ready, else `503` JSON `{ "error": { "code": "NOT_READY", "message": "Service is not ready" } }`. The readiness bound is `config.MONGODB_SERVER_SELECTION_TIMEOUT_MS`.
- **Trust proxy vs cookies:** configure and test `app.set('trust proxy', config.TRUST_PROXY_HOPS)` only. Do not add cookies, sessions, CSRF or claim secure-cookie verification in Phase 1; that belongs to Phase 4.
- **Listen before Atlas:** listen on `config.HOST`/`config.PORT` immediately after config/app construction; start the Mongo connection without blocking listen; connection failure keeps the server up with `/health` 200 and `/ready` 503. Missing/invalid config (including `MONGODB_URI`) fails before listening.
- **Static serving:** `createApp` accepts `staticDir` now but production static serving/SPA fallback is added in Plan 1.5. Do not create frontend/static logic here.
- Do not edit `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gitignore`.

## Tasks

<task type="auto">
  <name>Implement health/readiness routes, app factory and injected test suite</name>
  <files>
    backend/src/routes/health.js
    backend/src/app.js
    backend/test/health-ready.test.js
  </files>
  <action>
    Implement the Express app factory and liveness/readiness endpoints.

    Steps:
    1. `backend/src/routes/health.js`: export `createHealthRouter({ config, db, logger })` (Express Router) with:
       - `GET /health`: immediately `res.status(200).json({ status: 'ok' })`; never call `db` or await anything.
       - `GET /ready`: async handler that awaits `db.checkReadiness()` raced against a timeout of `config.MONGODB_SERVER_SELECTION_TIMEOUT_MS` ms, clearing timers. Resolve true → `200 { status: 'ready' }`. Resolve false, throw/reject or time out → log a sanitized readiness failure event and return `503 { error: { code: 'NOT_READY', message: 'Service is not ready' } }`. Never leak DB host/URI/error details; guard against double-send.
    2. `backend/src/app.js`: export `createApp({ config, db, logger, staticDir } = {})` returning an Express app with no `listen` and no env read. Validate required injected dependencies fail clearly if missing. Wiring order:
       - `app.disable('x-powered-by')`; `app.set('trust proxy', config.TRUST_PROXY_HOPS)`
       - `app.use(helmet())`
       - `app.use(createRequestLogger({ logger }))`
       - `app.use(createHealthRouter({ config, db, logger }))`
       - placeholder comment/slot for production static serving added in Plan 1.5 (do not implement static here)
       - `app.use(notFound)`
       - `app.use(createErrorHandler({ logger }))`
       Return the app.
    3. `backend/test/health-ready.test.js` with Supertest and fake config/db/logger:
       - `/health` returns 200 exact `{ status: 'ok' }`; a spy DB `checkReadiness` is never called; if the fake DB throws when called, `/health` still returns 200.
       - `/ready` with readiness true → 200 exact `{ status: 'ready' }`.
       - `/ready` with readiness false → 503 exact `{ error: { code: 'NOT_READY', message: 'Service is not ready' } }` with no extra fields.
       - `/ready` when readiness rejects with a sentinel error → 503 exact envelope; sentinel absent from body and captured log output.
       - `/ready` when readiness never resolves with a small timeout config (e.g. `MONGODB_SERVER_SELECTION_TIMEOUT_MS: 25`) → 503 promptly without hanging.
       - `app.get('trust proxy')` equals configured hops; `x-powered-by` absent; a Helmet header (e.g. `x-content-type-options: nosniff`) is present.

    AVOID: calling `db.checkReadiness()` inside `/health` because Render liveness must not depend on Atlas.
    AVOID: reading `process.env` or calling `listen` in `app.js` because tests inject config/DB/logger.
    AVOID: including DB details or raw error messages in `/ready` responses/logs.
    USE: a bounded timeout on readiness and sanitized fixed bodies matching the contract above.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Vitest/Supertest pass all health/readiness cases including timeout and error sanitization.
    - Exact route bodies match the contract; `/health` never invokes DB readiness.
    - Trust proxy value and Helmet/disabled x-powered-by behavior are verified.
  </done>
</task>

<task type="auto">
  <name>Implement server lifecycle, fail-fast config and graceful shutdown with injected tests</name>
  <files>
    backend/src/server.js
    backend/test/server-lifecycle.test.js
  </files>
  <action>
    Implement the process-owning server entry point with injectable dependencies for offline tests.

    Steps:
    1. `backend/src/server.js` exports `startServer({ env = process.env, loggerStream, appFactory = createApp, mongoFactory = createMongoConnection, registerSignals = true, processLike = process, shutdownTimeoutMs = 5000 } = {})`.
    2. Inside `startServer`: call `loadConfig(env)` first. On validation failure, throw/return a sanitized error containing variable names/constraints only; when run as main, log the sanitized message and set non-zero exit. Do not construct or listen on an app when config fails.
    3. Build logger from config, create the DB lifecycle via `mongoFactory({ config, logger })`, create the app via `appFactory({ config, db, logger, staticDir })` (staticDir may be undefined until Plan 1.5; keep the option). Call `const server = app.listen(config.PORT, config.HOST, callback)`; log sanitized startup metadata (`component: 'server'`, `event: 'listening'`, `port`, `host`, `nodeEnv`, `nodeVersion`) with no secrets.
    4. After calling `listen`, start `db.connect()` without awaiting it before listen; on connection failure log a sanitized category (no URI/message) and keep the HTTP server running so `/health` stays 200 and `/ready` reports 503. Attach `server.on('error', ...)` with sanitized logging and non-zero exit behavior.
    5. Provide graceful `shutdown(signal)` that logs sanitized signal/event, closes the HTTP server with a bounded wait, then calls `db.disconnect()` with a bounded wait, and resolves; make repeat calls safe. Register `SIGTERM`/`SIGINT` on `processLike` to call shutdown, and `unhandledRejection`/`uncaughtException` to log sanitized error metadata and exit non-zero (`processLike.exit(1)`).
    6. When the module is run directly (`node src/server.js`), invoke `startServer()` and on startup rejection log sanitized error and set exit code non-zero; do not call process exit during tests. Use ESM-safe main detection (`pathToFileURL(process.argv[1]).href` vs `import.meta.url`).
    7. `backend/test/server-lifecycle.test.js` using fakes (no real listen port, no network, no real process signals):
       - missing `MONGODB_URI` rejects before `appFactory`/listen is called; message names the variable and never echoes a secret sentinel.
       - valid env calls `listen(PORT, HOST)` with values from env (e.g. `PORT=6123`, `HOST=0.0.0.0`); DB `connect` is called after `listen` and not awaited before listen returns.
       - shutdown calls `server.close` then `db.disconnect` in order and resolves; repeated shutdown is safe.
       - Mongo connect rejection is logged sanitized without URI/message sentinel while server stays listening.
       - fake `processLike` receives signal/fatal handlers; invoking an uncaught handler calls fake exit with non-zero and logs no raw message/stack.

    AVOID: awaiting Atlas before `listen` because Render health checks would fail during cold/slow Atlas connectivity.
    AVOID: logging raw config, `MONGODB_URI`, connection errors or stack traces.
    AVOID: real timers/ports/signals in tests; inject fakes and small bounds.
    USE: ESM-safe paths and named bounded shutdown waits.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Offline tests pass for config fail-fast, bind arguments, listen-before-connect behavior, sanitized connection-failure handling, shutdown order and fatal-handler sanitization.
    - Missing/invalid config prevents listening; no secret values appear in errors/logs.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] `/health` is instant 200 `{ "status": "ok" }` and never touches DB.
- [ ] `/ready` returns exact 200/503 contracts with a bounded timeout and sanitized failure logging.
- [ ] `createApp` is injectable with no import-time env/listen; `trust proxy` is set from config.
- [ ] `server.js` binds `PORT`/`HOST`, starts listening independent of Atlas, fails fast on invalid/missing config, and shuts down HTTP then DB gracefully.
- [ ] All lifecycle tests run offline with injected fakes.

## Success Criteria

- [ ] `npm test --workspace backend` passes with health/readiness and server lifecycle tests.
- [ ] Missing `MONGODB_URI` fails clearly without leaking values; no cookie/session dependency was added.
- [ ] No static-serving or later-phase feature code was added in this plan.
