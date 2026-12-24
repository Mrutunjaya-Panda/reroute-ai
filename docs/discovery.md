# Discovery Evidence — ReRoute AI

**Date:** 2026-12-24

> Sanitized baseline from approved planning artifacts; targets are goals, not measured outcomes.

## People

- **Head of Last-Mile Operations (operations sponsor):** needs desk screen, rescue visibility and cost per rescued shipment, with finance explanation above ₹10.
- **TMS Engineer:** polling-first (webhooks drop events); 30 requests/minute/key legacy limit; occasional 500s; TMS-side `Idempotency-Key`; pincode serviceability checked before address writes.
- **NDR Desk Lead:** 40-person Gurugram desk on spreadsheets; north uses Hinglish, Tamil Nadu Tamil, older UP/Bihar Devanagari Hindi; abuse ends politely; wrong addresses need house number, landmark, pincode; "I never ordered this" can be genuine or family-ordered — clarify, then RTO without fighting if firm; one reminder then handoff; no spamming.
- **Customer (failed-delivery recipient):** clear language-matched conversation, explicit confirmation before any change, immediate STOP suppression.

## Workflow

**Current manual workflow:** a failed first attempt produces an NDR; the desk finds it on a spreadsheet, contacts the customer and records the outcome by hand.

**Planned product workflow:** polling-first TMS ingestion (paginated sync, dedupe) feeds a reason-specific conversation in the customer's language; explicit confirmation precedes every write, then server-side validation and read-back verification; 30-minute contact SLA = first observable chat initiation in the pilot. One reminder after 10 minutes' silence; human handoff after another 10 minutes (20 total, at most one reminder). Human takeover cancels automation; STOP overrides pending actions. No real calls, messages or payments occur in the pilot.

## Metrics

Sanitized aggregates (SPEC §8.2):

- **NDR events:** 2,000 events; 2,000 unique AWBs/NDR IDs.
- **Reason codes (5):** CUSTOMER_NOT_REACHABLE 757; ADDRESS_ISSUE 462; FUTURE_DELIVERY_REQUESTED 270; CUSTOMER_REFUSED 266; COD_NOT_READY 245.
- **Sample conversations:** 300 across four languages (en 94, hinglish 88, hi 69, ta 49).
- **Silent cases / PIN flags:** 21 zero-turn conversations; 11 address cases flagged `must_reject_pincode`.
- **Baseline context:** 100% COD; ~18% COD first-attempt failure; ~35% reach rate; RTO costs brands ₹150–200 in two-way freight (client context).

Definitions:

- **Contacted shipments:** unique recovery cases with observable chat initiation; contact time = first observable chat initiation; no real WhatsApp delivery claimed.
- **Resolved cases vs accepted recovery actions:** verified TMS-accepted actions differ from confirmed delivery outcomes; "rescued" requires downstream delivery evidence; otherwise show **recovery proxy** with documented numerator, denominator, window (actual rescue rate unavailable).
- **Median resolution time:** median elapsed time from NDR attempt to earliest verified accepted recovery action, with sample size and window.
- **30-minute contact SLA:** eligible contacted cases with first observable chat initiation within 30 minutes of `attempted_at`; explicit denominator and window.
- **Human escalation rate:** handoff/takeover cases ÷ documented eligible denominator.
- **Estimated AI cost:** measured usage × documented price assumptions, separate from actual charges; cost per recovery action = estimated AI cost ÷ verified accepted actions, explaining amounts above ₹10.
- **Hypothetical freight savings:** verified recovery actions × assumed ₹150–200 RTO freight range; hypothetical/proxy only, never realized savings.

**4-week business targets (goals, never measured results):** RTO below 24% from 31%; reattempt success above 70%; median resolution under 2 hours; cost below ₹10 per rescue with explanation above ₹10.

## Scope

Scope: five reasons (`CUSTOMER_NOT_REACHABLE`, `ADDRESS_ISSUE`, `FUTURE_DELIVERY_REQUESTED`, `CUSTOMER_REFUSED`, `COD_NOT_READY`); four languages (English, Hinglish, Hindi in Devanagari, Tamil native script); customer web chat; operations console; evaluator API; TMS sandbox integration; durable jobs; public demo scoped to an isolated tenant; analytics and evaluation; one Render free service with Atlas M0; zero-cost target. Phase 1 delivers only the foundation and documentation; business features arrive later.

## Exclusions

- No real outbound calls, SMS or WhatsApp; no real payments, refunds, discounts or free-delivery promises.
- No paid infrastructure or AI tier; no runtime tenant creation or new research tenants.
- No raw pilot data, PII or secrets in prompts, logs, docs, fixtures or commits; no production delivery-outcome claims.
- No enterprise RBAC/account UI; no holiday calendar beyond Sundays; no voice calls (conditional/deferred).
- No Phase 1 authentication, sessions, TMS client, Gemini integration or evaluator business endpoints.

## Risks

- **PII/secret leakage:** local sensitive-field handling, redaction before inference/logging, sanitized docs/fixtures/logs; not yet verified.
- **TMS rate limiting and flaky 5xx:** shared prioritized per-key limiter, bounded deadline-aware retries with jitter, no blind retries on 401/404/422; unverified.
- **Idempotency original-action-wins:** reused key with changed payload returns original action without conflict; one key per immutable payload, persist before dispatch, atomic claim, read-back; expiry/concurrency unverified.
- **Free-tier Render sleep/cold start and Atlas connectivity/quota:** measure after a real idle window or record gap honestly; durable jobs from Phase 2; unverified.
- **Evaluator contract ambiguity:** documented D-010 assumptions, contract tests, honest sanitized non-success errors; unverified.
- **Permissive sandbox validation:** accepted address without landmark/city and RTO without reason; require stricter client validation and confirmation.
- **Overclaiming business impact:** proxy/confirmed/hypothetical labels, explicit denominators/windows, targets as goals.
- **Scope/time pressure:** five small sequential phases, core freeze noon 27 Dec 2026, bonus only after mandatory completion.

## Assumptions

- Asia/Kolkata dates, UTC timestamps; reattempts today through +3 calendar days inclusive IST excluding Sundays; historical Sunday attempts valid.
- Slots label-only (`morning`, `afternoon`, `evening`); no clock-hour cutoff or holiday calendar beyond Sundays.
- 30-minute observable chat-initiation SLA from `attempted_at`; reminder at 10 minutes; handoff at 20 minutes; at most one no-response reminder.
- Provisional 25-second evaluator budget; 8-second TMS timeout with bounded attempts; TMS limits 30/28/14 requests/minute (hard/internal target/background cap).
- TMS edge behavior (429/`Retry-After`, key expiry/concurrency, webhook delivery, full 40-page traversal) and Render/Atlas/Gemini free-tier behavior remain unverified.
- Public, demo and evaluation data synthetic or sanitized; targets are goals; infrastructure target ₹0.
