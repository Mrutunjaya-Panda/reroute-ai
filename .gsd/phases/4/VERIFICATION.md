---
phase: 4
verified_at: '2026-12-25 16:24 +05:30'
revision: 9700d5e
verdict: FAIL
status: gaps_found
is_re_verification: false
pass_count: 0
total_count: 12
gaps:
  - {truth: 'Authenticated scoped surfaces', status: failed, reason: 'Public evaluation and process-local auth', plan: 19}
  - {truth: 'Owned customer recovery', status: failed, reason: 'No runtime binding or safe pool lifecycle', plan: 20}
  - {truth: 'Live operations and measurements', status: failed, reason: 'Unavailable takeover and placeholder data', plan: 21}
  - {truth: 'Independent acceptance', status: failed, reason: 'Browser, safety and owner evidence absent', plan: 22}
---
# Phase 4 verification — FAIL

**0/12 roadmap criteria, 0/20 requirements, 0/42 original tasks fully verified.** All 18 original plans affected. Task breakdown: 17 partial, 23 missing, 2 gates blocked/deferred. This is not a test-suite failure count. No authorization to progress. No P1 waiver assumed.

## Evidence and scope

- Inventory before this report: `git rev-parse --short HEAD` → `9700d5e`; `git status --short -- backend/src frontend/src backend/test docs .gsd/phases/4` → empty. Phase folder contained 1–18-PLAN.md and UI-SPEC.md only; `<name>` count 42. No summaries or previous verification. `git diff --name-only 9080285 HEAD` → 19 files across two implementation commits; only `browserAuth.test.js` and `demoPool.test.js` added as tests, no runtime, docs or engine changes. Counts exclude new gap plans.
- **A — targeted local API probe** (`node --input-type=module -e`, Supertest agent around actual `createApp`, synthetic enabled config, two generated test profiles, empty private ACL accepted, inert logger/readiness, no upstream runtime). Checked absence of default lab JSON before probe. Used same-session bootstrap token for valid mutations. Actual outputs, repeated rows condensed:

```text
ops/evaluation 200                 [anonymous]
ops/overview 401
chat/session 200
chat/start 503 CHAT_UNAVAILABLE    [5/5 official reason codes]
ops/login 500 INTERNAL_ERROR       [empty CSRF header]
ops/session 200
ops/login 200 DEMO_OPERATOR
overview 200 { activeConversations: 0, pendingActions: 0, verifiedActions: 0, demoPoolAvailable: 0 }
conversations 200 { conversations: [] }
ops/conversations/synthetic/takeover 503 OPS_UNAVAILABLE
ops/logout 200 ok
ops/overview 401
ops/session 200
ops/login 200 PRIVATE_OPERATOR
```

  Private profile produced the same overview, list, takeover, logout and subsequent denial. Invalid CSRF was rejected, not bypassed; integrated error handling loses 403. The isolated auth test does not mount this handler or perform successful rotation. This probe is not deployment proof.
- **B — production wiring** `git grep -n -E 'return Object.freeze|conversation|handlers|reminder|handoff' HEAD -- backend/src/runtime* backend/src/server.js` → runtime.js:82 reminder handler, :83 `handoff: async () => ({ status: 'completed' })`, :112 `convStore.resolve(conversationId)`, :149–151 `conversation: Object.freeze({ start: conversationStart, message: conversationMessage }), stop`. No `chat` or `ops` capability; thus A exercises actual missing-capability paths. `git grep` for demoPool found only repository/allocator, no composition. App.js:41–48 mounts browser routes regardless of enablement, lab before ops guard. `routes/lab.js` returns arbitrary parsed JSON or fixed 300/499 summary. Public access demonstrated, **not** a claim of observed PII disclosure.
- **C — bounded claims** targeted `node --input-type=module -e` through test/support/mongo.js `withMongo` → `Disposable rerouteTest unavailable; see docs/test-storage.md`. No real Mongo concurrency result. Separate in-memory interleaving probe of actual `createDemoPool().scoped().claim`: fake collection's async count returns current n, atomic update returns distinct incremented n; 20 parallel owner calls → `simulated simultaneous counts; cap 2; claimed 20`. Illustrates non-atomic count/check separate from update, not duplicate shipment proof. Existing test only 5 requests/2 rows below default cap, stub tenantFor.
- **D — artifacts** `git ls-files e2e playwright.config.js backend/src/browser backend/src/demo docs/evidence/phase4* backend/eval/public-summary.json backend/test/*Auth* backend/test/*Pool*` → `backend/src/demo/allocation.js`, `backend/test/browserAuth.test.js`, `backend/test/demoPool.test.js` only. Root package has no test:e2e. Source inspections below via `Get-Content` on backend/src and frontend/src (UI paths under pages/). No UI rendering inferred from JSX. No full regression/build, deployment, external calls, secret inspection or owner exercise; consolidated gate reserved for after fixes.

