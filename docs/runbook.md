# ReRoute AI Operations Runbook

The optional Cloudflare scheduler is not deployed and is never a correctness dependency or artificial keep-alive.

Operational procedures for the implemented ReRoute AI service (Phases 1–4). Phase 4 offline gates are documented in [docs/evidence/phase4-index.md](evidence/phase4-index.md); the owner-only live sandbox smoke is **PENDING** in [docs/evidence/phase4-owner.md](evidence/phase4-owner.md) and must not be marked complete by automation.

## 1. Safe baseline

- Node.js **22.23.1**; npm workspaces `backend` and `frontend`.
- All feature flags default blank/disabled in `.env.example`. Keep `EVAL_ROUTES_ENABLED` and `OWNER_SMOKE_ENABLED` off unless explicitly required.
- Never read, print, log or commit `.env*` secrets. Only `.env.example` is trackable. Use synthetic data and placeholders in shell history, tickets and screenshots.
- The owner provisions MongoDB Atlas, Render, the authorized demo TMS tenant key, operator credentials/hashes and any private ACL values. Demo judge credentials are delivered out of band for the isolated demo tenant only.
- `TMS_HOST`, `TMS_BASE_URL` and `TMS_URL` are rejected: the TMS adapter uses the fixed approved host. Do not add alternate hosts.

## 2. Build, test and deploy checks

From the repository root (PowerShell 5.1: run one command per invocation):

```powershell
npm run build
npm test --workspace backend
node node_modules/@playwright/test/cli.js test
```

- Build: Vite production bundle in `frontend/dist` (gitignored).
- Backend tests require the disposable local replica set in [test-storage.md](test-storage.md) (`127.0.0.1:37127`, replica set `rerouteTest`). Never point tests at production or shared data.
- Browser tests use the loopback harness on `127.0.0.1:42619` with external requests blocked and synthetic transports; `/fixture/reset` exists only in `e2e/` and never in production `createApp`.
- Use `npm run test:e2e` when a fresh build is desired; avoid rerunning full suites for documentation-only edits. Focused config checks: `npm test --workspace backend -- config.test.js browserAuth.test.js hygiene.test.js`.

Render deployment uses [`render.yaml`](../render.yaml): one free Node service, Singapore, `npm ci --include=dev && npm run build`, `npm start`, health check `/health`, `NODE_VERSION=22.23.1`, `NODE_ENV=production`, `HOST=0.0.0.0`, `TRUST_PROXY_HOPS=1`; `MONGODB_URI` is entered as a secret (`sync: false`). Manual dashboard fallback: create one free web service in Singapore, set the same build/start/health values and env vars, let Render inject `PORT`, and verify the build log uses Node 22.23.1.

After deploy, verify sanitized probes: `/health` 200 `ok`, `/ready` 200 `ready` (503 means DB not ready), `/` HTML in private window, and `/api/unknown` JSON 404 `NOT_FOUND`. Do not use real customer data in smoke checks. Render free-tier cold starts, sleep, shared outbound addresses and Atlas M0 limits are expected constraints; observe and record rather than hide them.

## 3. Enablement order

1. Validate config first (a startup/config error fails without echoing secret values).
2. Set TMS/browser variables in the deployment secret store; keep evaluator and owner smoke disabled during normal operation.
3. Start the server; log output should be sanitized structured JSON. Confirm `/ready`.
4. For browser/ops, sign in as the demo operator and gold-path the two-tab flow described in [phase4-platform.md](phase4-platform.md) using sample data only.
5. Only enable `EVAL_ROUTES_ENABLED=true` when the evaluator contract must be live; it is independent of operator sessions and CSRF but uses its own per-request `tms_api_key` and rejects demo-tenant access.

## 4. Monitoring and health

- `GET /api/ops/health` (authenticated) reports scheduler state (`OK`/`INTERRUPTED`/`UNKNOWN`), last run/success/failure, last completed sync, pending, failed/exhausted, overdue and retrying job counts.
- `GET /health` is process liveness only; `GET /ready` checks MongoDB readiness with a bounded timeout.
- Logs contain allowlisted fields only: no bodies, tokens, cookies, query strings, raw TMS payloads, PII or stacks. If sensitive data appears in logs, treat it as an incident.
- Session cookies `reroute.chat` (24 h, path `/api/chat`) and `reroute.ops` (8 h absolute, path `/api/ops`) are `HttpOnly`, `SameSite=Lax` and `Secure` in production; `reroute.ops` expiry is also enforced server-side on every request.

