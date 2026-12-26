# Discovery Evidence — ReRoute AI

**Updated 26 December 2026 · Sanitized baseline from the client brief, kickoff and pilot pack**
All targets are goals. No pilot business outcomes have been measured; the 300 sample conversations and other pack samples exist for testing, not proof of delivery success.

## People

- **Head of Last-Mile Operations** needs to see which deliveries the team recovers, what each rescue costs and why any rescue costs more than ₹10.
- **NDR Desk Lead** coordinates 40 people in Gurugram. The team needs an urgency-ordered queue and a reliable way to take over a chat without competing with automation.
- **TMS Engineer** needs dependable polling because webhooks can be missed. The transport management system (TMS) limits each key to 30 requests per minute, and duplicate bookings impose courier penalties.
- **Customers** need help in their own language, control over delivery changes and an immediate way to stop contact.

## Workflow

**Baseline.** About 18% of cash-on-delivery (COD) shipments fail on the first attempt. Staff call from a spreadsheet and reach about 35% of customers, often after the courier starts return to origin (RTO). Each return costs the brand ₹150–200 in freight.

**Implemented recovery flow.** Poll the paginated TMS feed, deduplicate non-delivery reports (NDRs), and open a reason-specific web chat within 30 minutes of the failed attempt. Record when the opening message becomes visible to measure chat initiation, not readership or WhatsApp delivery. Validate the requested slot or address, explicitly confirm details, then write to the TMS and verify the resulting state by read-back. For address changes, collect house number, landmark and PIN and check serviceability. For COD issues, offer prepaid conversion where allowed; a payment link does not prove payment.

**Human control and STOP.** Clarify an ambiguous refusal once, respect a firm refusal and close abusive exchanges politely. After 10 minutes of customer silence send one reminder; at 20 minutes hand off to the desk. Human takeover suspends automation. STOP immediately suppresses future contact, cancels pending automation and synchronizes opt-out without another confirmation; already-dispatched actions are reconciled honestly.

## Metrics

**Evaluation baseline.** The pack contains 2,000 COD events and 300 sample conversations, including 21 silent cases and 11 PIN rejection cases. These samples support replay and boundary tests; they cannot establish delivery success.

**Weekly reporting.** Count distinct tenant and NDR pairs by attempt week in IST. Report cohort size, cutoff time and open cases. Exclude synthetic demos and evaluation runs from business results.

- **Contacted** counts cases with a visible opening message. **30-minute compliance** divides timely openings by all eligible cases whose 30-minute window has elapsed, including missed contacts. Exclude prior opt-outs and report them separately.
- **Escalation rate** divides cases handed to or taken over by staff by all eligible cases. **Median resolution time** runs from failed attempt to verified resolution, including confirmed returns. Show unresolved counts separately.
- **Recovery proxy** divides cases with a verified reattempt, address correction or prepaid conversion request by eligible cases. Count each case once. Returns and opt-outs never count as rescues.
- **Cost and rescue honesty.** Without downstream evidence, delivery metrics remain unavailable. Divide estimated AI spend (usage × dated rates) by confirmed rescues or separately by proxy recoveries. Show actual charges separately; report zero-denominator ratios as unavailable. Target below ₹10 per rescue; ₹150–200 freight exposure remains hypothetical.

**Four-week goals.** Reduce RTO from 31% to below 24%, exceed 70% reattempt success and keep median resolution under two hours. Confirm the baseline cohort with operations before claiming pilot outcomes.

## Scope

Support five NDR reasons: unreachable customer (757), address issue (462), future delivery request (270), refusal (266) and COD not ready (245). Support English, Hinglish, Hindi in Devanagari and Tamil in native script; ask or adapt when language is unknown.

The implemented platform includes a public responsive chat at `/chat`, an authenticated operations console at `/ops`, server-side auth/tenant isolation, a finite synthetic demo shipment pool, one shared deterministic-first conversation engine, durable TMS jobs and idempotent write-back reconciliation, IST metrics, an Evaluation Lab view and exact evaluator contract routes behind an explicit flag. The official 300-conversation replay is deterministic-only with zero Gemini turns; hybrid comparison is restricted to independently authored sanitized public fixtures.

## Exclusions

No real calls, SMS, WhatsApp outreach, payments, refunds, discounts or free-delivery promises. Outbound voice is deferred and not implemented. No paid tiers, new research tenants, runtime sandbox tenant creation, enterprise account administration or holiday calendar beyond Sundays. Demo inventory replenishment is off by default. The app does not claim live sandbox or production verification before the owner records it.

## Risks

- **Privacy.** Handle addresses locally. Keep customer data, secrets and raw pilot records out of AI prompts, logs, public fixtures and commits.
- **Incorrect writes.** Enforce validation stricter than the sandbox. Persist one idempotency key per immutable action because changed payloads may replay the original result; reconcile uncertain writes.
- **Delays.** Prioritize interactive traffic, bound retries on flaky TMS errors, test Atlas connectivity and quotas, and measure cold starts and overdue jobs. Evaluator assumptions require live owner validation.
- **Overclaiming.** Keep targets distinct from measured results. Label confirmed rescues, proxy recoveries and hypothetical savings separately; show delivery metrics as unavailable without downstream evidence.

## Assumptions

Use Asia/Kolkata for dates and UTC for storage. Offer morning, afternoon or evening from today through day three, excluding new Sunday bookings; accept historical Sunday events.

The 10/20-minute timers, 25-second evaluator budget and eight-second TMS timeout are provisional. Target 28 requests per minute per key, including at most 14 for bulk work. Verify throttling, replay expiry, concurrency, webhook delivery and full pagination. Target ₹0 with one Render free service and Atlas M0. Connectivity, cold starts and Gemini quotas require real testing. Public, demo and evaluation data is synthetic or sanitized.