## Original task matrix

P = partial implementation, M = required functionality/proof missing, B = gated/not run. None meets its full done condition. IDs are original plan.task ordinals.

|ID|State|Evidence / unmet condition|
|---|---|---|
|1.1|P|config/browser.js pins defaults but accepts empty ACL, arbitrary nonempty hash strings, one shared signing secret; no pool/abuse validation.|
|1.2|P|security/browser.js path cookies and csrf-sync, neither session supplies store despite dependency; no origin guard or proxy/expiry proof; A 500.|
|1.3|P|A login/logout; regenerate present, failures in local Map, no trusted tenant binding or multi-instance throttle.|
|2.1|P|db/demoPool.js upsert skips optedOut only beyond required identifiers; no eligible sync/unsafe history screening or five-bucket proof.|
|2.2|P|C; generation and atomic row claim, but completion lacks owner, no expiry, reconciliation, retirement or safe release.|
|3.1|M|db/conversations.js active lookup tenant+awbHash+ndrHash; resolve by ID only, no source/generation or browser revision.|
|3.2|P|Existing orchestrator.js:306–354 checks takeover; append update keyed tenant+conversation only; no final send fence, B handoff no-op.|
|3.3|M|orchestrator.js:93 short-circuits takeover; no owner-bound continuing reply service.|
|4.1|M|D no replenish.js, reservation, verified creation or crash proof.|
|4.2|M|No jobs/demo.js or runtime expiry/replenishment scheduling and quota checks.|
|5.1|M|D; routes/chat.js accepts client serviceabilityEvidence and addressDraft records, forwards text without synthetic guard; no role DTOs.|
|5.2|M|No db/operations.js; routes/ops.js list fallback [], no detail/filter/badge projection.|
|5.3|M|No persisted sync/scheduler health projection or reader; runner unchanged.|
|6.1|M|D no Chromium harness, production SPA/API fallback untested here.|
|6.2|P|App.jsx history navigation and Landing.jsx buttons exist; Open /chat and Open /ops differ from specified CTAs, unproven zero-leak claim, no viewport proof.|
|7.1|M|B; no demo registration→pool→shared engine binding or functional handoff.|
|7.2|P|app.js separates evaluator route, but mounts ungated lab and disabled browser chains; A.|
|8.1|M|No db/metrics.js or deduplicated scoped cohort; A zeros.|
|8.2|M|No browser metrics service, fixture math, window or N/A handling.|
|9.1|P|Ops.jsx fetches and renders lab outside auth, logout retains protected state.|
|9.2|M|api.js single fetch; mount-only reads, no polling, revision checks or stale cancellation.|
|10.1|P|routes/chat.js hashes owner on start only, no limits, restart drops ID without exclusion; A 503.|
|10.2|P|POST schema exists but no owner/generation forwarded or dispatch service; GET falls back to empty history.|
|10.3|P|Ops checks authenticated flag, passes neither role nor tenant to capabilities, no reply route; A.|
|11.1|P|Chat.jsx five matching codes and bootstrap, immediate Start Over without confirmation/warning; A all starts unavailable.|
|11.2|P|Optimistic bubbles and fixed chips only; no timestamps, polling, operator or evidence states, brand/locale or PIN UX.|
|12.1|P|Ops.jsx list displays ID/reason, no deadline, overdue, filters or responsive selection handling.|
|12.2|M|Fixed takeover string, no inbox, reply composer, timeline or worker evidence.|
|12.3|M|Overview maps raw counters, no analytical metrics.|
|13.1|M|D no judge journey or synthetic effect proof.|
|13.2|M|D no two-tab 3s/10s measurements or late-send proof.|
|13.3|M|No platformSecurity.test.js / isolation.spec.js or positive-control leakage evidence.|
|14.1|M|ai/usage.js unchanged, no db/usage.js or persistent scoped attempt accounting.|
|14.2|M|No configurable price/FX, per-action estimate, cost tests or assumptions UI.|
|15.1|P|A+B lab public, unvalidated passthrough or fabricated fallback instead of strict aggregate.|
|15.2|P|Ops.jsx shows three fields with zero defaults and limitations, no measured comparison/breakdowns.|
|16.1|M|D no phase screenshots, keyboard, contrast or native-script evidence.|
|16.2|B|No phase4-regression.md; consolidated gate deliberately deferred.|
|17.1|M|No demo/liveGuard.js, liveGuard.test.js or restart-safe one-attempt proof.|
|17.2|B|No phase4-owner.md; owner-only proxy, review, authorization and read-back remain paused.|
|18.1|M|No phase4-platform.md or phase setup/runbook update in diff.|
|18.2|M|No phase4-index.md, distinct proof links or phase AI log update.|

