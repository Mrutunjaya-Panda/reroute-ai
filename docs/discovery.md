# Discovery Evidence — ReRoute AI

**24 December 2026 · Four-week pilot**  
Sanitized baseline from the client brief, kickoff and pilot pack. All targets are goals. No pilot results have been measured.

## People

- **Head of Last-Mile Operations** needs to see which deliveries the team recovers, what each rescue costs and why any rescue costs more than ₹10.
- **NDR Desk Lead** coordinates 40 people in Gurugram. The team needs a queue ordered by urgency and the ability to take over a chat without competing with the bot.
- **TMS Engineer** needs reliable polling because webhooks can miss events. The transport management system (TMS) limits each key to 30 requests per minute. Duplicate bookings penalize couriers.
- **Customers** need help in their own language, control over delivery changes and an immediate way to stop contact.

## Workflow

**Today.** About 18% of cash-on-delivery (COD) shipments fail on the first attempt. Staff call from a spreadsheet and reach about 35% of customers, often after the courier initiates return to origin (RTO). Each return costs the brand ₹150–200 in freight.

**Pilot.** Poll the paginated TMS feed, deduplicate non-delivery reports (NDRs) and open a reason-specific web chat within 30 minutes of the failed attempt. Record when the opening message becomes visible. This measures chat initiation, not readership or WhatsApp delivery.

Validate the requested slot or address, confirm the details with the customer, then write to the TMS and check the resulting state. For address changes, collect the house number, landmark and PIN and check serviceability. For COD issues, offer prepaid conversion where allowed. A payment link does not prove payment.

Clarify an ambiguous refusal once, respect a firm refusal and close abusive exchanges politely. After 10 minutes of silence, send one reminder. At 20 minutes, hand off to the desk. A human takeover suspends automation. STOP immediately suppresses future contact, cancels pending automation and triggers opt-out synchronization without another confirmation; already-dispatched actions are reconciled honestly.

## Metrics

**Baseline.** The pack contains 2,000 COD events and 300 sample conversations, including 21 silent cases and 11 PIN rejection cases. These samples support testing. They cannot establish delivery success.

**Weekly reporting.** Count distinct tenant and NDR pairs by attempt week in IST. Report cohort size, cutoff time and open cases. Exclude synthetic demos and evaluation runs from business results.

- **Contacted** counts cases with a visible opening message. **30-minute compliance** divides timely openings by all eligible cases whose 30-minute window has elapsed, including missed contacts. Exclude prior opt-outs and report them separately.
- **Escalation rate** divides cases handed to or taken over by staff by all eligible cases. **Median resolution time** runs from failed attempt to verified resolution, including confirmed returns. Show unresolved counts separately.
- **Recovery proxy** divides cases with a verified reattempt, address correction or prepaid conversion request by eligible cases. Count each case once. Returns and opt-outs never count as rescues.

**Four-week goals.** Reduce RTO from 31% to below 24%, exceed 70% reattempt success and keep median resolution under two hours. Confirm the baseline cohort with operations. For pilot brands, divide returns by shipments with final outcomes and successful reattempts by reattempts with known outcomes. Report pending outcomes separately.

Only confirmed delivery after intervention counts as a rescue. Without downstream evidence, show delivery metrics as unavailable. Divide estimated AI spend (usage × stated rates) by confirmed rescues or separately by proxy recoveries. Show actual charges separately and report zero-denominator ratios as unavailable. Aim below ₹10 per rescue. Freight exposure at ₹150–200 per potential return is hypothetical.

## Scope

Support unreachable customers (757), address issues (462), future delivery requests (270), refusals (266) and COD not ready (245). Support English, Hinglish, Hindi in Devanagari and Tamil in native script. Ask or adapt when language is unknown.

Phase 1 covers documentation and the application foundation. Later phases add the isolated web demo, operations console, evaluator APIs, sandbox writes, durable jobs, analytics and replay tests.

## Exclusions

No real calls, SMS, WhatsApp outreach, payments, refunds, discounts or free-delivery promises. Voice is deferred. No paid tiers, new research tenants or runtime sandbox tenant creation, enterprise account administration or holiday calendar beyond Sundays. Phase 1 excludes authentication, live TMS integration, Gemini and evaluator logic.

## Risks

- **Privacy.** Handle addresses locally. Keep customer data and secrets out of AI prompts, logs, public fixtures and commits.
- **Incorrect writes.** Enforce stricter validation than the sandbox. Persist one key per immutable action because changed payloads may replay the original result. Reconcile uncertain writes.
- **Delays.** Prioritize interactive traffic, bound retries on flaky TMS errors, test Atlas connectivity and quotas, and measure cold starts and overdue jobs. Test evaluator assumptions and prioritize mandatory flows before extras.
- **Overclaiming.** Keep targets as goals, label confirmed rescues, proxy recoveries and hypothetical savings separately, and show delivery metrics as unavailable without downstream evidence.

## Assumptions

Use Asia/Kolkata for dates and UTC for storage. Offer morning, afternoon or evening from today through day three, excluding new Sunday bookings. Accept historical Sunday events.

The 10/20-minute timers, 25-second evaluator budget and eight-second TMS timeout are provisional. Target 28 requests per minute per key, including at most 14 for bulk work. Verify throttling, replay expiry, concurrency, webhook delivery and full pagination. Target ₹0 with one Render service and Atlas M0. Connectivity, cold starts and Gemini quotas require testing. Public, demo and evaluation data is synthetic or sanitized.
