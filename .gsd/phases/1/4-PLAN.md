---
phase: 1
plan: 4
wave: 1
depends_on: []
gap_closure: false
files_modified:
  - docs/discovery.md
  - docs/tms-contract-notes.md
  - docs/AI_USAGE_LOG.md
  - docs/evidence/phase1-docs-review.md
autonomous: false
user_setup:
  - service: manual-docs-review
    why: "A human must confirm the rendered discovery page count and the accuracy and sanitization of the Phase 1 documentation."
    dashboard_config:
      - task: "Open docs/discovery.md in a Markdown renderer or print preview; confirm it fits within 2 pages and record the method and observed result; review docs/tms-contract-notes.md and docs/AI_USAGE_LOG.md for accuracy and privacy; record the outcome in docs/evidence/phase1-docs-review.md using the template in Plan 1.4 Task 3."
        location: "Local Markdown viewer or browser print preview"
must_haves:
  truths:
    - "docs/discovery.md is a concise sanitized discovery baseline covering people, workflow, metrics, scope, exclusions, risks and assumptions with professional roles rather than named personas, business targets labelled as goals, and no raw PII or pilot records."
    - "docs/tms-contract-notes.md captures sanitized fixed-host TMS findings with verified findings separated from Unverified items, and contains no keys, tenant IDs, raw AWBs, customer fields, addresses, payment links or raw payloads."
    - "docs/AI_USAGE_LOG.md contains a dated, truthful, sanitized Phase 1 documentation entry; human review records the observed page count, content quality and sanitization approval in docs/evidence/phase1-docs-review.md using the checkpoint verification command."
  artifacts:
    - "docs/discovery.md exists with the seven required sections and is reviewed as at most 2 rendered or printed pages."
    - "docs/tms-contract-notes.md exists and cites the fixed TMS host and research date 2026-12-24."
    - "docs/AI_USAGE_LOG.md retains prior entries and includes the Phase 1 documentation work entry."
    - "docs/evidence/phase1-docs-review.md contains completed human-recorded page-count, content and sanitization review evidence validated by a runnable verify command."
  key_links:
    - "The discovery baseline documents the five reasons, four languages, 30-minute observable chat-initiation SLA, scheduling and STOP rules, and goals versus measured outcomes for later phases."
    - "TMS notes are grounded in RESEARCH and later linked from README; AI log records the real docs work and pending review state."
---

# Plan 1.4: Discovery Evidence and Sanitized TMS Contract Notes

## Objective

Create the Phase 1 discovery evidence document, a separate sanitized TMS contract notes file, and a truthful Phase 1 entry in the existing AI usage log, then stop for human review of page count, sections, accuracy and privacy.

**Covers:** `REQ-DISC-01`, `REQ-DISC-02`, `REQ-ENG-04`, `REQ-SAFE-01`.

Purpose: The competition's M1 discovery evidence must be short, accurate and sanitized, while TMS findings must be preserved for Phase 2 without exposing sensitive sandbox details. The AI usage log must reflect real work as it happens.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §4.3, §7.1, §7.3, §8.1, §8.2, §9.10, §10.1, §10.2, §12
- `.gsd/DECISIONS.md` — D-003, D-007, D-011 and `## Phase 1 Decisions` (Scope, Constraints)
- `.gsd/REQUIREMENTS.md` — `REQ-DISC-01`, `REQ-DISC-02`, `REQ-SAFE-01`, `REQ-ENG-04`
- `.gsd/ROADMAP.md` — Phase 1 deliverables, acceptance criteria, manual verification and expected evidence
- `.gsd/phases/1/RESEARCH.md` — §1.3 items 7 and 9, §2.9, §4.4
- `.gsd/RESEARCH.md` — §2, §3 and §10.3 (sanitized TMS findings only; read-only)
- `docs/AI_USAGE_LOG.md` — existing entries, privacy boundary and Future Phase Entry Format
- `AGENTS.md` — secrets/PII rules, evidence rules, PowerShell 5.1 discipline

