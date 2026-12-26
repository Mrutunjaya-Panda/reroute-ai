# Owner verification window — PENDING

Owner only, after approval. Use existing free resources and synthetic live inputs. No new tenants, unapproved writes or quota exhaustion; stop on 429, isolation failure or leaks. Configure privately. Never share secrets, cookies, identifiers, PII, raw logs or payloads. Record only sanitized outcomes, UTC times and counts, including failures.

## Run A — deployed demo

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

Use disposable local `rerouteTest` storage only. Replay official 300 deterministic-only, with gold isolated until scoring and zero official turns to Gemini. Never print, share or commit private paths or records. Write aggregate-only output under ignored `local-evaluation/`. Separately run optional hybrid on independently authored sanitized public fixtures only with owner-private key or record N/A.

Rollback: stop affected processes, disable temporary flags, restore last safe configuration, revoke exposed credentials and retain reconciliation evidence. Remove disposable local test storage and close sessions.

| Run | Result | Sanitized observations / decision |
| --- | --- | --- |
| A | PENDING | |
| B | PENDING | |
| C | PENDING | |
| D | PENDING | |
