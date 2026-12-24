---
phase: 1
plan: 5
wave: 4
depends_on:
  - "1"
  - "3"
gap_closure: false
files_modified:
  - frontend/index.html
  - frontend/vite.config.js
  - frontend/src/main.jsx
  - frontend/src/App.jsx
  - frontend/src/index.css
  - backend/src/app.js
  - backend/test/static-serving.test.js
autonomous: true
user_setup: []
must_haves:
  truths:
    - "The production frontend build is an honest, professional, responsive landing shell that states Phase 1 foundation status and labels future capabilities as planned, with no fabricated metrics, no dead chat/console links, no API calls and no secrets."
    - "In production, the Express app serves the built frontend same-origin with a guarded SPA fallback that returns index.html only for GET/HEAD HTML navigations and never swallows /api, /health or /ready."
    - "In non-production, static serving is disabled; unknown API paths and non-HTML requests return the sanitized JSON 404 envelope."
  artifacts:
    - "frontend/index.html, frontend/vite.config.js, frontend/src/main.jsx, frontend/src/App.jsx and frontend/src/index.css create the React 19 + Vite 8 + Tailwind 4 landing shell."
    - "frontend/vite.config.js configures the React and Tailwind plugins and proxies /api, /health and /ready to http://127.0.0.1:5000."
    - "backend/src/app.js conditionally serves frontend/dist in production with an Express 5-safe guarded fallback."
    - "backend/test/static-serving.test.js verifies real built output, SPA fallback, reserved-path safety and non-production behavior."
  key_links:
    - "Root npm run build produces frontend/dist consumed by createApp's default staticDir in production."
    - "Vite dev proxy targets the backend host/port defaults; production static serving is wired after health/ready routes and before notFound/errorHandler."
---

# Plan 1.5: Honest Landing Shell and Production Same-Origin Static Serving

## Objective

Build the React 19 + Vite 8 + Tailwind 4 minimal landing shell with honest Phase 1 messaging, then add production-only Express static serving and an Express 5-compatible SPA fallback that preserves `/api`, `/health` and `/ready`.

**Covers:** `REQ-ENG-01`, `REQ-ENG-03`, `REQ-EVAL-01`, `REQ-SAFE-01`.

Purpose: Render must serve the built frontend and API from one same-origin service without dead links, fabricated claims or API routes being swallowed by a catch-all. The landing shell is the visible Phase 1 skeleton until later phases add customer chat and the operations console.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §4.2, §7.3, §9.1, §9.8, §9.9, §9.11, §10.1
- `.gsd/DECISIONS.md` — D-008, D-011 and `## Phase 1 Decisions` (Frontend and static serving, Testing)
- `.gsd/REQUIREMENTS.md` — `REQ-ENG-01`, `REQ-ENG-03`, `REQ-EVAL-01`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 deliverables, acceptance criteria and required automated tests
- `.gsd/phases/1/RESEARCH.md` — §2.1, §2.6, §2.7, §3.1, §3.2, §3.3
- `.gsd/phases/1/1-PLAN.md` and `.gsd/phases/1/3-PLAN.md` — workspace scripts and existing app factory wiring
- `backend/src/app.js`, `backend/src/routes/health.js`, `backend/test/health-ready.test.js` — existing creation/wiring
- `AGENTS.md` — PowerShell 5.1 discipline, approved stack, evidence and privacy rules

Decisions and tensions applied:
- **Approved frontend stack only:** React 19, Vite 8, Tailwind 4 via `@tailwindcss/vite`; no router, state library, UI framework, PostCSS config, Tailwind v3 config, external fonts, remote images or frontend env/secrets.
- **Honest landing copy:** state the current Phase 1 foundation and planned later capabilities; do not fabricate metrics, receipts, completed features or clickable `/chat` or `/ops` links/buttons.
- **Express 5 fallback:** do not use `app.get('*')`; use a guarded middleware registered after health/ready routes and after static files, before notFound/error handlers. Serve index.html only for GET/HEAD requests whose Accept header asks for HTML and whose path is not reserved.
- **Deployment and cookies:** no live deployment claim in this plan; `trust proxy` remains configured only, with no cookies/sessions added and no claim that secure cookies are verified. `REQ-ENG-06` remains Phase 3 primary.
- **Reserved boundaries:** do not create controllers/services/repositories/integrations/policies or other empty placeholder directories.
- Do not edit `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gitignore`.

## Tasks

