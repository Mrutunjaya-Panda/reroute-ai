# Owner verification window — PENDING

Owner only, after approval. Use existing free resources and synthetic live inputs. No new tenants, unapproved writes or quota exhaustion; stop on 429, isolation failure or leaks. Configure privately. Never share secrets, cookies, identifiers, PII, raw logs or payloads. Record only sanitized outcomes, UTC times and counts, including failures.

## Run A — deployed demo

**Restricted Stage A only — 2026-12-26, checks started 12:41:50 UTC.** Owner reported Render Live at `7225ae7`, landing page loaded, deployment duration 39.5 s (not cold-start latency). TMS, demo, evaluator, browser auth and owner smoke disabled. HTTPS checks at the service URL below:

| Request | Observation |
| --- | --- |
| GET `/health`, `/ready` | 200 JSON `ok`, 200 JSON `ready`. Readiness checks MongoDB connection state and ping, not write privileges. |
| GET `/`, `/chat`, `/ops` | 200 HTML with SPA root; no functional chat or sign-in claim. |
| GET `/assets/index-DEK5OghF.js`, `/assets/index-C2K8Or-x.css` | 200 nonempty JavaScript and CSS with matching content types. |
| GET `/api/chat/session`, `/api/ops/session`; OPTIONS `/api/eval/conversations` | 404 JSON for each, consistent with disabled routes. No evaluator POST performed. |

### Minimum owner-only evaluator deployment

This is the smallest deployment for the organizer evaluator contract. It keeps browser/demo/ops and owner smoke disabled; evaluator calls carry their own sandbox key and remain isolated in deterministic `official` mode (no Gemini egress).

1. In Render, temporarily turn **Auto-Deploy off** so the environment update and push do not create duplicate deployments. Keep the existing free web service, Atlas namespace and public URL.
2. From the repository root, confirm your local `main` is the intended revision and push it with your own credentials. Do not push from this AI session.
3. In Render's environment settings, set `TMS_ENABLED` to `true`, `TMS_DEMO_ENABLED` to `false`, `EVAL_ROUTES_ENABLED` to `true`, `BROWSER_AUTH_ENABLED` to `false`, and `OWNER_SMOKE_ENABLED` to `false`. Supply `MONGODB_URI` privately (existing Atlas namespace).
4. Supply `TMS_ENCRYPTION_KEY` and `TMS_FINGERPRINT_KEY` from the owner's private secret store as the existing valid pair for that namespace. If Render does not already carry a valid pair, use only the existing valid pair from the ignored local `.env.smoke`, and only when that namespace has no prior encrypted records; never mix old/new keys or copy the whole file. Leave `DEMO_TMS_API_KEY`, `GEMINI_API_KEY`, `BROWSER_SESSION_SECRET`, `DEMO_OPERATOR_USER`, `DEMO_OPERATOR_PASS_HASH`, `PRIVATE_OPERATOR_USER`, `PRIVATE_OPERATOR_PASS_HASH` and `PRIVATE_TENANT_ACL` unset.
5. Trigger **one** manual deploy of the pushed `main` revision, wait for Render Live, and record the deployed commit and elapsed deployment time. Re-enable Auto-Deploy only if you want later pushes to deploy automatically.

After Live, run these unauthenticated, non-mutating probes with `curl.exe` (or equivalent); they must not contain real credentials or PII:

