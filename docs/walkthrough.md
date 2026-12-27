# ReRoute AI — 20-Minute Walkthrough and Rehearsal Checklist

**Judge quick start:** [Five sample conversations and login instructions](../README.md#try-the-demo) · [Recorded live checks](evidence/phase5-owner.md) · [Final offline replay](evidence/phase6-rc.md). This script is for a fresh demonstration. Keep credentials, cookies, tokens, logs, raw pilot records and customer PII off screen.

## Time-boxed outline (20 minutes)

| Time | Segment | Key message |
|---:|---|---|
| 0:00–0:02 | Problem and context | Failed deliveries are costly; ReRoute recovers them in the customer's language while protecting margins and TMS integrity. |
| 0:02–0:05 | Architecture and privacy boundary | One shared deterministic orchestrator owns policies, confirmations, STOP and write-back. Gemini is a replaceable, optional sanitized-NLU adapter, never the authority. |
| 0:05–0:13 | Live and/or offline demo | Show `/`, `/chat`, `/ops`, human takeover, confirmation/read-back and the resulting status. |
| 0:13–0:16 | Evaluation methodology | Official 300 sample conversations replay deterministically only; hybrid comparison and cost/provenance use sanitized public fixtures. Show the Evaluation Lab and its limits. |
| 0:16–0:18 | Security, isolation, trade-offs | Tenant-derived scope, auth/CSRF, idempotency, rate limits and honest uncertain states; free-tier limitations. |
| 0:18–0:20 | Submission links and Q&A | Summarize evidence, repository, deployment and remaining gates; link the evaluation and verification reports. |

## Demo script

1. **Landing and chat.** Open the public URL `/` or a local build, then `/chat` in an incognito window. Choose one of the five reasons or enter a sanitized sample message. Switch among English, Hinglish, Hindi Devanagari and Tamil native script to show native script and clear fallback behavior.
2. **Address/PIN or reattempt flow.** Use a clearly synthetic scenario. Show that a PIN/address is validated for serviceability and that invalid input gets an honest rejection message rather than a guessed result. Confirm details explicitly before any write. For a safe scripted flow, show the confirmation step and the resulting verified, pending or uncertain state without claiming more than the evidence shows.
3. **Operations console.** Open `/ops` in a second tab, sign in with judge credentials shared **out of band** by the owner, locate the case in the queue, inspect the timeline, take over the conversation and send one reply. Show that automation is suspended for human handling; return to `/chat` and confirm the reply and refreshed state appear.
4. **Metrics and evaluation.** Open Metrics to show IST windows, denominators, recovery proxy vs verified recovery, and null cost when pricing/coverage is missing. Open Evaluation to show provenance (`OFFLINE_ENGINE_REPLAY`, public fixture scope) separately from any later owner-approved aggregate evidence.
5. **Honest limits.** No real calls, SMS or payment collection. Demo inventory is finite and replenishment is off by default. Show STOP last: the composer disappears and further automated contact is suppressed.

## Evaluation methodology and provenance

- **Official evaluation:** all 300 official conversations replay with zero Gemini turns in deterministic privacy-gated mode. Aggregate counts and metrics are reported without exposing raw pilot transcripts.
- **Public evaluation:** independently authored sanitized fixtures cover unseen paraphrases and adversarial/injection cases. Optional deterministic-vs-hybrid comparison runs only on these public fixtures.
- **Report interpretation:** failure categories and exact denominators are part of the result; cost is an estimate only with dated pricing and complete coverage. Do not call an offline run a live-provider benchmark or a business outcome.

## Security, isolation and trade-offs

- Public chat uses anonymous ownership; operator access uses server-managed cookies, CSRF/origin checks, server-derived roles/tenant ACL and separate evaluator contract routes.
- One deterministic orchestrator and TMS adapter own policy, STOP, action idempotency, leases and read-back reconciliation; uncertain external effects stay explicit.
- Trade-offs: Atlas M0 storage/limits, single Render service cold starts, finite demo inventory and no paid dependencies. The optional Cloudflare scheduler is disabled and not a correctness dependency.

## Submission links

- [Architecture](../ARCHITECTURE.md) · [README](../README.md) · [License](../LICENSE) · [third-party notices](../THIRD_PARTY_NOTICES.md) · [submission summary](submission-summary.md)
- [Phase 4 evidence index](evidence/phase4-index.md) · [Phase 4 browser evidence](evidence/phase4-browser.md) · [Phase 4 owner gate](evidence/phase4-owner.md) · [Phase 5 owner checklist](evidence/phase5-owner.md) · [Phase 5 bonus evidence](evidence/phase5-bonus.md)
- [Phase 4 platform notes](phase4-platform.md) · [runbook](runbook.md) · [AI usage log](AI_USAGE_LOG.md)
- Final Phase 5 evidence paths (created after owner/regression work): `docs/evidence/phase5-evaluation.md`, `docs/evidence/phase5-regression.md`, `docs/evidence/phase5-index.md`.

## Rehearsal checklist — owner Run A

The original checklist began with “Owner Run A rehearsal is **PENDING**.” See the [owner record](evidence/phase5-owner.md) for completed checks. Use these boxes for a new session.

- [ ] Owner has privately configured the existing Render service and Atlas namespace; no secrets are shown on screen or shared in notes.
- [ ] `/health`, `/ready`, `/`, `/chat` and `/ops` load on desktop and mobile width; keyboard and reduced-motion checks are noted.
- [ ] Five reasons and four language/native-script modes behave honestly; invalid input and prohibited promises are handled safely.
- [ ] Second-tab takeover and reply, confirmation step and verified/pending/uncertain read-back behavior are demonstrated.
- [ ] Metrics denominators and evaluation provenance/limitations are explained without overclaiming.
- [ ] Owner records sanitized Run A observations in `docs/evidence/phase5-owner.md`; timing stays within 20 minutes.
- [ ] Before presenting, confirm the judge has the restricted demo login through an organizer-approved private channel. Mark access **PENDING** until receipt is confirmed. Use the linked evidence for the official replay, synthetic hybrid run and live checks separately.