<task type="auto">
  <name>Create honest React/Vite/Tailwind landing shell and Vite dev proxy</name>
  <files>
    frontend/index.html
    frontend/vite.config.js
    frontend/src/main.jsx
    frontend/src/App.jsx
    frontend/src/index.css
  </files>
  <action>
    Build the honest minimal landing shell using the approved frontend stack with no router or state library.

    Steps:
    1. `frontend/index.html`: standard HTML5 document with `lang="en"`, UTF-8 charset, responsive viewport meta, title `ReRoute AI — Failed-Delivery Recovery`, a root container with id `root`, and a module script loading `/src/main.jsx`. Do not add inline scripts, remote fonts, CDN links or analytics.
    2. `frontend/vite.config.js`: ESM config using `defineConfig` from `vite`, `@vitejs/plugin-react` and `@tailwindcss/vite`. Register both plugins. Configure `server.proxy` for `/api`, `/health` and `/ready` targeting `http://127.0.0.1:5000` with `changeOrigin: true`. Keep default build output `dist`; do not set a custom base.
    3. `frontend/src/index.css`: start with `@import "tailwindcss";`; add only minimal base styling (for example body margin reset, system font stack, color-scheme light). Do not create `tailwind.config.js`, PostCSS config or autoprefixer setup.
    4. `frontend/src/main.jsx`: mount the React app into the root element with `createRoot` from `react-dom/client`, wrap with `StrictMode`, import `./index.css` and `App.jsx`. Do not fetch from APIs or read environment variables.
    5. `frontend/src/App.jsx`: create a professional, mobile-first landing page using Tailwind utility classes with the approved visual direction: deep navy header/hero (slate-950/900), emerald/teal accents, high-contrast light content surfaces, clear typography hierarchy, generous spacing, simple responsive layouts, no animation or decorative clutter. Include:
       - A header with the ReRoute AI name and a non-clickable status badge such as `Phase 1 Foundation`.
       - A hero that honestly explains the current state: this landing shell, the Express service, health/readiness endpoints and MongoDB connection plumbing form the Phase 1 foundation; customer chat and the operations console are planned for later phases and are not yet available. Phrase the status so it is true whenever the page is served and does not claim a live production URL or unmeasured results.
       - A compact `Current Phase` or `Foundation` section listing only implemented Phase 1 foundation pieces: validated configuration, safe logging and error envelope, MongoDB connection lifecycle, health/readiness endpoints, production static serving and offline automated tests.
       - A `Planned capabilities` section listing future capabilities as clearly non-interactive planned items: multilingual customer chat (English, Hinglish, Hindi, Tamil), reason-specific recovery workflows, verified TMS write-back, operations console, durable jobs, evaluation and analytics. Do not include clickable links or buttons to `/chat`, `/ops` or any unimplemented path.
       - A scope/status note that the project targets a zero-cost pilot and is built for India AI Open, Round 2 — Forward Deployed Engineer Build, with no fabricated metrics, testimonials, logos or completed-functionality claims.
       - Semantic sections and headings (`header`, `main`, `section`, `footer`, `h1`, `h2`, `h3`), readable contrast and responsive spacing for mobile and desktop. No inline SVG from external sources, no images requiring network access.
    6. Keep all copy static in JSX; no API calls, no environment access, no secrets, no source maps assumptions and no later-phase business logic.

    AVOID: React Router, state libraries, axios/fetch calls or env variables because the landing shell is static and Phase 1 forbids router/state dependencies.
    AVOID: links/buttons to unimplemented routes, fake operational metrics, fake receipts or claims that chat/console/TMS/AI are working because the landing shell must be honest.
    AVOID: Tailwind v3 config or PostCSS setup because Tailwind 4 uses the Vite plugin and CSS import.
    USE: static JSX content, Tailwind utility classes and no external network assets so the build works offline and under Helmet CSP.
  </action>
  <verify>npm run build</verify>
  <done>
    - `npm run build` exits 0 with real Vite output and creates `frontend/dist/index.html` plus hashed JS/CSS assets.
    - The page is an honest Phase 1 landing shell with header/hero/foundation/planned-capabilities/footer and no dead `/chat` or `/ops` links, fabricated metrics or API calls.
    - `frontend/vite.config.js` registers React and Tailwind plugins and proxies `/api`, `/health` and `/ready` to `http://127.0.0.1:5000`.
    - No router/state library, frontend env file, external asset or empty placeholder directory was added.
  </done>
</task>

