# Third-Party Notices

Dependency license review date: **2026-12-26**. Resolved versions and SPDX identifiers were read from the lockfile and installed package metadata. This inventory supports submission review; it is not legal advice. The project's own code is licensed under [MIT](LICENSE).

## Root workspace tools

- **@playwright/test** `1.61.1` — License: `Apache-2.0` — Browser end-to-end testing.
- **concurrently** `10.1.0` — License: `MIT` — Run local backend and frontend development commands together.

## Backend runtime and test dependencies

- **@google/genai** `3.12.0` — License: `Apache-2.0` — Optional replaceable Gemini adapter for sanitized natural-language understanding.
- **connect-mongo** `5.1.0` — License: `MIT` — MongoDB-backed Express browser sessions.
- **csrf-sync** `4.1.0` — License: `ISC` — Synchronizer-token protection on browser mutations.
- **express** `5.3.0` — License: `MIT` — HTTP server and route composition.
- **express-session** `1.18.1` — License: `MIT` — Server-managed browser session middleware.
- **helmet** `9.0.0` — License: `MIT` — HTTP security response headers.
- **mongoose** `9.13.6` — License: `MIT` — MongoDB connection and schema utilities.
- **zod** `4.6.7` — License: `MIT` — Strict request and data validation.
- **supertest** `7.3.2` — License: `MIT` — HTTP API tests.
- **vitest** `5.1.2` — License: `MIT` — Backend unit and integration test runner.

## Frontend build and runtime dependencies

- **react** `19.3.1` — License: `MIT` — Chat, console and dashboard interface runtime.
- **react-dom** `19.3.1` — License: `MIT` — Browser DOM renderer for React.
- **@tailwindcss/vite** `4.3.5` — License: `MIT` — Tailwind integration for the Vite build.
- **@vitejs/plugin-react** `6.4.0` — License: `MIT` — React support in Vite.
- **tailwindcss** `4.3.5` — License: `MIT` — Responsive utility styling.
- **vite** `8.4.5` — License: `MIT` — Frontend development server and production bundler.

## Bundled runtime components

The project intentionally uses no additional paid runtime services. MongoDB Atlas and Render provide hosting under their own terms, and Gemini is an optional replacement adapter governed by the project's strict privacy gate. Direct dependencies above bring their own transitive packages under the licenses recorded in `package-lock.json`; top-level license files remain available in installed package directories. Contact the project owner before redistribution if a downstream dependency's notice obligations are unclear.