Decisions and tensions applied:
- **Discovery page-count method (resolving RESEARCH tension 9):** do not invent a hidden word-count gate. Keep the document concise, print its word count in the verify output for transparency, and have the human checkpoint confirm rendered or printed length is at most 2 pages using a stated method.
- **TMS notes location (resolving RESEARCH tension 7):** keep TMS notes in the separate tracked file `docs/tms-contract-notes.md` so `docs/discovery.md` stays within 2 pages; source only already-sanitized findings, make no live TMS calls and create no tenants.
- **Scope and baseline:** cover the five NDR reasons, four languages, 30-minute observable chat-initiation SLA, Asia/Kolkata rules, no-Sunday new scheduling, STOP/takeover rules, zero-cost target, no real payments or outbound messaging, explicit exclusions, and 4-week business targets as goals only.
- **REQ-ENG-06 mapping:** do not mark `REQ-ENG-06` complete in documentation; Phase 1 provides only the logging/error foundation.
- Do not read `pilot-data/`, raw prompts, `.env` or any credential; do not edit `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gitignore`.

## Tasks

<task type="auto">
  <name>Create concise sanitized discovery evidence document</name>
  <files>
    docs/discovery.md
  </files>
  <action>
    Create `docs/discovery.md` as a concise, sanitized discovery baseline (target roughly 700 to 900 words) sourced only from the approved planning artifacts.

    Steps:
    1. Start with title `# Discovery Evidence — ReRoute AI`, date `2026-12-24`, and a one-line note that this is a sanitized baseline and business targets are goals, not measured outcomes.
    2. Add exactly these section headings: `## People`, `## Workflow`, `## Metrics`, `## Scope`, `## Exclusions`, `## Risks`, `## Assumptions`.
    3. People: use professional roles only (Head of Last-Mile Operations / operations sponsor, TMS Engineer, NDR Desk Lead, Customer as failed-delivery recipient). State their needs and constraints from SPEC §8.1: desk screen and rescue/cost visibility; polling-first TMS with rate limits, flaky 5xx and idempotency; a 40-person Gurugram desk on spreadsheets; language mix; one reminder then handoff; no spam. Do not use named personas or any customer identifiers.
    4. Workflow: distinguish the current manual desk workflow from the planned product workflow. Cover failed first attempt producing an NDR, spreadsheet/manual contact, then planned polling-first TMS ingestion, the 30-minute observable chat-initiation SLA, reason-specific conversation with explicit confirmation before writes, server-side validation, read-back verification, one reminder after 10 minutes and human handoff after another 10 minutes, takeover cancelling automation, and STOP overriding pending actions. State clearly that no real calls, messages or payments occur in the pilot.
    5. Metrics: include only sanitized aggregate findings from SPEC §8.2 (for example 2,000 NDR events, five reason codes, 300 sample conversations across four languages, 21 silent cases, 11 flagged PIN rejections, and baseline cost/reach context). Define contacted shipments, verified accepted recovery actions versus confirmed delivery outcomes, recovery proxy when downstream delivery evidence is absent, median resolution, 30-minute contact SLA with denominator and observation window, human escalation rate, estimated AI cost versus actual charges, and hypothetical freight savings. State the 4-week business targets (RTO below 24% from 31%, reattempt success above 70%, median resolution under 2 hours, cost below ₹10 per rescue with explanation above ₹10) explicitly as goals, never measured results.
    6. Scope: list the pilot product scope — five reasons (`CUSTOMER_NOT_REACHABLE`, `ADDRESS_ISSUE`, `FUTURE_DELIVERY_REQUESTED`, `CUSTOMER_REFUSED`, `COD_NOT_READY`), four languages (English, Hinglish, Hindi in Devanagari, Tamil native script), customer web chat, operations console, evaluator API, TMS sandbox integration, durable jobs, public demo scoped to an isolated tenant, analytics/evaluation, single Render free service and Atlas M0, zero-cost target. Note that Phase 1 delivers only the foundation and docs; business features arrive in later phases.
    7. Exclusions: no real outbound calls/SMS/WhatsApp, no real payments/refunds/discounts/free-delivery promises, no paid infrastructure or paid AI tier, no new research tenants or runtime tenant creation, no raw pilot data/PII/secrets in prompts/logs/docs/fixtures/commits, no production delivery-outcome claims, no enterprise RBAC/account-management UI, no holiday calendar beyond Sundays, no voice calls (conditional/deferred), and no Phase 1 auth/sessions/TMS client/Gemini/evaluator business endpoints.
    8. Risks: cover PII/secret leakage, TMS rate limiting and flaky 5xx, idempotency original-action-wins behavior without conflict errors, free-tier Render sleep/cold start and Atlas connectivity/quota, evaluator contract ambiguity, permissive sandbox validation, overclaiming business impact, and scope/time pressure. Give a short mitigation for each without claiming any is already verified.
    9. Assumptions: list Asia/Kolkata date logic with UTC timestamps, today through +3 inclusive IST and no-Sunday new scheduling, historical Sunday inputs valid, label-only slots morning/afternoon/evening, 30-minute observable chat-initiation SLA, reminder/handoff 10 and 20 minutes with at most one reminder, provisional 25-second evaluator budget, 8-second TMS timeout and bounded attempts, 30/28/14 requests-per-minute limits, unverified TMS edge behavior and free-tier Render/Atlas/Gemini behavior, synthetic-only public data, zero-cost goal, and targets as goals.
    10. Do not include raw pilot records, real customer names/phones/addresses/AWBs, secrets, API keys, tenant IDs, raw prompts, payment links, or unverified claims presented as validated. Do not read `pilot-data/`.

    AVOID: turning the document into a long architecture or roadmap restatement because the official requirement is at most 2 pages.
    AVOID: named personas, raw pilot data or fabricated impact numbers because discovery evidence must stay sanitized and honest.
    USE: compact bullets and one small metrics table where useful; cite the source sections in a brief note if helpful.
  </action>
  <verify>node -e "const fs=require('fs');const s=fs.readFileSync('docs/discovery.md','utf8');const h=['## People','## Workflow','## Metrics','## Scope','## Exclusions','## Risks','## Assumptions'];const m=h.filter(function(x){return !s.includes(x)});if(m.length){console.error('missing sections',m);process.exit(1)};const w=s.split(/\s+/).filter(Boolean).length;console.log('discovery words',w);console.log('required sections present',h.length);"</verify>
  <done>
    - `docs/discovery.md` exists with all seven required headings and a printed word count recorded for the human page-count review.
    - The document includes the five reasons, four languages, 30-minute observable chat-initiation SLA, scheduling/STOP/takeover rules, exclusions, risks, assumptions and 4-week targets labelled as goals.
    - No raw PII, secrets, tenant IDs, raw pilot records or unverified claims presented as validated appear in the document.
    - Content is concise enough for the human checkpoint to confirm at most 2 rendered or printed pages.
  </done>
