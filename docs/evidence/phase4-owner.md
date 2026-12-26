# Phase 4 Owner-Only Live Sandbox Smoke — PENDING

- **Status:** PENDING. The smoke is consolidated into [Phase 5 Run B](phase5-owner.md). Record results there only. The historical checklist below is not a second authorization; browser coverage belongs to Run A.
- **Carried to:** Phase 5 final end-to-end deployment verification (per owner decision on 2026-12-25).
- **Why it cannot be self-certified:** It requires the owner's private configuration and existing authorized live sandbox resources. Offline loopback/browser evidence proves the code paths but is not a live external write or HTTPS proxy check.

## Minimum owner procedure

Use only existing authorized sandbox resources. Never put credentials, tenant IDs, raw AWBs, API keys or connection strings in docs, chat, logs, screenshots or command output. Do not run this against production data or create new tenants/shipments outside the approved sandbox.

1. Privately create a clean isolated MongoDB database/namespace on the existing authorized cluster (no existing work), and an ignored private env file (for example `.env.phase4-owner`) with:
   - Existing valid `MONGODB_URI` for that clean isolated namespace.
   - `TMS_ENABLED=true`, `TMS_DEMO_ENABLED=true`, existing authorized demo TMS key and existing encryption/fingerprint keys.
   - `BROWSER_AUTH_ENABLED=true`, a new random `BROWSER_SESSION_SECRET` (>=32 chars, not reused from TMS/Gemini), private `DEMO_OPERATOR_USER`/`DEMO_OPERATOR_PASS_HASH`, distinct `PRIVATE_OPERATOR_USER`/`PRIVATE_OPERATOR_PASS_HASH` and optional `PRIVATE_TENANT_ACL` for existing authorized non-demo tenants.
   - `EVAL_ROUTES_ENABLED=` and `GEMINI_API_KEY=` blank.
   - `OWNER_SMOKE_ENABLED=true`, `OWNER_SMOKE_START`/`OWNER_SMOKE_END` as UTC `...Z` timestamps spanning at most 15 minutes, `OWNER_SMOKE_AWB`, `OWNER_SMOKE_DATE` (today through +3 days IST, excluding Sunday), `OWNER_SMOKE_SLOT` (`morning`, `afternoon` or `evening`) for one pre-approved eligible synthetic shipment.
   - `NODE_ENV=production`, `TRUST_PROXY_HOPS=1`, and proxy-facing `HOST`/`PORT`.

2. From the repository root, start the bounded app with one command behind the owner-approved HTTPS proxy:
   ```powershell
   node --env-file=.env.phase4-owner backend/src/server.js
   ```
   Stop the process after the window. The `liveGuard` fence permits at most one reserved synthetic reattempt POST for the bound target/window, allows read-only GET reconciliation, and blocks replenishment, unrelated mutations, automated retries and model egress. Never delete the `ownerSmoke` ledger or reuse a dirty store to repeat a run.

3. In an incognito window through HTTPS:
   - Check `/chat` five reasons and native scripts at mobile/desktop, keyboard navigation, reduced motion and 200% zoom.
   - Sign in to `/ops`; confirm `HttpOnly`, `Secure`, `SameSite` cookies, missing-CSRF rejection, login throttling and server-side tenant denial.
   - Keep `/chat` open and use a second `/ops` tab to take over and send one reply; confirm the customer sees it and polling/focus refresh works (active/queue/metrics updates).
   - Complete exactly one synthetic confirmed reattempt through `/chat`; compare the `/ops` timeline with an independent read-only sandbox read-back (not the app's own view). Confirm elapsed time, exactly one external effect, no late sends after the window, and no credential/PII leaks.

4. Record only sanitized results in the table below, then stop the process and remove only the private env file and dedicated smoke namespace if desired. Do not weaken normal policy, quotas or STOP obligations.

## Owner-recorded result (pending)

| Field | Sanitized observation |
|---|---|
| Owner / date-time UTC and IST | Pending |
| Approved HTTPS target and proxy | Pending |
| Five reasons/languages, keyboard/zoom/reduced motion | Pending |
| Cookie flags, CSRF, throttle, tenant denial | Pending |
| Two-tab takeover/reply and live refresh | Pending |
| One confirmed reattempt; elapsed time; effect count; read-back match | Pending |
| No late sends after window; leaks checked | Pending |
| Owner decision / rollback | Pending |
