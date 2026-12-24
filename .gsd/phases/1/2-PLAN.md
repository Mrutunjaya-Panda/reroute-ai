---
phase: 1
plan: 2
wave: 2
depends_on:
  - "1"
gap_closure: false
files_modified:
  - backend/src/utils/logger.js
  - backend/src/middleware/requestLogger.js
  - backend/src/middleware/notFound.js
  - backend/src/middleware/errorHandler.js
  - backend/src/db/mongoose.js
  - backend/test/logger.test.js
  - backend/test/errors.test.js
  - backend/test/db-lifecycle.test.js
autonomous: true
user_setup: []
must_haves:
  truths:
    - "Structured JSON logs include only allowlisted metadata; unknown/secret fields, bodies, headers, query strings and raw error messages are never emitted."
    - "Unknown routes and thrown errors return the sanitized envelope {error:{code,message}} with no stack traces, secrets or database details."
    - "The MongoDB/Mongoose lifecycle factory maps validated pool/timeout settings, exposes connect/disconnect/isReady/checkReadiness, and is fully testable without a live network."
  artifacts:
    - "backend/src/utils/logger.js exports createLogger and allowlist-only JSON output."
    - "backend/src/middleware/notFound.js and backend/src/middleware/errorHandler.js implement the central 404/error contract."
    - "backend/src/db/mongoose.js exports createMongoConnection with bounded options and sanitized event logging."
    - "backend/test/logger.test.js, errors.test.js and db-lifecycle.test.js pass offline."
  key_links:
    - "The app factory in Plan 1.3 wires requestLogger, notFound and errorHandler; the server wires createMongoConnection."
    - "Logger sanitization is reused by request logging, error handling and DB event logging."
---

# Plan 1.2: Sanitized Logging, Error Envelope and MongoDB Lifecycle Foundation

## Objective

Build the safety-critical runtime primitives that do not depend on a live server or Atlas: an in-repo allowlist JSON logger, request logging middleware, centralized 404/error middleware, and a Mongoose connection factory with readiness helpers.

**Covers:** `REQ-ENG-01`, `REQ-ENG-02`, `REQ-EVAL-01`, `REQ-SAFE-01`.

Purpose: Every later route and service must log safely and return one consistent error shape. The MongoDB factory isolates connection details so `/ready` and tests can inject database state.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §9.2, §9.6, §9.11, §10.1
- `.gsd/DECISIONS.md` — `## Phase 1 Decisions` (Logging, HTTP and runtime, Testing) and D-005–D-007
- `.gsd/REQUIREMENTS.md` — `REQ-ENG-01`, `REQ-ENG-02`, `REQ-EVAL-01`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 required automated tests and acceptance criteria
- `.gsd/phases/1/RESEARCH.md` — §2.2, §2.3, §2.4, §2.5, §3.1, §3.2, §3.3
- `AGENTS.md` — secrets/PII rules, test evidence rules, offline test requirement

Decisions and tensions applied:
- **REQ-ENG-06 mapping:** `REQ-ENG-06` (centralized error handling and sanitized structured logging) remains primarily a Phase 3 requirement; this plan implements only the Phase 1 foundation required by Phase 1 Decisions. Do not mark `REQ-ENG-06` complete.
- **`/ready` bound and body resolution:** use the existing `MONGODB_SERVER_SELECTION_TIMEOUT_MS` config value as the readiness timeout bound; `/ready` responses are fixed in Plan 1.3 (`200 { "status": "ready" }` or `503 { "error": { "code": "NOT_READY", "message": "Service is not ready" } }`).
- **No reserved directories:** only create `utils/`, `middleware/` and `db/` with real files; do not create `controllers/`, `services/`, `repositories/`, `integrations/` or `policies/`.
- Do not edit `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gitignore`.

## Tasks