<task type="auto">
  <name>Add production static serving, guarded Express 5 SPA fallback and static smoke tests</name>
  <files>
    backend/src/app.js
    backend/test/static-serving.test.js
  </files>
  <action>
    Extend `createApp` for production same-origin static serving and prove the routing contract against the real built frontend.

    Steps:
    1. In `backend/src/app.js`, resolve the default static directory from the module location, not `process.cwd()`: from `backend/src/app.js` the default is `frontend/dist` at the repository root (for example via `fileURLToPath(new URL('../../frontend/dist', import.meta.url))`). Accept an explicit `staticDir` option override. Perform no filesystem read and no `listen` at import time.
    2. Keep existing middleware order: security/trust proxy, request logger, health/ready router. Only when `config.NODE_ENV === 'production'`, add `express.static` for the resolved directory and then the guarded SPA fallback before `notFound` and `errorHandler`. In development/test, do not mount static serving or SPA fallback.
    3. Implement the Express 5-safe fallback as explicit middleware, not `app.get('*')`. Serve the built `index.html` only when all conditions hold: method is GET or HEAD; the `Accept` header explicitly includes `text/html`; path is not `/api`, is not under `/api/`, is not `/health` or under `/health/`, is not `/ready` or under `/ready/`; and path does not look like a static asset or file (exclude `/assets/` and paths whose final segment contains a dot). Otherwise call `next()` so the JSON notFound middleware handles it.
    4. For the fallback body, use `res.sendFile` with the resolved `index.html` path. Forward send errors via `next(err)` instead of writing a second response. Do not serve index.html for unknown API paths even when the client sends an HTML Accept header.
    5. Ensure `/api` (no trailing slash) and `/api/unknown` both reach the centralized JSON 404 envelope; ensure `/health` and `/ready` still reach their route handlers and are never swallowed by static/fallback.
    6. Create `backend/test/static-serving.test.js` using Vitest, Supertest, fake config/db/logger and the real built `frontend/dist` (built by root `pretest` before backend tests). Do not pass `staticDir` in the main production cases so the default module-relative resolution is exercised. Cover:
       - Production `GET /` returns 200 HTML containing the root mount and built asset references.
       - Production `GET /planned` with `Accept: text/html` returns 200 HTML containing the app mount (SPA fallback).
       - Production `GET /assets/...` for a real hashed JS file returns 200 JavaScript; discover an actual built file from the built `frontend/dist/assets` directory and fail clearly if the build is missing.
       - Production `GET /api/unknown` with `Accept: text/html` returns 404 JSON exactly `{"error":{"code":"NOT_FOUND","message":"Not found"}}` and does not return HTML.
       - Production `GET /api` with `Accept: text/html` returns the same JSON 404 envelope.
       - Production `GET /assets/missing-file.js` with `Accept: text/html` returns JSON 404, not index.html.
       - Production `POST /planned` with `Accept: text/html` returns JSON 404, not index.html.
       - Production `GET /health` returns 200 `{"status":"ok"}` and `GET /ready` still hits the injected readiness handler (for example ready true returns 200 `{"status":"ready"}`).
       - Development `GET /` and `GET /planned` return JSON 404 (static serving disabled outside production).
       - Unknown `/planned` with `Accept: application/json` returns JSON 404, not HTML.
    7. Keep all tests offline: no network, no Atlas, no real ports and no secrets. Use real built files for the valid static route cases.

    AVOID: `app.get('*')` because it is invalid or unsupported wildcard behavior in Express 5.
    AVOID: serving index.html for `/api/*`, `/health`, `/ready`, missing assets or non-GET/HEAD requests because that would mask API 404s and break health checks.
    AVOID: resolving static paths from `process.cwd()` because backend tests and Render may run with different working directories.
    USE: module-relative path resolution, explicit Accept/method/path guards and real built output in tests.
  </action>
  <verify>npm test</verify>
  <done>
    - `npm test` runs root pretest build then Vitest/Supertest, exits 0 and shows the static-serving suite passing with real built output.
    - Production `/` and client navigation return the built HTML; a real built asset returns 200; `/health` and `/ready` remain reachable.
    - `/api`, `/api/unknown` (even with HTML Accept), missing assets, non-GET methods and non-HTML requests return JSON 404 rather than HTML.
    - Development/test mode does not serve static files; existing health, error, logger, config and DB tests still pass; no router or extra dependency was added.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] `npm run build` produces a responsive, accessible, honest Phase 1 landing shell with no fabricated metrics or dead `/chat`/`/ops` links.
- [ ] Vite dev proxy forwards `/api`, `/health` and `/ready` to `http://127.0.0.1:5000`.
- [ ] Production Express serves `frontend/dist` same-origin with an Express 5-safe fallback that never swallows `/api`, `/health`, `/ready` or non-HTML/non-GET requests.
- [ ] Static-serving tests exercise real built output and pass offline via root `npm test`.
- [ ] No cookies/sessions/router/state libraries or later-phase business features were added.

## Success Criteria

- [ ] `npm run build` and `npm test` pass with real command output.
- [ ] Static-serving, health/ready and existing backend suites all pass.
- [ ] Landing copy is honest and sanitized; no secrets, dead links, API calls or unmeasured claims exist.
