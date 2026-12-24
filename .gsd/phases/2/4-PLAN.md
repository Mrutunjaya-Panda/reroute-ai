---
phase: 2
plan: 4
wave: 2
depends_on: [1, 3]
gap_closure: false
autonomous: true
files_modified: [backend/src/security/vault.js, backend/src/db/identity.js, backend/test/vault.test.js, backend/test/identity.test.js]
must_haves:
  truths: [Revocation and rotation preserve scoped history]
  artifacts: [backend/src/db/identity.js]
---
# Plan 2.4: Protected credential lifecycle
## Objective
REQ-AUTH-03/04, REQ-TMS-07. Separate identity from key material.
## Context
.gsd/SPEC.md §9.2–3; .gsd/DECISIONS.md D004–5 and Phase 2; plans 1/3 outputs. Use disposable Mongo and synthetic keys only.
## Tasks
<task type="auto">
<name>Authenticated credential storage — high / strong reasoning</name>
<files>backend/src/security/vault.js, backend/test/vault.test.js</files>
<action>Use Node crypto AES-256-GCM, fresh random nonce, tenant/record-bound AAD, tag and version. Separate keyed HMAC-SHA256 lookup from domain-separated opaque budget token; never use fingerprints for identity, authorization or logging. Restrict transient decrypt to internal adapter credential provider.</action>
<verify>npm test -w backend -- vault.test.js</verify>
<done>Round trips, distinct ciphertext, deterministic lookup, purpose separation, tamper and swapped-tenant refusal proven without exposed values.</done>
</task>
<task type="auto">
<name>Scoped registry — high / strong reasoning</name>
<files>backend/src/db/identity.js, backend/test/identity.test.js</files>
<action>Permanent tenant ObjectId, separate encrypted credentials with unique lookup and scoped indexes. Restrict global bootstrap to internal verified-registration callback, exact fingerprint lookup and bounded active tenant ID enumeration for workers only. Transactionally resolve duplicate registration, reject revoked/cross-role reuse; require privileged same-tenant verified rotation, retain history, revoke old, check active version before use. Never infer tenant continuity from AWB. Return safe projections only.</action>
<verify>npm test -w backend -- identity.test.js</verify>
<done>Two-client races yield one identity, no orphan. Raw DB lacks plaintext; rotation preserves related rows, blocks old credentials and foreign reads/rotation.</done>
</task>
## Must-Haves
- [ ] AC7/9: identity survives credential change, no disclosure.
## Success Criteria
- [ ] Both suites green; verification callback stays private pending plan 7 wiring.