```powershell
curl.exe -sS https://reroute-ai-2jxn.onrender.com/health
curl.exe -sS https://reroute-ai-2jxn.onrender.com/ready
curl.exe -sS -o NUL -w "%{http_code}`n" https://reroute-ai-2jxn.onrender.com/
curl.exe -sS -i -X POST https://reroute-ai-2jxn.onrender.com/api/eval/conversations -H "Content-Type: application/json" -d "{}"
curl.exe -sS -i -X POST https://reroute-ai-2jxn.onrender.com/api/eval/conversations/not-a-uuid/messages -H "Content-Type: application/json" -d "{\"text\":\"hi\"}"
curl.exe -sS -i https://reroute-ai-2jxn.onrender.com/api/chat/session
curl.exe -sS -i https://reroute-ai-2jxn.onrender.com/api/ops/session
```

Expected: `/health` returns `200` with `ok`; `/ready` returns `200` with `ready`; `/` returns `200`; both evaluator POST probes return `400` `INVALID_REQUEST` (mounted and strict validation), while `/api/chat/session` and `/api/ops/session` return `404` because those features are disabled. Record only status codes, counts and UTC times. Only after these pass should the owner run an authorized evaluator smoke with an existing sandbox key, privately, and record response shape/status without raw keys or payloads.

Full Run A remains pending public sandbox authorization. The broader configuration below is for the authorized stage only; omit all three private operator settings together when there is no authorized private tenant.

Use `Mrutunjaya-Panda/reroute-ai`, https://reroute-ai-2jxn.onrender.com and clean dedicated Atlas namespace A (`MONGODB_URI`). Enable `BROWSER_AUTH_ENABLED`, `TMS_ENABLED`, `TMS_DEMO_ENABLED`; configure `BROWSER_SESSION_SECRET`, `DEMO_OPERATOR_USER`, `DEMO_OPERATOR_PASS_HASH`, `PRIVATE_OPERATOR_USER`, `PRIVATE_OPERATOR_PASS_HASH`, `PRIVATE_TENANT_ACL`, existing authorized `DEMO_TMS_API_KEY`, `TMS_ENCRYPTION_KEY`, `TMS_FINGERPRINT_KEY`. Set `EVAL_ROUTES_ENABLED=true`, free-tier `GEMINI_API_KEY` and `GEMINI_MODEL`, owner smoke off.

- Check `/health`, `/ready`; incognito `/`, `/chat`, `/ops` on mobile and desktop. Note available inventory (replenishment off), gaps across five reasons and en/hinglish/hi/ta. Review native scripts visually (B3), keyboard, zoom and reduced motion.
- Verify two-tab takeover, reply and polling; HttpOnly/Secure/SameSite cookies, missing-CSRF rejection, login throttle and tenant denial. Scan UI, network and logs privately for leaks.
- Smoke evaluator with existing authorized test credentials/key only; note response latency. B2: read-only `GET /v1/pincodes/{pincode}`, no address writes. Rehearse `docs/walkthrough.md`.

## Run B — isolated write

Separate process and clean EMPTY namespace B with browser auth and TMS demo as above. Owner smoke is mutually exclusive with evaluator and Gemini: `EVAL_ROUTES_ENABLED=false`, `GEMINI_API_KEY` blank. Set `OWNER_SMOKE_ENABLED=true`, `OWNER_SMOKE_START` and `OWNER_SMOKE_END` in UTC Z (at most 15 minutes), binding `OWNER_SMOKE_AWB`, `OWNER_SMOKE_DATE`, `OWNER_SMOKE_SLOT` to one authorized synthetic target.

Behind the approved HTTPS proxy run once: `node --env-file=.env.phase4-owner backend/src/server.js`. Authorize exactly one signed and confirmed synthetic reattempt. Independently check sandbox read-back by GET only. Record match, elapsed time, exactly one external effect and absence of late sends or leaks. Stop process at completion or deadline. Never delete the ledger or reuse a dirty store, even after failure. No retries.

## Run C — cold start

Restore A on the existing Render URL. After real idle measure status and elapsed time for `/health`, `/ready`, `/` in order; distinguish first wake from subsequent requests. TMS startup waits for Atlas and runtime. Record timeouts and recovery. Keep the free service accessible through 31 Jan 2027, document wake delays and check availability manually when needed. Optional Cloudflare scheduler disabled, never a correctness dependency or artificial keep-alive.

## Run D — local evaluation

Use disposable local `rerouteTest` storage only. Replay official 300 deterministic-only, with gold isolated until scoring and zero official turns to Gemini. Never print, share or commit private paths or records. Write aggregate-only output under ignored `local-evaluation/`. Separately run optional hybrid on independently authored sanitized public fixtures only with owner-private key or record N/A; the local synthetic comparison is recorded in [phase5-evaluation.md](phase5-evaluation.md).

Rollback: stop affected processes, disable temporary flags, restore last safe configuration, revoke exposed credentials and retain reconciliation evidence. Remove disposable local test storage and close sessions.

| Run | Result | Sanitized observations / decision |
| --- | --- | --- |
| A | PARTIAL | Restricted Stage A checks recorded above. Minimum evaluator-only deployment checklist is ready; full Run A pending public sandbox authorization. |
| B | PENDING | |
| C | PENDING | |
| D | MEASURED (owner aggregate-only) | Deterministic-only local replay: v1 baseline 84/300 outcome/action, 58/461 fields, 35 recovery proxies; v2/v3 55/300 (18.33%), 14/461 (3.04%), 0 proxies, 126 invalidations, 441 missing, 6 wrong fields, 0 safety/privacy violations, 0 model usage. v3 matched v2; all outputs kept local; tracked public summary unchanged. |
