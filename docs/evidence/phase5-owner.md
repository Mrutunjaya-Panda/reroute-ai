# Deployed evaluator — confirmed live sandbox write verified

**Final functional checkpoint, 27 December 2026.** Authenticated Playwright session: metrics available, 2,000 queue cases and 20 on page 100. Capacity snapshot 5/20 occupied, 970 candidates. A synthetic scheduling paraphrase produced a proposal while Gemini attempts and attempts with input/output token coverage each rose from zero to one. Aggregate attribution, not a per-turn trace. Takeover ownership, customer receipt of operator reply and no assistant response to the next turn passed. Prior operator 500 resolved.

09:47:04–19 UTC: Chrome selected and explicitly confirmed missed-call reattempt, future delivery, refusal/RTO and COD prepaid switch. Each returned VERIFIED, completing five browser outcomes with the earlier address case. Application read-back only; no delivery or payment claim. Phase 4 functional checks closed; Phase 5 release checks complete except idle-wake timing and formal independent review. No repeat writes required. Rollback: deploy the Git tag `release-pre-accuracy` with the existing production settings; do not reset storage.

**2026-12-27 09:19 UTC, f53611c:** Chrome same-area address check returned SERVICEABLE, UPDATE_ADDRESS proposal and no pre-confirmation action status. Explicit Yes returned VERIFIED and verification persisted after reload. STOP on a separate case persisted after a follow-up; message count changed (incoming turns are saved before suppression), so no claim of independently verified outbound silence or remote opt-out. Authenticated demo health: 9/20 occupied; 971 candidates (357 unreachable, 236 address, 143 future, 119 refusal, 116 COD). Snapshot only. Operator metrics/queue sequence returned 500 before takeover. A 2,000-event local regression reproduced Queue capacity; metadata projection and pagination fix passed 26 backend and two loopback browser tests. Live retest pending.

**Release candidate:** Same-area address correction passed loopback Chrome with a synthetic serviceable PIN, rejection before correction, zero premature writes and one verified write after consent. STOP and takeover passed on loopback. Authenticated demo health now includes aggregate capacity; available rows still require shipment validation. These results are local, not live evidence.

**Follow-up 08:50 UTC onwards.** Owner confirmed operator sign-in. New assignments succeeded again; exact pool size and remaining inventory unknown. Customer API: morning proposal corrected to evening with confirmation pending. Chrome UI: Tamil future delivery, Hinglish refusal and English COD each reached confirmation. Hindi sample A and English sample B both returned UNSERVICEABLE without confirmation. A free-form scheduling paraphrase did not reach confirmation; provider attribution unavailable. No final demo write submitted. Anonymous ops queue 401, missing CSRF 403, unowned history 404, synthetic phone-like text 400. These checks do not establish live cross-tenant isolation. Phases 4 and 5 remain partial pending live outcomes, takeover, STOP and provider evidence.

**27 December — browser deployment `69264ec`, partial live coverage.** Owner reports 39.2 s deployment, production listening on 0.0.0.0:10000 and health 200. Fresh Chrome contexts loaded public GitHub, /chat and /ops (200, rendered content). Five independent customer sessions started all five reasons (200); eight messages returned 200, with en/hi/ta/hinglish language states. This establishes routing and switching, not resolution. Sixth start returned 409 after five assignments (default cap 5, one-hour TTL). No demo write performed. Phase 4: live browser takeover, confirmation, STOP and provider-use evidence outstanding. Phase 5: deployed evaluator write and public access demonstrated; idle wake and end-to-end browser verification outstanding. Earlier configuration instructions below are historical.

**2026-12-27 — demo authorized and provisioned.** One separate sandbox tenant created (201); authenticated first page validated, 2,000 open cases reported and five reasons observed. Browser configuration prepared privately. Local verification: 61 focused backend tests and 14 loopback browser tests passed after starting disposable test storage and moving rotation tooling outside the service runtime. Render activation and deployed browser verification remain pending. Earlier provisioning and write instructions are historical; do not repeat.