## 5. Incident and reconciliation procedures

- **TMS errors/rate limits:** confirm budget/lease settings, inspect sanitized worker health/logs and job status. Leave normal 28 total / 14 bulk per 60 s budget and retry bounds intact unless a separately approved config change is made. Do not manually replay uncertain POSTs.
- **Pending/uncertain action:** treat as not verified. Use the single adapter's read-only reconciliation (`GET`/timeline evidence) and the `/ops` case timeline. A write must show verified read-back evidence before claiming success; otherwise keep `PENDING`/`UNCERTAIN`/`REQUIRES_HUMAN` visible.
- **Overdue/stuck jobs:** pending jobs become visible as overdue; check scheduler state, lease holders (30 s leases, generation fencing) and retry counts. After a crash, leases expire and workers recover; exhausted final attempts become terminal records rather than extra dispatches. Never delete pending/uncertain data to force a clean queue.
- **STOP/opt-out:** STOP suppresses future automated actions and retains opt-out state; do not reset the flag or dispatch manual customer messages outside the approved policy. Check that no late automation follows.
- **Demo inventory exhaustion:** replenishment is off by default and not env-configurable. Report unavailable reasons; do not bypass allocation with direct writes. Only an approved change to trusted runtime composition may set `browser.replenish === true`.
- **Credential/session exposure:** rotate the affected secret(s) in the environment. Rotating `BROWSER_SESSION_SECRET` also invalidates chat/ops cookie signatures; invalidate server session records if needed. Preserve sanitized logs and report only non-secret facts.
- **Tenant isolation suspicion:** disable browser auth/evaluator routes by removing the flags and restarting, preserve logs, and verify server-derived tenant binding and ACL configuration. Never rely on UI hiding or add `tenantId` to query/body to "work around" a 403.

## 6. Owner-only live sandbox smoke (pending)

Follow [docs/evidence/phase4-owner.md](evidence/phase4-owner.md). Summary:

- Owner privately creates a clean isolated MongoDB database/namespace on the existing authorized cluster and an ignored `.env.phase4-owner` with existing authorized demo sandbox credentials, browser auth and `OWNER_SMOKE_ENABLED=true`, a UTC window ≤15 minutes, one eligible `OWNER_SMOKE_AWB`/date/slot; `EVAL_ROUTES_ENABLED` and `GEMINI_API_KEY` blank.
- Single command behind the approved HTTPS proxy: `node --env-file=.env.phase4-owner backend/src/server.js`.
- The guard (`liveGuard`) checks an empty isolated store once, reserves one fingerprint-bound ledger entry and allows at most one POST for the bound AWB/date/slot inside the window; GETs are allowed for read-back reconciliation. Replenishment, unrelated writes, automated retries and model egress are blocked. A crash after reservation burns the attempt; never delete the ledger to repeat.
- Perform the incognito five-reason/language, keyboard/zoom/reduced-motion, cookie/CSRF/throttle/tenant-denial, two-tab takeover/reply and single synthetic reattempt check; compare `/ops` timeline with an independent read-only sandbox read-back; verify exactly one effect, elapsed time, no late sends and no leaks.
- Rollback: stop the process after the window, remove only the private env file/dedicated smoke namespace if desired, and record sanitized results. Never weaken normal policies or quotas.

## 7. Recovery and rollback

- Application rollback: redeploy the previous known-good Git commit in Render (or revert the relevant commit locally and push after review). Git history is atomic per conventional commit; avoid force-pushing shared history.
- Config rollback: restore prior env values and restart; browser/evaluator/smoke flags can be blanked to disable routes without code changes. TMS keys must be restored from the owner's private secret store, not copied into files.
- Data cleanup: never delete production, evaluator or audit records to hide failures. Only disposable test databases (`rerouteTest`, random names from the test harness) and a dedicated owner smoke namespace may be dropped.

## 8. GSD state and evidence

Phase specs, roadmaps, plans, summaries and verification reports are tracked under `.gsd/` except session-local `STATE.md`, `JOURNAL.md` and `TODO.md` (gitignored). After each phase boundary, update persistent roadmap/requirements traceability and the local state file, stop and request owner approval; do not start the next phase automatically.
