---
phase: 1
plan: 8
completed_at: 2026-12-24
---

# Plan 1.8 — Deployment evidence

All three plan validators passed. Independent Phase 1 verification remains pending.

1. **Provisioning** (`3cf6368`): `docs/evidence/phase1-provisioning.md` records one free Singapore Render Blueprint service, Node.js 22.23.1 and Atlas M0. The owner confirmed the successful build version and restored connectivity through the outbound allowlist.
2. **Owner-approved smoke** (`6620852`): `docs/evidence/phase1-deployment.md` and `phase1-landing.png` passed the smoke-row, GAP and PNG validator. Incognito assets loaded, unknown API requests returned JSON 404 even for HTML Accept, and the owner confirmed sanitized structured logs. The missing favicon was accepted.
3. **Documentation:** `README.md` and `docs/AI_USAGE_LOG.md` passed the evidence, links, cold-start record and PNG validator. The manual build instructions now match the Blueprint's inclusion of Vite build dependencies.

## Architecture and limitations

One Express process serves the built React frontend and API. `/health` checks process liveness; `/ready` also checks Atlas connectivity. Both returned 200 in initial smoke. Neither proves continuous availability.

After 960.070 s of client inactivity, `/health` returned HTML 502 in 632.176 ms and later another 502. Render showed `npm start` around 13:35:11 UTC. Recovery included `/ready` 200 after 23.436 s to headers and `/health` 200. Probe origin, service sleep and failure cause remain unknown. The owner accepted the planned GAP fallback, not a cold-start estimate. A future measurement needs verified inactivity and correlated sleep/wake events.

No plan deviations. Sessions and full `REQ-ENG-06` coverage remain out of scope. Next: `/verify 1` independently; no push or phase advancement.
