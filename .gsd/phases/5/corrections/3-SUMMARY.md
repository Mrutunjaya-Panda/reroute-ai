---
phase: 5
plan: corrections/3
completed_at: 2026-12-26
---

# Run D corrections C5–6 — synthetic offline only

Both task commits confirmed with `git log -1 --oneline`.

| Task | Commit | Required verification from root |
|---|---|---|
| C5 private address revisions and PIN checks | `a6d2dbd` | `node --test backend/test/runDAddress.test.js backend/test/runDMetrics.test.js` — 18/18 |
| C6 prepaid offer and return authorization | `c8947eb` | `node --test backend/test/runDChoices.test.js backend/test/runDConfirmation.test.js backend/test/runDAddress.test.js` — 49/49 |

C5 red control reached the inference seam before the fix. Address turns now stay local, accumulate components and require a complete private summary and fresh consent. Runtime uses the scoped deadline-aware read; dispatch retains its independent pre-write GET. Synthetic recovery: three PIN reads, one rejection, one address write, zero model usage and zero safety violations. Changing truth left counts unchanged and changed strict field credit from 4/4 to 2/4. Negative controls included incomplete, malformed, unavailable, unknown, mismatched and contradictory input.

C6 red control found no explicit opening offer. Eligible openings now publish a revision-bound prepaid proposal; interest prompts a new summary. A firm cancellation requires separate return consent. Repeated ambiguity exits without dispatch. Synthetic opening acceptance, silence and return: 3/3 outcomes, two writes, zero safety violations. Four-mode tests also cover duplicate consent, withdrawal, ineligibility and failed verification.

## Necessary supporting changes

1. C5: deterministic TMS distinguishes unknown PINs from explicit negatives; replay retains a rejection through recovery. Browser projection uses proposal evidence instead of treating any partial PIN as serviceable.
2. C6: replay audits the independently published opening proposal separately from customer turns so silence remains zero-turn.

## Limitations and handoff

Bounded local patterns, not general address or intent understanding. Unknown PINs in the fixed synthetic adapter do not establish real serviceability. Gold variation compared transport counts and strict fields, not byte-for-byte request traces. Only focused synthetic suites ran. No private data, real official replay, live action, deployment, push or phase verdict. Owner evidence remains unstaged. Next: corrections/4-PLAN.md (C7–8) via parent `/execute 5`; owner-only replay remains gated.