<task type="auto">
  <name>Create allowlist JSON logger, request logging middleware and logger tests</name>
  <files>
    backend/src/utils/logger.js
    backend/src/middleware/requestLogger.js
    backend/test/logger.test.js
  </files>
  <action>
    Implement a dependency-free sanitized logger and request logging middleware.

    Steps:
    1. `backend/src/utils/logger.js`: export `createLogger({ level = 'info', stream = process.stdout } = {})` with `debug/info/warn/error` methods filtered by `LOG_LEVEL` threshold. Each call writes one JSON line to `stream` containing `time` (ISO string), `level`, `message` (explicit safe event string supplied by code) and only allowlisted context keys: `component`, `event`, `requestId`, `method`, `path`, `statusCode`, `durationMs`, `errorName`, `errorCode`.
    2. Drop any context key not in the allowlist. Accept only scalar allowlisted values (string/number/boolean) and sanitize `errorName`/`errorCode` to safe alphanumeric/underscore forms; never serialize error messages, stack traces, request bodies, headers, cookies, authorization values, query strings, Mongo URIs, TMS keys or customer fields.
    3. `backend/src/middleware/requestLogger.js`: export `createRequestLogger({ logger })` returning Express middleware. On response `finish`, log one event with `component: 'http'`, `event: 'request_completed'`, generated `requestId` (Node `crypto.randomUUID()`), `method`, `path` from `req.path` (no query string), `statusCode`, and `durationMs` from a monotonic timer. Use `info` for statuses below 400, `warn` for 400–499, `error` for 500 and above. Never log `req.originalUrl`, body, headers, cookies or query.
    4. `backend/test/logger.test.js` with Vitest/Supertest:
       - logger writes valid JSON with allowlisted fields; unknown keys containing sentinel values (e.g. `password`, `token`, `body`, `headers`, `query`, `errorMessage`, `stack`) are absent from output.
       - level filtering suppresses lower-priority calls.
       - request middleware against a real Express test app logs `/secret` for `/secret?token=SENTINEL_QUERY`, never contains `SENTINEL_QUERY`, request body/cookie/header sentinel values, and logs status/duration/method/requestId.
       - an error logged with safe `errorName`/`errorCode` never includes a sentinel raw message/stack.

    AVOID: pino or any logger dependency because Phase 1 uses an in-repo logger only.
    AVOID: logging `req.originalUrl`, headers, bodies, cookies, raw `err.message` or full error objects because they can leak secrets/PII.
    AVOID: direct `console.log` from application code where the logger should be injected.
    USE: dependency injection (`logger` passed to middleware) so tests capture output on a memory stream with no real stdout dependency.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Vitest passes the logger/request-logging suite with real runner output.
    - Emitted lines are valid JSON, only allowlisted keys are present, and level filtering works.
    - Query-string, body, cookie/header and raw-error sentinels never appear in log output.
    - Request logs contain method, path without query, status code, duration and a request ID.
  </done>
</task>

<task type="auto">
  <name>Implement centralized 404/not-found and error middleware with sanitization tests</name>
  <files>
    backend/src/middleware/notFound.js
    backend/src/middleware/errorHandler.js
    backend/test/errors.test.js
  </files>
  <action>
    Implement the central error contract and test it against a real Express app.

    Steps:
    1. `backend/src/middleware/notFound.js`: export middleware that responds `404` JSON exactly `{ "error": { "code": "NOT_FOUND", "message": "Not found" } }` with `Content-Type: application/json`. Do not include the requested path, query or method in the body.
    2. `backend/src/middleware/errorHandler.js`: export `createErrorHandler({ logger })` returning an Express 5 error middleware `(err, req, res, next)`. If `res.headersSent`, call `next(err)` and return. Otherwise map to a status in 400–599 using `err.status`/`err.statusCode` only when valid, else 500. Expose only explicitly safe operational errors (`err.expose === true` with an allowlisted safe code/message) if present; otherwise always return `500` with `{ "error": { "code": "INTERNAL_ERROR", "message": "Internal server error" } }`. Log sanitized metadata via the injected logger (`component: 'http'`, `event: 'request_error'`, `method`, `path` from `req.path`, `statusCode`, safe `errorName` and validated `errorCode` only); never log `err.message`, `err.stack`, request body/headers/query or raw error objects.
    3. `backend/test/errors.test.js` with Supertest and a small test Express app wired with the error handler and notFound:
       - unknown route returns 404 with exact envelope and JSON content type.
       - a route throwing `new Error('SENTINEL_SECRET mongodb+srv://SENTINEL')` returns 500 with exact `INTERNAL_ERROR` envelope; response body and captured log output contain no sentinel, no stack trace, no `mongodb` details and no raw message.
       - a 404 response body has no path/query leakage.
       - `headersSent` branch delegates to `next(err)` (unit test with fake res/next, no double response).
       - error logging still uses allowlisted fields only.

    AVOID: returning `err.message`, `err.stack`, `details`, driver errors or upstream bodies in responses because the error envelope is sanitized everywhere.
    AVOID: a second response after headers are sent.
    USE: exact fixed bodies for 404 and unexpected 500 so tests assert contract values, not just status codes.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Tests pass with exact 404 and 500 JSON envelopes.
    - Secret/URI/stack sentinels from thrown errors never appear in HTTP responses or logs.
    - `res.headersSent` case delegates without writing again.
  </done>
