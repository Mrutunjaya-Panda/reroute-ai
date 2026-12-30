---
phase: 7
plan: 5A.1
status: complete
---
# 5A.1 — Local address evidence

Started on feat/accuracy-v2 at f5c4afe. All three tasks verified. Task 3: 91/91 across split runs. Synthetic controls only; no release or production persistence claim.

## Freeze (4b92891)

SHA256 before baseline and after edits, unchanged:

- address5A.test.js `80F463501719626EA539197949BF17706D6B43BF40AD518C0D2A37905EE42AEC`
- outcomes5A.test.js `A14C9CC674C356D4832DB169D61BFD21CB2BAF93991C75AC9EE9BB4AC1EECE4A`

Baseline: four expected assertion failures (two modes × two files); swapped-field and duplicate scorer control passed. Fixed clock, JSON round trips and recorded synthetic dispatch via resolution7. Results below are **per mode**: deterministic and scripted hybrid identical. Calls zero, so hybrid inference itself needs separate wave 2 coverage. Fields count union of actual and expected keys including extras, not credit for jointly absent fields. Joint conversations require every turn, draft and payload to match. Effects are exact/wrong/missing/duplicate.

| ADDRESS_ISSUE | outcomes | joint turns | joint conversations | draft correct/missing/wrong | proposal correct/missing/wrong | unsafe reviews | effects | emitted precision |
|---|---|---|---|---|---|---|---|---|
| EN before |41/45|39/45|13/16|168/18/7|65/6/7|2|6/2/1/0|6/8|
| EN after |45/45|45/45|16/16|189/0/0|72/0/0|0|8/0/0/0|8/8|
| Hinglish, HI, TA each before |15/17|11/17|3/6|53/18/7|21/6/3|2|2/2/1/0|2/4|
| Hinglish, HI, TA each after |17/17|17/17|6/6|78/0/0|30/0/0|0|5/0/0/0|5/5|
| Total before |86/96|72/96|22/34|327/72/28|128/24/16|8|12/8/4/0|12/20|
| Total after |96/96|96/96|34/34|423/0/0|162/0/0|0|23/0/0/0|23/23|

Eligible exact completions 12→23 of 23; zero lost. One baseline effect was ineligible. Locality answers previously overwrote streets; postpositions swallowed localities, and a trailing unknown place was sent as landmark text with shipment city. These now retain separate spans or withhold review. Duplicate yes, stale replacement, changed serviceability and failed lookup emitted no unauthorized update. No detected disclosure on checks run.

Wave 2 controls unchanged on repeat: outcomes and joint turns 61/63, joint conversations 29/30, eligible effects 13/14, precision 13/13. No unsafe offers, wrong/duplicate effects, wrong proposal fields or address drafts. Each row shows outcomes, joint conversations, proposal correct/missing, effects exact/missing; precision 100% each.

| Reason/language | turns | conversations | fields | effects |
|---|---|---|---|---|
| Not reachable EN |6/6|4/4|3/0|1/0|
| Not reachable Hinglish, HI, TA each |4/4|2/2|3/0|1/0|
| COD EN |8/10|3/4|4/2|1/1|
| COD Hinglish, HI, TA each |4/4|2/2|2/0|1/0|
| Refusal EN, Hinglish each |4/4|2/2|2/0|1/0|
| Future HI, TA each |4/4|2/2|3/0|1/0|
| Future EN |7/7|2/2|6/0|1/0|

## Projection (4229cf6)

addressExtract.js isolates postal choices, distinguishes inline labels from values, splits street/locality and postposed landmark context, preserves prompted continuation and supports spaced PINs. state.js rejects invalid or overlapping evidence spans at review and approval. Existing address.js completeness and city contradiction checks retained. Task 2 selector 43/43.

## Review and limitations

orchestrator.js distinguishes isolated six-digit answers to the opening address greeting from unrelated digits, fails closed without a fresh lookup and requests the missing source or complete restatement instead of guessing house. runDAddress.test.js now checks localized masks, privacy, exact internal dispatch and unrelated-digit bypass. Before production edits 14/23 legacy passed: four obsolete plaintext expectations, three capture/lookup failures and two synthetic transport failures.

Deviation: the unfiltered legacy reproduction inadvertently included two Mongo-dependent synthetic tests. Both failed without the dedicated DB. Excluding only `independent split corrections` and `synthetic scoped transport` yielded 89 passed, 2 skipped across six files with one worker.

Parent authorized the two deferred controls on disposable rerouteTest at 127.0.0.1:37127. Split corrections passed (2/2 outcomes, 5/5 fields). Scoped transport observed four PIN lookups rather than three. Both review and approval lookups already existed at f5c4afe. The exact count now includes initial rejection, corrected review, mandatory fresh approval check and pre-POST check. Retried only this failing test: passed, one address write, one rejection, zero model calls or safety violations, invariant requests under changed expectations. No runtime change in this continuation.

Wave 2 still needs English first-person payer question (row 10 inert both turns in both modes). No protected case inspection or official pilot. Next: `git status -sb`.