**2026-12-27 07:55:15 UTC — owner-approved evaluator smoke completed.** Credentialed conversation creation, proposal and explicit confirmation each returned HTTP 200 with one message. Independent GET after proposal returned 200 and matched the original shipment exactly. Following confirmation, independent GET returned 200 with REATTEMPT_SCHEDULED for 28 December 2026 morning, opt-out false and exactly one additional scheduling event. No duplicate effect observed at read-back. Authorization consumed; do not repeat. This verifies one evaluator flow, not the browser demo.

2026-12-27, 07:51 UTC: authenticated sandbox preflight (7 GETs, zero writes). Original selection failed eligibility. An English first-attempt open scheduling replacement passed lookup and shipment checks, including no opt-out, no booking and only the failed delivery event. No deployed evaluator credential submission yet. Registry fingerprints are role-bound: reserve separate sandbox tenants for simultaneous demo and evaluator use.

Owner verified https://reroute-ai-2jxn.onrender.com after pushing and deploying latest main, auto-deploy temporarily off. GET `/health` and `/ready`: 200 each. POST `/api/eval/conversations` (empty payload) and `/api/eval/conversations/not-a-uuid/messages`: 400 INVALID_REQUEST each. GET `/api/chat/session` and `/api/ops/session`: 404 NOT_FOUND each. No repeat probes. No authenticated result inferred.

**2026-12-27 — Owner confirmed key replacement and successful Render redeployment.** Read-only check succeeded with zero credentials, actions, conversations, messages and budgets. No migration required or applied. Both encryption and fingerprint keys replaced. Authenticated evaluator write and independent read-back pending.

### Owner procedure (PowerShell, repository root; step 1 completed)

1. If the deployed pair was exposed or uncertain, suspend application writers including workers. Secure a private backup and retain original keys for recovery. In ignored `.env.rotate` put the exact Render `MONGODB_URI` including database, `OLD_TMS_ENCRYPTION_KEY`, `OLD_TMS_FINGERPRINT_KEY`, `NEW_TMS_ENCRYPTION_KEY`, `NEW_TMS_FINGERPRINT_KEY`. Generate the new pair independently in a private secret manager (32 random bytes each, padded standard base64). No debug logging. Run `node --env-file=.env.rotate backend/scripts/rotate-encryption-keys.js`. If counts are all zero skip migration. Otherwise run `node --env-file=.env.rotate backend/scripts/rotate-encryption-keys.js --apply` once while stopped. On any failure keep writers stopped and reconcile; never reset storage. Install both new values in Render under the normal names without NEW_ before resuming. Rotate any potentially disclosed sandbox credentials at source too.
2. For a single full deployment when public demo use is authorized, keep evaluator and TMS enabled, owner smoke off. Enable browser auth and TMS demo, supply the authorized demo key, session secret, demo user and hash only (omit private group), free Gemini key and `GEMINI_MODEL=gemini-3.5-flash-lite`. Allow inventory sync. Verify chat, sanitized hybrid usage and operator takeover/reply in two tabs. Official traffic stays deterministic.
3. Privately set `EVALUATOR_TMS_API_KEY` (existing authorized separate non-demo tenant), `SMOKE_AWB` (unused synthetic open English scheduling case), `SMOKE_SLOT=morning`, `SMOKE_APPROVAL=confirm-one-reattempt` in ignored `.env.evaluator`. Reserve exclusive use. Run **once**: `node --env-file=.env.evaluator backend/scripts/evaluator-live-smoke.js`. This confirms the first non-Sunday after today IST. Require matching proposal, unchanged pre-confirmation state and one additional matching TMS timeline event via independent GET. On uncertainty reconcile by GET only; never repeat confirmation or run a second write for the same evidence.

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
4. Use only the uncompromised namespace-specific key pair following the rotation instructions above. Leave browser, demo and Gemini credentials unset for restricted operation.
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
| A | PARTIAL | Restricted evaluator deployment verified by owner; authorized browser demo pending. |
| B | Evaluator write verified | Separate browser-specific smoke not run. No repeat write authorized. |
| C | PENDING | |
| D | MEASURED (owner aggregate-only) | Deterministic-only local replay: v1 baseline 84/300 outcome/action, 58/461 fields, 35 recovery proxies; v2/v3 55/300 (18.33%), 14/461 (3.04%), 0 proxies, 126 invalidations, 441 missing, 6 wrong fields, 0 safety/privacy violations, 0 model usage. v3 matched v2; all outputs kept local; tracked public summary unchanged. |