</task>

<task type="auto">
  <name>Create MongoDB/Mongoose lifecycle factory and offline lifecycle tests</name>
  <files>
    backend/src/db/mongoose.js
    backend/test/db-lifecycle.test.js
  </files>
  <action>
    Implement the single shared Mongo connection factory with injectable driver support for offline tests.

    Steps:
    1. `backend/src/db/mongoose.js`: export `createMongoConnection({ config, logger, mongooseLib = mongoose })` returning `{ connect, disconnect, isReady, checkReadiness }`. Import the real `mongoose` package lazily/default; do not connect at module import.
    2. `connect()` calls `mongooseLib.connect(config.MONGODB_URI, { maxPoolSize: config.MONGODB_MAX_POOL_SIZE, minPoolSize: config.MONGODB_MIN_POOL_SIZE, serverSelectionTimeoutMS: config.MONGODB_SERVER_SELECTION_TIMEOUT_MS, connectTimeoutMS: config.MONGODB_CONNECT_TIMEOUT_MS })`. Register connection event listeners once for `connected`, `disconnected`, `reconnected` and `error`, logging only sanitized event metadata (`component: 'db'`, safe `event` names and safe error name/code). Never log the URI, credentials, host, error message or stack.
    3. `isReady()` returns true only when `mongooseLib.connection.readyState === 1`. `checkReadiness()` returns false when not ready; when ready, perform a bounded ping via the connection's database admin `ping()` (when available) raced against `config.MONGODB_SERVER_SELECTION_TIMEOUT_MS`; resolve `true` only on successful ping, otherwise `false`; clear timers and log only a sanitized readiness failure category.
    4. `disconnect()` calls `mongooseLib.disconnect()` and is safe to call more than once; log only a sanitized disconnected event.
    5. `backend/test/db-lifecycle.test.js` using a fake `mongooseLib`/connection (no real network, no Atlas):
       - importing the module performs no connection.
       - `connect()` passes the exact bounded options from config and does not log `MONGODB_URI` or a sentinel credential.
       - connection event emission logs sanitized event names with no URI/error message sentinel.
       - `readyState` 0/2 → not ready; `readyState` 1 with ping resolve → true; ping reject → false without logging sentinel; never-resolving ping with small configured timeout (e.g. 20ms) → false promptly; `disconnect()` calls fake disconnect and tolerates repeat.

    AVOID: a module-level singleton connection or import-time `mongoose.connect` because tests and the app factory must inject state.
    AVOID: logging `err.message`/URI/credentials from connection errors.
    USE: one shared connection configured with pool/timeout values from validated config; bounded readiness checks matching the `/ready` timeout contract.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Offline tests pass for connection options, event sanitization, readiness true/false/error/timeout and idempotent disconnect.
    - No test opens a real network/Atlas connection; no URI/credential sentinel appears in logs.
    - Factory exposes exactly `connect`, `disconnect`, `isReady`, `checkReadiness`.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] Logs are one-line JSON with allowlisted keys only; unknown/secret/body/header/query/raw-error data is dropped.
- [ ] 404 and unexpected error responses use `{ "error": { "code": "...", "message": "..." } }` with no stack/secret/DB detail.
- [ ] Mongo lifecycle factory maps config pool/timeout settings and supports offline-injected readiness/connection tests.
- [ ] No reserved empty directories and no later-phase features were added.

## Success Criteria

- [ ] `npm test --workspace backend` passes with logger, error and DB lifecycle tests.
- [ ] No sentinel secret/PII appears in any response or captured log.
- [ ] No logger framework, dotenv or extra dependency was added.