</task>

<task type="auto">
  <name>Create sanitized TMS contract notes and append Phase 1 AI usage log entry</name>
  <files>
    docs/tms-contract-notes.md
    docs/AI_USAGE_LOG.md
  </files>
  <action>
    Create the sanitized TMS contract notes and record the Phase 1 documentation work truthfully in the existing AI log.

    Steps:
    1. Create `docs/tms-contract-notes.md` titled `# TMS Contract Notes (Sanitized)`. State the research date `2026-12-24`, fixed host `https://d2fx6o52qv8n2b.cloudfront.net/`, and that these notes summarize already-sanitized findings from `.gsd/RESEARCH.md` §2, §3 and §10.3 with no new live calls, tenants or credentials in Phase 1.
    2. Include a verification-status legend using the labels `Verified — live sandbox`, `Verified — official documentation` and `Unverified assumption`; mark every unconfirmed item explicitly with `Unverified`.
    3. Document auth and errors in sanitized form: Bearer token placeholder only (use text such as `Bearer [placeholder]`, never a real key), JSON error envelope `{"error":{"code":"...","message":"..."}}`, and observed statuses/codes `401 UNAUTHORIZED`, `404 NOT_FOUND`, `422 SUNDAY`, `422 BAD_DATE`, `422 BAD_SLOT`, `422 NOT_SERVICEABLE`, `422 BAD_MODE`, retryable `500 INTERNAL`, and documented but unobserved `429` with `Retry-After`.
    4. Document endpoints with sanitized request/response shapes only: `POST /v1/sandbox/tenants` as out of scope for Phase 1 (tenant provisioning is not part of Phase 1; no live TMS calls and no tenants are to be created), `GET /v1/ndr` pagination (`status=open`, `page`, `per_page=50`, `total`, `next_page`; 2,000 events across 40 pages), `GET /v1/ndr?awb=` lookup, `GET /v1/shipments/{awb}` read-back, `GET /v1/pincodes/{pincode}` boolean validity/serviceability, `POST /v1/shipments/{awb}/reattempt` with `date`, `slot`, `note` and `Idempotency-Key`, address update, payment-mode prepaid conversion, RTO, opt-out, `POST /v1/sandbox/ndr` synthetic creation, and webhook registration only. State explicitly in the notes: `Tenant provisioning is out of scope for Phase 1; no live TMS calls or tenant creation occur in Phase 1.` Mention observed state values (`NDR`, `REATTEMPT_SCHEDULED`, `PREPAID_PENDING`, `RTO_CONFIRMED`, `opted_out:true`) and that `PAYMENT_LINK_SENT` is pending, never paid.
    5. Document idempotency and reconciliation findings: same key with same payload returns byte-identical 200; same key with changed payload still returns the original 200 with no conflict; opt-out replay is identical; no replay header or idempotency status query observed; key expiry, concurrency, and per-write replay beyond reattempt/opt-out are `Unverified`. Include design rules: persist action and stable key before dispatch, one key per immutable payload, retry same payload and key only, atomic claim, verify via read-back, never claim success or paid status without evidence.
    6. Document rate limits, retry and validation: documented 30 requests/minute/key and `429 + Retry-After` are `Unverified` in behavior because not triggered; no rate-limit headers observed; retry only transient failures; never blindly retry 401/404/422; client must enforce stricter validation because server accepted address without landmark/city and RTO without reason; PIN check must gate on `valid` and `serviceable` booleans, not HTTP 200 alone; no incremental cursor parameter was found.
    7. Document `Unverified` follow-ups for Phase 2: 429 body/headers/timing, full 40-page traversal in application code, per-endpoint idempotency replay and expiry/concurrency, allowed cross-action state transitions, lost-response/timeout behavior, synthetic NDR duplicate prevention, webhook delivery/signature/retry, and payment-link lifecycle. Note that Phase 1 makes no TMS calls and creates no tenants.
    8. Sanitization guard: include no API keys, tenant IDs, raw AWBs, customer names, phone numbers, addresses, PINs, payment URLs, courier remarks, timeline details, full payloads or copy from `pilot-data/`. Do not make live TMS calls.
    9. Update `docs/AI_USAGE_LOG.md`: retain all existing entries and format, and insert a new dated `### 2026-12-24 — Phase 1 — Discovery evidence and sanitized TMS contract notes` entry under `## Work Performed` after the initial repository preparation entry. Use the documented Future Phase Entry Format fields: AI tools/model used (OpenCode AI coding-agent environment; session runtime identified as DeepSeek V4.1 Flash 1214 Free via OpenCode; model may vary), task and scope, sanitized inputs/references, artifacts produced, human review status (checkpoint pending if review has not happened yet; never invent approval), corrections/rejected suggestions, privacy/security checks actually run, verification evidence actually observed (reference the Task 1 and Task 2 verify commands and results), and limitations/unverified items (human page-count review pending; no live TMS or deployment claims).

    AVOID: copying raw TMS payloads, real-looking AWBs, payment URLs, timeline details or tenant identifiers because the notes are tracked public documentation.
    AVOID: describing private research details or other non-contract observations because public notes must contain sanitized contract facts and the Phase 1 scope statement only.
    AVOID: claiming 429, webhook delivery, key expiry/concurrency or full 40-page traversal were verified because those remain Unverified.
    AVOID: claiming human approval that has not yet occurred in the AI log because the review checkpoint follows this task.
  </action>
  <verify>node -e "const fs=require('fs');const t=fs.readFileSync('docs/tms-contract-notes.md','utf8');const a=fs.readFileSync('docs/AI_USAGE_LOG.md','utf8');const need=['https://d2fx6o52qv8n2b.cloudfront.net/','2026-12-24','GET /v1/ndr','POST /v1/shipments/{awb}/reattempt','POST /v1/sandbox/tenants','Unverified','Idempotency-Key','NOT_SERVICEABLE'];const miss=need.filter(function(x){return !t.includes(x)});if(miss.length){console.error('TMS notes missing',miss);process.exit(1)}const tl=t.toLowerCase();if(!tl.includes('out of scope for phase 1')||!tl.includes('no live tms calls')||!tl.includes('tenant creation')){console.error('Phase 1 tenant-provisioning scope statement missing');process.exit(1)}if(!a.includes('Phase 1')||!a.includes('2026-12-24')||!a.includes('Initial public repository preparation')){console.error('AI usage log entry or prior entries missing');process.exit(1)}console.log('TMS notes sanitized anchors and scope statement present; AI log Phase 1 entry present');"</verify>
  <done>
    - `docs/tms-contract-notes.md` exists with fixed host, research date, endpoint/error/idempotency/reconciliation findings and explicit `Unverified` items.
    - The notes contain no credentials, tenant IDs, raw AWBs, customer details, addresses, payment links, raw timeline detail or raw pilot data.
    - `docs/AI_USAGE_LOG.md` retains prior entries and contains a dated Phase 1 entry with real work, observed checks, pending human review and limitations; no secrets or PII.
  </done>
