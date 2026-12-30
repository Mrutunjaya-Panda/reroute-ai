---
phase: 7
plan: fix-address
status: blocked
---

# Batch 4 focused repairs

`feat/accuracy-v2` from b9f8f42. One task verified; second implementation committed with four required policy assertions still failing. Release blocked.

## 35d10e0 — address evidence

Separate Node processes loaded changed source via registerHooks/git show against the same public address harness. Six positive inputs plus five shared controls; candidate has two additional controls (explicit replacement and unrecognized city). The grouped PIN was lost during fragmentation; a first property after a PIN-only turn cleared the PIN during replacement detection. `addressExtract.js` now handles grouped trailing digits after the matching shipment city and retains an isolated PIN on a complete first property answer to the house prompt. No change to state, confirmation or dispatch gates.

| Revision | Positive fields correct/missing/wrong | Joint /6 | Effects exact/missing/incorrect/duplicate (11 shared cases) |
|---|---|---|---|
|32b1563|25/5/0|4|4/2/1/0|
|b9f8f42|26/4/0|4|4/2/0/0|
|35d10e0|30/0/0|6|6/0/0/0|

Old extra effect was on a negated landmark. Both baselines proposed four positive cases and checked five positive PINs. Candidate checked and proposed six; no unsafe proposal, no duplicate on repeated yes. `resolutionContrasts7.test.js -t 'address contrast'`: 13/13 after correcting a new test's revision assumption (invalidation consumes a revision). Simulated writes and cloned reloads only. No independent address clearance; prior aggregate losses and incorrect payload remain unresolved.

## 6e36d55 — preference review (blocked)

Synthetic entry probes on 32b1563 showed broad allowed intents, one call on each invented input and both reviews. b9f8f42 narrowed routing and dropped both reviews: `corroboratePreference` supported the text but `preferenceHint` rejected extra adapter metadata. `nlu.js` strips known valid irrelevant metadata on the scoped preference route after privacy and intent checks. Unknown fields remain subject to strict rejection. Only local evidence creates the offer; fresh approval required. No provider scope expansion.

Required hybridPolicy/contextSafety7 selector: 6 failures before, 2 passes and 4 failures after. `reviews corroborated CANCEL_ORDER before approval` and `reviews corroborated PREPAID before approval` now pass. Remaining unchanged expectations:

- `hybridPolicy.test.js:42` sends reference date and reason intents to Gemini, then requires explicit confirmation: actual `[CANCEL_ORDER, CLARIFY]` excludes expected CONFIRM, REJECT_OR_CORRECT and SWITCH_LANGUAGE.
- `contextSafety7.test.js:75` ignores invented RESCHEDULE, ignores invented CANCEL_ORDER, ignores invented PREPAID: each expected one inference, actual zero.

Combined resolutionContrasts7 (27), resolutionSafety7 (33), resolutionDevelopment7 (3): 63/63. Frozen exact deterministic 33/34 (one COD abstention), mock hybrid 34/34; calls 0/1, zero unsafe proposals, incorrect or duplicate effects in either mode. No existing tests changed. No protected checks, database, external logs or live services. Next: `git status -sb` before independent verification and policy review.
