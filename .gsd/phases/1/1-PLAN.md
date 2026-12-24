---
phase: 1
plan: 1
wave: 1
depends_on: []
gap_closure: false
files_modified:
  - package.json
  - package-lock.json
  - .node-version
  - backend/package.json
  - frontend/package.json
  - backend/src/config/index.js
  - backend/test/config.test.js
  - backend/vitest.config.js
  - .env.example
autonomous: true
user_setup: []
must_haves:
  truths:
    - "A single root npm workspace installs and locks only the approved Phase 1 stack on Node 22 with one lockfile."
    - "Central configuration exposes documented defaults and rejects missing or invalid values without echoing secret values."
    - ".env.example contains placeholders for the ten Phase 1 variables only; startup needs no Gemini, TMS, session or evaluator credentials."
  artifacts:
    - "package.json declares workspaces [backend, frontend], private true, engines.node >=22.12 and below 23, and dev/build/pretest/test/start scripts."
    - "backend and frontend package.json declare type module; backend/src/config/index.js exports pure loadConfig(env)."
    - "backend/vitest.config.js and backend/test/config.test.js exist and run offline."
    - ".env.example lists only Phase 1 variables with safe placeholders."
  key_links:
    - "Root scripts invoke backend/frontend workspace scripts; config module is imported by the app and server in later plans."
    - "backend config tests exercise loadConfig with plain env objects, never process.env or a live database."
---

# Plan 1.1: Workspace Foundation, Pinned Dependencies and Validated Configuration

## Objective

Create the npm-workspaces JavaScript ESM foundation and the single validated configuration module for Phase 1, with exact dependency pins, one lockfile, a Node 22 pin, Vitest wiring and a placeholder-only `.env.example`.

**Covers:** `REQ-ENG-01`, `REQ-EVAL-01`, `REQ-SAFE-01`.

Purpose: Every later plan depends on this workspace, config contract and test runner. Setup commands must be reproducible and the config loader must fail clearly without leaking secrets.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §4.2, §9.1, §9.11, §10.1
- `.gsd/DECISIONS.md` — D-001–D-011 and `## Phase 1 Decisions` (Approach: Repository, Dependencies, Config and startup)
- `.gsd/REQUIREMENTS.md` — `REQ-ENG-01`, `REQ-EVAL-01`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 main deliverables and acceptance criteria
- `.gsd/phases/1/RESEARCH.md` — §1.2, §2.1, §2.2, §3.1, §3.2, §3.3
- `AGENTS.md` — PowerShell 5.1 discipline, approved stack, shell rules

Decisions and tensions applied:
- **Reserved boundaries vs no empty directories:** do not create `controllers/`, `services/`, `repositories/`, `integrations/`, `policies/` or any `.gitkeep`; these boundaries are reserved and documented later in README when their first real module lands.
- **Setup scripts:** the root `package.json` scripts plus README setup instructions are the setup contract; do not add extra shell scripts or touch ignored `/scripts/` tooling.
- **Stack boundary:** no TypeScript, `dotenv`, pino, React Router/state library, auth/session/CSRF dependencies, Gemini SDK, alternate database or paid infrastructure.
- **Env scope:** only the ten Phase 1 variables in the decision are accepted/documented; Gemini, TMS, session and evaluator variables are deferred and must not appear in config or `.env.example`.
- Do not modify `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gitignore`.

## Tasks