</task>

<task type="checkpoint:human-verify">
  <name>Manually verify discovery page count, required sections and documentation sanitization</name>
  <files>
    docs/discovery.md
    docs/tms-contract-notes.md
    docs/AI_USAGE_LOG.md
    docs/evidence/phase1-docs-review.md
  </files>
  <action>
    Stop and present the documentation artifacts to the human owner for review. Do not advance to later plans until approval.

    Ask the human to verify and report:
    1. Render or print-preview `docs/discovery.md`; confirm the rendered or printed length is at most 2 pages and record the method used (renderer or print preview), the observed page count, and the word count printed by Task 1. If it exceeds 2 pages, reject with specific cuts and revise before re-presenting.
    2. Confirm all seven sections (`People`, `Workflow`, `Metrics`, `Scope`, `Exclusions`, `Risks`, `Assumptions`) are present and readable; business targets are labelled goals only; metrics include denominators/windows or proxy labels where defined; no unverified item is presented as validated.
    3. Confirm `docs/discovery.md` contains no named personas, raw customer PII, raw pilot records, secrets or real identifiers.
    4. Confirm `docs/tms-contract-notes.md` cites the fixed host and research date, accurately reflects verified findings, marks unconfirmed items `Unverified`, states that tenant provisioning is out of scope for Phase 1 with no live TMS calls or tenant creation, and contains no keys, tenant IDs, raw AWBs, customer fields, addresses, payment links, raw payloads, timeline detail or private research detail.
    5. Confirm the new `docs/AI_USAGE_LOG.md` Phase 1 entry is dated, truthful, sanitized, does not invent human approval, and leaves prior entries intact.
    6. Record the human review outcome truthfully (approved, or rejected with exact corrections). If rejected, revise the docs, re-run both auto task verifications, and re-present this checkpoint.
    7. Create and complete `docs/evidence/phase1-docs-review.md` with the human-recorded outcome using this template; replace every `FILL` with observed values, and only mark `Approved` when all confirmations are `Yes` and the observed page count is 1 or 2:

    # Phase 1 Documentation Review

    - Review date (YYYY-MM-DD): FILL
    - Reviewer: FILL (human owner)
    - Discovery page-count method: FILL (Markdown renderer or browser print preview)
    - Observed discovery page count: FILL (must be 1 or 2)
    - Discovery word count: FILL (from Task 1 output)
    - Required seven sections confirmed: FILL (Yes or No)
    - Targets labelled goals and metrics sanitized: FILL (Yes or No)
    - Discovery has no PII or secrets: FILL (Yes or No)
    - TMS notes fixed host/date and Unverified separation confirmed: FILL (Yes or No)
    - TMS notes have no keys, tenant IDs or raw payloads: FILL (Yes or No)
    - AI usage log entry dated, truthful and prior entries intact: FILL (Yes or No)
    - Decision: FILL (Approved or Rejected)
    - Corrections requested (if rejected): FILL (NONE if approved)

    AVOID: editing page count, reviewer fields or approval status on the human's behalf because this checkpoint is the human evidence gate.
    AVOID: pasting raw credentials, PII or sensitive TMS payloads into review notes or logs.
    AVOID: approving or filling the evidence file when a check fails; record Rejected with the exact corrections instead.
  </action>
  <verify>node -e "const fs=require('fs');const p='docs/evidence/phase1-docs-review.md';const s=fs.readFileSync(p,'utf8');if(s.includes('FILL')){console.error('docs review evidence has unfilled markers');process.exit(1)}const lines=s.split('\n');function v(k){const l=lines.find(function(x){return x.trim().indexOf('- '+k+':')===0});return l?l.trim().slice(('- '+k+':').length).trim():''}const need=['Review date (YYYY-MM-DD)','Reviewer','Discovery page-count method','Observed discovery page count','Discovery word count','Required seven sections confirmed','Targets labelled goals and metrics sanitized','Discovery has no PII or secrets','TMS notes fixed host/date and Unverified separation confirmed','TMS notes have no keys, tenant IDs or raw payloads','AI usage log entry dated, truthful and prior entries intact','Decision','Corrections requested (if rejected)'];const miss=need.filter(function(k){return !v(k)});if(miss.length){console.error('docs review evidence missing fields',miss);process.exit(1)}if(!/^\d{4}-\d{2}-\d{2}/.test(v('Review date (YYYY-MM-DD)'))){console.error('review date is not ISO format');process.exit(1)}const pc=parseInt(v('Observed discovery page count'),10);if(!(pc===1||pc===2)){console.error('observed discovery page count must be 1 or 2');process.exit(1)}const wc=parseInt(v('Discovery word count'),10);if(!(wc>0)){console.error('discovery word count must be numeric and positive');process.exit(1)}const yesKeys=['Required seven sections confirmed','Targets labelled goals and metrics sanitized','Discovery has no PII or secrets','TMS notes fixed host/date and Unverified separation confirmed','TMS notes have no keys, tenant IDs or raw payloads','AI usage log entry dated, truthful and prior entries intact'];const badYes=yesKeys.filter(function(k){return !v(k).toLowerCase().startsWith('yes')});if(badYes.length){console.error('review confirmations not marked Yes',badYes);process.exit(1)}if(!v('Decision').toLowerCase().startsWith('approved')){console.error('human review decision is not Approved');process.exit(1)}if(!v('Corrections requested (if rejected)').toUpperCase().startsWith('NONE')){console.error('approved review must record NONE corrections');process.exit(1)}if(s.includes('mongodb+srv://')||s.includes('mongodb://')||s.includes('-----BEGIN')||s.includes('AIza')||s.includes('ghp_')){console.error('docs review evidence contains secret-like text');process.exit(1)}console.log('human documentation review evidence and sanitization verified');"</verify>
  <done>
    - Human confirms `docs/discovery.md` is at most 2 pages with all seven required sections and the page-count method recorded.
    - Human confirms TMS notes and the AI log entry are accurate, sanitized and free of secrets/PII; the observed review outcome is recorded truthfully.
    - The runnable verification command validates the completed `docs/evidence/phase1-docs-review.md` and exits 0 only when the human recorded approval, observed page count 1 or 2, positive word count, Yes confirmations and no secret-like text.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] `docs/discovery.md` covers people, workflow, metrics, scope, exclusions, risks and assumptions using sanitized aggregates and professional roles, with targets labelled goals.
- [ ] Human checkpoint confirms rendered or printed discovery length is at most 2 pages, records the method/result and approval in `docs/evidence/phase1-docs-review.md`, and the Task 3 runnable verify passes.
- [ ] `docs/tms-contract-notes.md` cites the fixed host and research date with verified versus `Unverified` findings and no sensitive values.
- [ ] `docs/AI_USAGE_LOG.md` has a dated, truthful Phase 1 entry and prior entries remain intact.
- [ ] No raw `pilot-data/`, secrets, credentials, tenant IDs, customer PII or unverified claims presented as validated exist in these docs.

## Success Criteria

- [ ] Task 1 and Task 2 node verification checks pass with real output; Task 3 node check passes against the human-completed `docs/evidence/phase1-docs-review.md`.
- [ ] Human review checkpoint is approved with the page-count method/result and content checklist recorded.
- [ ] No live TMS calls, tenant creation, Gemini calls or Atlas/Render calls were made by this plan.
