# Phase 2 — owner-only sandbox checkpoint

No arguments means offline. Never put secrets, identifiers, payloads or screenshots of private consoles in chat, source, logs or command arguments. Use a clean private environment with debug/tracing off. Only the owner may run these commands, from repository root (PowerShell or Bash).

1. Obtain explicit read authorization. Reserve exclusive use of the **existing demo key** through both steps; stop other clients and wait longer than the prior rolling minute and any outstanding cooldown. No tenant creation, other tenant, rate probing, outreach or payment. Independently confirm the target is synthetic, open, not opted out, with no next attempt, and the missing shipment identifier is approved for lookup. If unsure, stop.
2. Privately supply `TMS_ENABLED=true`, `TMS_DEMO_ENABLED=true`, `DEMO_TMS_API_KEY`, independent random 32-byte base64 `TMS_ENCRYPTION_KEY` and `TMS_FINGERPRINT_KEY`, and `SMOKE_MONGODB_URI` for a dedicated durable replica set with access only to `reroute_phase2_smoke`. No application `MONGODB_URI`, host overrides, production/test database or other workers. Use the **same** storage and inputs throughout. Never reset, switch or restore the guard to repeat a run. Treat storage as sensitive.
3. Set private `SMOKE_AWB`, `SMOKE_PIN` (shipment PIN), `SMOKE_MISSING_AWB`, `SMOKE_DATE` (YYYY-MM-DD, IST today through +3, excluding Sunday), `SMOKE_SLOT` (permitted label) and `SMOKE_APPROVAL=read-only`. Run once:

   `node backend/scripts/tms-smoke.js --live-read`

   Require `target-validated`, 5 attempts, 0 posts: list bootstrap, open lookup, matching NDR shipment, valid serviceable PIN and expected shipment 404 NOT_FOUND. Manually review target designation and sanitized outcome before proceeding.
4. Only with separate explicit authorization for **one** reattempt and uninterrupted isolation, change just `SMOKE_APPROVAL` to `confirm-one-reattempt`. Run once:

   `node backend/scripts/tms-smoke.js --live-write`

   Require `verified`, 4 attempts, 1 post: list bootstrap, unchanged baseline, acknowledged reattempt, matching new timeline evidence and shipment state. Privately review logs for leaks, limiter counts, leases, action status and one synthetic effect. Report only date/time zone, category/counts and review attestations. Remove private environment settings afterwards.

The CLI uses synchronous runtime services without the auto-start runner, a fixed-host adapter and the same durable ledger. No retries. Majority-journaled singleton reservations cap a normal session at 9 attempts and one POST across processes and restarts. **Stop on any other result**, interruption, uncertainty, 429 or mismatch. Never rerun, start a drain or infer failure from missing acknowledgement. Preserve the isolated guard and pending work for owner review; missing evidence blocks verification.

### Legacy recovery — closed, do not repeat

`--recover-read` is not a retry for current preflights. It requires explicit owner attestation, the same binding, a four-field legacy `reading` guard reserving five attempts and empty tenant, credential and action collections. A transaction claims recovery once, reserving six read attempts including the prior list attempt. The guard cannot prove that attempt's status or cause; never substitute diagnostic results for it.

The [completed checkpoint](phase2-evidence.md) used **10 smoke attempts** (1 earlier list + 5 reads + 4 write-stage attempts, including the only POST). Two diagnostic GETs and provisioning were separate. No further requests.