<task type="auto">
  <name>Create npm workspace manifests, Node pin and lockfile</name>
  <files>
    package.json
    backend/package.json
    frontend/package.json
    .node-version
    package-lock.json
  </files>
  <action>
    Create the root npm workspace and package manifests with exact Phase 1 pins.

    Steps:
    1. Create root `package.json` (`private: true`, no root `type` field needed; `engines.node` range `>=22.12` and below 23; `workspaces: ["backend", "frontend"]`) with scripts:
       - `"dev": "concurrently -k -n backend,frontend \"npm run dev --workspace backend\" \"npm run dev --workspace frontend\""`
       - `"build": "npm run build --workspace frontend"`
       - `"pretest": "npm run build"`
       - `"test": "npm run test --workspace backend"`
       - `"start": "node --env-file-if-exists=.env backend/src/server.js"`
    2. Create `.node-version` containing `22.23.1`.
    3. Create `backend/package.json`: `private: true`, `"type": "module"`, scripts `"dev": "node --env-file-if-exists=../.env --watch src/server.js"`, `"start": "node src/server.js"`, `"test": "vitest run"`; dependencies exact pins `express` 5.3.0, `mongoose` 9.13.6, `zod` 4.6.7, `helmet` 9.0.0; devDependencies exact pins `vitest` 5.1.2, `supertest` 7.3.2.
    4. Create `frontend/package.json`: `private: true`, `"type": "module"`, scripts `"dev": "vite"`, `"build": "vite build"`; dependencies exact pins `react` 19.3.1, `react-dom` 19.3.1; devDependencies exact pins `vite` 8.4.5, `@vitejs/plugin-react` 6.4.0, `tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5.
    5. Add root devDependency `concurrently` at an exact resolved version using `npm install --save-dev --save-exact concurrently` from the repo root; do not use a floating range. Run `npm install` from the repo root to create the single `package-lock.json`.
    6. Run `npm ls vite vitest` and confirm a single compatible Vite tree. If npm reports a duplicate/invalid peer tree, add the shared `vite` 8.4.5 as a root devDependency (same pinned version) rather than adding another version, then reinstall and re-check.
    7. Do not create any source directories yet beyond what Task 2 creates; never create empty placeholder directories.

    AVOID: adding any package not listed above (including dotenv, pino, TypeScript, router/state libraries, auth/session/CSRF, Gemini SDK, alternative databases) because Phase 1 decisions forbid them.
    AVOID: caret/range versions for approved dependencies because execution must pin resolved versions in the lockfile.
    USE: one root `package-lock.json` committed after install; workspace scripts use PowerShell-safe, single-command forms.

    Run `npm install` from the repo root before verification. Do not chain shell commands in one invocation; run each command separately.
  </action>
  <verify>npm ls express mongoose zod helmet react react-dom vite @vitejs/plugin-react tailwindcss @tailwindcss/vite vitest supertest concurrently</verify>
  <done>
    - `npm ls ...` exits 0 and shows every listed package resolved at its pinned version with no invalid, missing or extraneous entries.
    - `package-lock.json` exists at the repo root and is committed with the manifests.
    - `npm ls vite vitest` reports one compatible Vite/Vitest tree (a documented root dedupe is acceptable only if it uses the same Vite 8.4.5).
    - `.node-version` contains `22.23.1`; no disallowed dependency or directory exists.
  </done>
</task>

<task type="auto">
  <name>Implement Zod-validated config loader, Vitest config, tests and sanitized .env.example</name>
  <files>
    backend/src/config/index.js
    backend/test/config.test.js
    backend/vitest.config.js
    .env.example
  </files>
  <action>
    Implement the pure centralized config loader and its offline tests.

    Steps:
    1. Create `backend/src/config/index.js` exporting `loadConfig(env = process.env)`. Do not read or parse env at module import.
    2. Extract only the ten Phase 1 keys from `env` and validate with a Zod 4 strict schema; return a frozen normalized object. Rules and defaults:
       - `NODE_ENV`: enum `development|test|production`, default `development`
       - `PORT`: integer `1..65535`, default `5000`
       - `HOST`: non-empty trimmed string, default `0.0.0.0`
       - `MONGODB_URI`: required non-empty trimmed string matching `mongodb://` or `mongodb+srv://` prefix; never echo the value
       - `MONGODB_MAX_POOL_SIZE`: integer `>= 1`, default `10`
       - `MONGODB_MIN_POOL_SIZE`: integer `>= 0` and not greater than `MONGODB_MAX_POOL_SIZE`, default `0`
       - `MONGODB_SERVER_SELECTION_TIMEOUT_MS`: integer `>= 1`, default `5000`
       - `MONGODB_CONNECT_TIMEOUT_MS`: integer `>= 1`, default `5000`
       - `LOG_LEVEL`: enum `debug|info|warn|error`, default `info`
       - `TRUST_PROXY_HOPS`: integer `>= 0`, default `1`
    3. Reject empty/whitespace numeric env strings as invalid instead of coercing them to `0` (especially `MONGODB_MIN_POOL_SIZE` and `TRUST_PROXY_HOPS`, where 0 is valid). Validate numeric strings as base-10 non-negative integers before numeric coercion; reject floats/exponents/malformed strings.
    4. Catch Zod/validation errors and throw an error whose message lists only `VARIABLE_NAME: safe reason` entries (paths and safe constraints). Never include raw values, `MONGODB_URI`, full env dumps or a nested cause containing raw input.
    5. Create `backend/vitest.config.js` using ESM `defineConfig` from `vitest/config` with `test: { environment: 'node', include: ['test/**/*.test.js'] }`.
    6. Create `backend/test/config.test.js` covering with plain env objects: all defaults; explicit valid overrides; frozen result; missing `MONGODB_URI` rejected; malformed scheme rejected; a secret-like invalid URI sentinel never appears in the thrown message; out-of-range `PORT` and pool/timeout bounds rejected; `MONGODB_MIN_POOL_SIZE` greater than max rejected; empty numeric strings for `MONGODB_MIN_POOL_SIZE` and `TRUST_PROXY_HOPS` rejected (not coerced to 0); invalid `LOG_LEVEL`/`NODE_ENV` rejected.
    7. Create root `.env.example` documenting only the ten Phase 1 variables as placeholders/defaults. Use an obvious placeholder URI with no real host/credentials, for example `mongodb+srv://USERNAME:PASSWORD@CLUSTER_HOST/DATABASE` (placeholder segments only, no real host). Do not add Gemini, TMS, session or evaluator variables.

    AVOID: `dotenv` or module-level `process.env` parsing because tests and the app factory must inject config.
    AVOID: `z.coerce.number()` alone on numeric env vars because empty strings silently become 0 and bypass validation.
    AVOID: echoing raw env values or URIs in validation errors because secrets must never leak into logs or test output.
    USE: `loadConfig(plainEnvObject)` in tests; Zod 4 syntax (`z.strictObject`, error customization compatible with Zod 4).
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - `npm test --workspace backend` exits 0 with real Vitest output showing the config suite passing.
    - Defaults, overrides, missing/invalid URI, invalid numeric strings, bounds and frozen output are covered.
    - No secret-like sentinel from the invalid-URI test appears in the thrown error message.
    - `.env.example` contains exactly the ten Phase 1 variables, placeholder values only, and no deferred provider/TMS/session/evaluator variables.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] Root npm workspace installs with one committed lockfile and only the approved Phase 1 packages at pinned versions.
- [ ] `loadConfig` accepts plain env objects, applies the ten documented defaults, returns a frozen object, and rejects missing/invalid values with sanitized variable-level errors.
- [ ] Config tests run offline with no `.env` read, no network and no Atlas credentials.
- [ ] `.env.example` is placeholder-only for Phase 1 variables; reserved directories and deferred features were not added.

## Success Criteria

- [ ] `npm ls express mongoose zod helmet react react-dom vite @vitejs/plugin-react tailwindcss @tailwindcss/vite vitest supertest concurrently` passes.
- [ ] `npm test --workspace backend` passes with config validation evidence.
- [ ] `package-lock.json`, `.node-version` and `.env.example` are present and committed.
- [ ] No disallowed dependency, empty placeholder directory or later-phase feature exists.
