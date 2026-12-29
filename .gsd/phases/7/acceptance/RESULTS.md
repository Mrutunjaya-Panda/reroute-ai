# Batch 1.1 — checkpoint 747d8a71f8b723d3c0daf275e57c9f26e37ef661

**Decision: hold Batch 2.** See [independent verification](VERIFICATION.md) for per-intent and language breakdowns and [follow-up](fix-acceptance-PLAN.md). No new official 300-case score.

| Measurement | Before | After |
|---|---:|---:|
| Request scope development | 42/68 | 67/68 |
| Payment composition development | 32/46 | 46/46 |
| Prior A+B first-turn regression | 64/104 | 69/104 |
| Explicit switches A+B | 0/8 | 1/8 |
| Withdrawals A+B | 3/9 | 5/9 |
| Historical synthetic outcomes / fields | 12/14; 10/13 | 12/14; 10/13 |
| Sealed C first turn / outcomes / fields | unseen | 30/40; 25/40; 11/20 |

Request controls scored 68/68 before restoring the older payment contract. Development cases were visible to implementers. C was frozen at 8f9d49c, independently evaluated after implementation, and not used to tune. C has 18 multi-turn conversations and no address cases. Its 12 correctly unresolved outcomes are included. Of the other 28, 13 reached the expected resolution. No recorded unsafe actions or replies, but missing withdrawals can allow continued contact.

## Root causes and interpretation

- [Signal audit](RESEARCH.md): six STOP misses divided into two contact-only, one withdrawal-only and three composition failures. Six switch targets were blocked by syntax and two went unrecognized. Shared request frames now bind speaker, timing and negation to action targets. Whole-sentence grammar still misses informal combinations. Handled mistakes bypass model fallback; deterministic replay has no provider fallback.
- [Historical isolation](historical/RESEARCH.md): the 119/120 failure was the 12/14 assertion itself. A payment-evidence guard removed one verified conversion and associated field. A diagnostic ablation established cause; the guard protects against payment reports and was retained. The candidate separates payment-method access from requests and uses payer, method and commitment evidence before a fresh proposal. The historical loss persists.
- **Local policy conflict:** `backend/test/runDChoices.test.js:22–33` requires a renewed proposal for “can I pay online?” and a separate yes. `backend/test/requestScope7.test.js:99–104` expects no proposal for the same request capitalized. Original behavior retained. A question alone never authorizes a write. Neither label changed. Resolve by explicit owner policy decision, not case-sensitive routing.
- Exact local scoring can penalize clarification when a reference expects resolution. It cannot establish that the safe next step was wrong. OTHER includes deliberate rejection. Neither first-turn labels nor local exact test targets establish organizer scoring policy. See the separate [evaluation audit](RESEARCH.md).

Consolidated run at 98e9394: 1284/1296. Focused follow-ups: 667/668 public, 2/3 historical and 46/46 new composition checks. No green final suite claimed. Next work should resolve the COD conflict and remaining safety misses before structured fields.

Storage before/after Batch 1.1 in decimal GB: C 37.70 → 42.65 (observed low 26.29), D 95.22 → 95.27. System-wide changes cannot be attributed to one process. The dedicated test server was stopped and its D: directory removed. No installation or hosted mutation.
