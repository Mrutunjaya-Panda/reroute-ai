---
phase: 3
plan: 2
wave: 1
depends_on: []
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/security/conversationCrypto.js, backend/src/db/conversations.js, backend/test/conversation-store.test.js, backend/test/boundaries.test.js]
must_haves:
  truths:
    - Tenant-scoped conversation and message reads/writes are isolated; global resolve(id) reveals only tenantId for a valid opaque conversation UUID.
    - Conversation payloads, message text and sensitive context are encrypted at rest; raw Mongo documents and errors contain no plaintext PII or secrets.
    - A per-conversation turn lease serializes concurrent turns and survives process restart; tampered envelopes fail closed.
  artifacts: [backend/src/security/conversationCrypto.js, backend/src/db/conversations.js, backend/test/conversation-store.test.js]
  key_links:
    - conversation store uses HKDF-derived AES-256-GCM keys from the TMS encryption key material without exposing derived keys.
    - boundaries.test.js allowlists only db/conversations.js collection use plus the narrow opaque-id resolve projection.
---
# Plan 3.2: Encrypted conversation store and opaque resolution
## Objective
REQ-CONV-01, REQ-CONV-06, REQ-SAFE-02, REQ-EVAL-03. Provide durable encrypted conversation/message persistence and a safe opaque-id tenant resolution seam for later orchestrator and evaluator routes.
## Context
.gsd/SPEC.md §7.4, §9.4, §9.7; .gsd/phases/3/RESEARCH.md Q1.3 and Q5.2; backend/src/security/vault.js; backend/src/db/{jobs,ndr,actions}.js; backend/test/{boundaries,isolation}.test.js. Local disposable Mongo at test support is required; never use production data.
## Tasks
<task type="auto">
<name>Implement conversation crypto and encrypted tenant-scoped store</name>
<files>backend/src/security/conversationCrypto.js, backend/src/db/conversations.js, backend/test/conversation-store.test.js</files>
<action>Create conversationCrypto deriving separate 32-byte encryption and lookup keys with HKDF-SHA256 and fixed domain labels from the 32-byte TMS encryption key. Provide seal/open using AES-256-GCM with 12-byte random nonces and AAD binding tenantId, opaque conversationId, record type and sequence; provide keyed lookup digests for awb/ndr matching; reject malformed envelopes/tamper/wrong key with generic errors and never log keys. Create db/conversations.js with collections conversations and conversationMessages, indexes for unique conversationId, unique (tenantId, awbHash, ndrHash), and unique (tenantId, conversationId, seq). All tenant data calls derive tenantId through tenantFor(scope,'conversation/...') and start filters with { tenantId, ... }. Store awb, ndrId, reason, language, brand, context and full state/messages only inside encrypted envelopes; plaintext is limited to tenantId, opaque UUID conversationId, HMAC lookup tokens, lifecycle flags (active/suppressed/takeover), timestamps, sequence counters and turn lease fields. Expose scoped ensureIndexes/create/findActive/load/saveState/appendMessage/readMessages/acquireTurn/releaseTurn/markSuppressed/markTakeover plus a global resolve(conversationId) that returns only { tenantId } with projection { tenantId: 1 }. Acquire turn atomically with lease expiry so concurrent callers wait/retry and a live lease cannot be stolen. Tests must scan raw Mongo documents for sentinel awb/utterance/name/address/PIN absence, prove cross-tenant denial, tamper failure, restart persistence, concurrent lease exclusion and sole-tenantId resolve output.
Steps: 1. Add crypto helpers/tests. 2. Add store/indexes/methods. 3. Add leakage, isolation, lease and restart tests.
AVOID: storing raw message text/context on plaintext fields or returning encrypted payloads through resolve because DB scans and evaluator isolation tests assert no PII/tenant escape.
USE: scoped filters and encrypted envelopes because Phase 2/3 privacy and tenant boundaries require defense at the repository, not only routes.</action>
<verify>npm test -w backend -- conversation-store.test.js</verify>
<done>Store tests pass: raw documents contain no sensitive sentinels, foreign scopes fail, tamper/restart/lease cases behave, and resolve returns only tenantId.</done>
</task>
<task type="auto">
<name>Document narrow collection and opaque-resolution allowlists</name>
<files>backend/test/boundaries.test.js</files>
<action>Extend the collection allowlist to include db/conversations.js. Add a narrowly scoped exception for the global resolve lookup only when the conversations collection filter is exactly { conversationId } and the projection is { tenantId: 1 }; no other unscoped read is permitted. Add regression samples proving broad/unprojected conversation collection lookups still fail and that the allowlist does not admit other src files. Run the boundary suite after the store exists.
Steps: 1. Update allowlist and exception. 2. Add positive/negative audit samples. 3. Run boundaries and store suites.
AVOID: an allowlist that exempts the whole db directory or drops projection checks because tenant isolation regressions must remain detectable.
USE: the narrowest call-shape exception alongside scoped { tenantId, ... } filters because resolve is the only intentional cross-tenant lookup.</action>
<verify>npm test -w backend -- conversation-store.test.js boundaries.test.js</verify>
<done>Boundary audit passes with only db/conversations.js added and the opaque projection-only resolve exception; negative samples still fail.</done>
</task>
## Must-Haves
- [ ] AC1/AC5: encrypted durable state/messages survive restart and suppression/takeover state is stored internally.
- [ ] AC10/AC14: opaque resolution leaks only tenantId and raw DB documents do not contain plaintext sensitive data.
## Success Criteria
- [ ] Store and boundary suites pass with local disposable Mongo; no raw PII or keys are written to tracked artifacts.