## Requirements and roadmap

All rows **FAIL** for acceptance; IDs omit REQ-. R1–R12 follow ROADMAP.md:253–264 in order. Evidence references original tasks above, not merely planned files.

|Requirement|Roadmap|Decisive gap (task)|
|---|---|---|
|AUTH-01|R2|Memory sessions/throttle, no proxy or absolute-expiry proof (1.1–3)|
|AUTH-02|R1,R2|No server ACL enforcement, anonymous lab (7.2,10.3)|
|AUTH-06|R2,R6|CSRF error mapping, no distributed/public limits (1.2–3,10.1)|
|CHAT-01|R3|No owned end-to-end session history or isolation proof (3.1,10.1–2)|
|CHAT-02|R4|Five starts unavailable; no exhaustion recovery proof (11.1)|
|CHAT-03|R5|Non-atomic cap, incomplete lifecycle and no replenishment (2,4)|
|CHAT-04|R11|No truthful live transcript/status or screen proof (11.2,16.1)|
|CHAT-05|R6|Missing synthetic warning/validation, unbounded starts (5.1,10.1,11.1)|
|CHAT-06|R7|No adapter path or independent external proof (7.1,10.2,17)|
|OPS-01|R1|Lab accessible before login, no incognito navigation proof (6.2,9.1)|
|OPS-02|R8|No deadline sort/filters (5.2,12.1)|
|OPS-03|R8|Takeover unavailable, no ongoing messaging (3.2–3,12.2)|
|OPS-04|R8|No live refresh or timing evidence (9.2,13.2)|
|OPS-05|R9|No timeline, evidence badge or job health (5.2–3,12.2)|
|OPS-06|R10|Anonymous unvalidated report and fallback (15)|
|ANA-01|R10|No denominators, windows, SLA or proxy separation (8,12.3)|
|ANA-02|R10|No measured usage/paid-equivalent costs (14)|
|SAFE-05|R12|Unsafe report boundary, no zero-violation evidence (5.1,13.3,15.1)|
|EVAL-05|R12|Missing browser and integrated boundary coverage (13,16)|
|ENG-05|R11|No reviewed viewport, keyboard or script captures (16.1)|

Cross-phase GTH-02 UI respect also unproven; not a 21st requirement. Required automated and manual evidence (roadmap 266–281) remains open. No deployment or live approval inferred.

## Gap closure required

19: secure boundary (R1–2,12); 20: pool, engine and chat (R3–7); 21: console, metrics and report (R8–10); 22: UX, evidence and owner gate (R1–12, especially R11–12). Preserve original task checks and UI-SPEC. Next after approval: `/execute 4 --gaps-only` sequentially, then fresh `/verify 4`. Stop at owner checkpoint.
