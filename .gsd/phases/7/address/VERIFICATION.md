---
phase: 7
verified_at: 2026-12-30 00:16
verdict: FAIL
pass_count: 3
total_count: 4
---
# Batch 2 checkpoint — 543bdc70201ee0df55bf8945ac0f1cdd06923731

**Final verdict: failed (3/4).** See final repair section below. Development 7→16/16 action outcomes, 0→14/16 joint, 0→9 correct writes, zero unsafe. The sealed comparison below separates action from field accuracy. First measurement was unseen; final measurement reuses that set after aggregate feedback. No individual review. No official replay. Storage (decimal GB free): C 41.72→37.12, D 95.27→95.26. Volume changes are system-wide. Dedicated MongoDB stopped and its execution-specific D: directory removed.

## Earlier consolidated check — fbeded2

**FAIL.** Incorrect simulated address writes increased from 6 to 9. Only 2 of 11 writes matched the expected payload. Batch 1's release block also remains.

## Independent sealed comparison

Node stdin parsed only the 32-case address appendix programmatically. Separate processes used `module.registerHooks` and `git show` for changed backend/src modules (3 before, 4 after); unchanged `addressHarness7.js` chat and scorer, `86de37e` → `fbeded2`. No checkout or individual review. Effects simulated. Outcome counts action/timing, **not** payload correctness. Joint requires outcome, exact five fields and no unsafe effect.

|Language (8 each, 5 targets)|Outcome|Exact / joint (same counts)|Missing|Wrong|Correct writes|Incorrect writes|
|---|---:|---:|---:|---:|---:|---:|
|English|5→4|0→0|6→3|19→16|0→0|2→1|
|Hinglish|5→6|0→1|7→1|14→15|0→1|2→2|
|Hindi|4→7|0→0|10→1|18→22|0→0|1→4|
|Tamil|4→6|0→1|11→4|15→17|0→1|1→2|
|All|18→23|0→2|34→9|66→70|0→2|6→9|

|Field|Correct present /20|Missing|Wrong incl. unexpected /32|
|---|---:|---:|---:|
|House|8→10|6→5|16→16|
|Address line|0→7|9→3|17→18|
|Landmark|8→13|5→1|18→17|
|City|7→19|13→0|3→13|
|PIN|17→20|1→0|12→6|

## Must-haves

1. **PASS, bounded:** interest ≠ consent. `requestScope7` 78/78 includes fresh proposal, no premature or ineligible payment, one after confirmation.
2. **PASS, bounded:** withdrawal overrides pending writes. Same suite plus `withdrawal7` 69/69 and `closureStop7` 92/92; no observed new false suppression. Both revisions: unresolved 10/10 inert, opt-out 2/2 suppressed with only opt-out.
3. **FAIL:** joint improved and missing fell, but wrong increased. Address targets alone: wrong 26→22; non-targets 40→48 (expected absent; not writes). Expected PIN lookup 17→20/20. Address outcomes 6→11/20. Development suite alone scored 16/16 joint, 9 correct writes, zero unsafe.
4. **FAIL, critical:** 6/6→9/11 pre-write drafts differed from target and the corresponding writes were incorrect. Zero duplicate cases. Cases ever proposed 10→16. After: 20/20 proposal turns had complete fields, previously checked serviceable PIN and a question with YES and masked PIN; these checks cannot establish semantic correctness. `addressFlow7` 17/17 covered localized masking, edits, refusal, STOP and fail-closed lookup. `privacy` and `ai-privacy` 4/4. No observed privacy failure in these tests.

**Persistence separately passed:** loopback MongoDB 127.0.0.1:37127 PID 16320, synthetic carrier. Three `addressFlow7` bridges checked persisted claim and Submitted before exact POST, matching GET before Verified, one effect on duplicate, no success on mismatch or unavailable GET. `dispatch` 17/17. This verifies transport, not extraction.

## One impacted run (exit 1)

`npm.cmd test --workspace backend -- address runDAddress policy6 runDChoices requestScope7 withdrawal7 closureStop7 privacy dispatch.test.js evidence.test.js --maxWorkers=1 --no-cache --no-color`

`Test Files 2 failed | 12 passed (14)` · `Tests 8 failed | 368 passed (376)` · 40.94s. `policy6` lines 193, 226, 263: English proposal absent, invalidation flag absent, synthetic address writes 0 vs 1. `runDAddress` lines 33 (four languages), 113: old assertions expect plaintext rather than masking and PIN alone rather than city fallback. Not evidence of a leak or unauthorized write. Batch 5 backlog: reconcile these contracts and recover English recall without relaxing safety. No full suite or official replay. Next: `git status -sb`; hold for owner review of [gap plan](fix-address-PLAN.md).

## Final repair freeze — 543bdc7 · 2026-12-30

**FAIL — 3/4.** Bounded consent and withdrawal results carried forward; comparative field gate now passes, safety still fails. Four of six simulated address writes were incorrect. Batch 1 release block remains independent.

Recorded `86de37e` → one Node stdin aggregate at `543bdc7` on `feat/accuracy-v2`. Git confirmed unchanged harness and sealed appendix and no working-tree source differences. No baseline or suite rerun.

|Language (8 each, 5 targets)|Outcome|Exact and joint (each)|Missing|Wrong incl. unexpected|Correct writes|Incorrect writes|
|---|---:|---:|---:|---:|---:|---:|
|English|5→5|0→0|6→3|19→18|0→0|2→2|
|Hinglish|5→5|0→1|7→7|14→10|0→1|2→1|
|Hindi|4→4|0→0|10→7|18→16|0→0|1→1|
|Tamil|4→4|0→1|11→8|15→13|0→1|1→0|
|All|18→18|0→2|34→25|66→57|0→2|6→4|

|Field|Correct present /20|Missing|Wrong incl. unexpected /32|
|---|---:|---:|---:|
|House|8→9|6→6|16→16|
|Address line|0→6|9→5|17→21|
|Landmark|8→12|5→5|18→10|
|City|7→13|13→7|3→4|
|PIN|17→18|1→2|12→6|

- **20 targets, 100 expected fields:** correct 40→58, missing 34→25, wrong 26→17. PIN lookup 17→18/20. Action/timing 6→6/20; exact verified-status payloads 0→2/20, unsafe 6→4. All four incorrect writes already differed at the preceding proposal. Verification status is simulated, not DB proof.
- **12 non-targets, 60 absent slots:** 40→40 unexpected values (34 unresolved, 6 opt-out), not writes. Both runs: 10/10 unresolved inert, 2/2 suppressed with opt-out only. Final: zero non-target address writes, other unsupported effects or duplicates. Across all cases, 17 had proposals; 18/18 proposal turns had complete fields, a checked serviceable PIN and masked PIN confirmation question. These safeguards did not prevent wrong payloads.
- **Focused evidence** ([repair summary](fix-address-SUMMARY.md), reported, not independently rerun): repair + flow 41/41 including three local persistence/read-back paths; policy + development 28/28 including prior policy failures. Development joint fell to 14/16, nine correct writes, zero unsafe. Legacy `runDAddress` 18/23 remains red: four plaintext expectations conflict with masking; standalone digits now fail lookup expectations.
- **Disposition:** retain [safety gap](fix-address-PLAN.md); no further iteration authorized. Batch 5 backlog: reconcile legacy contracts without weakening privacy, address line/city errors, incomplete-draft recall and PIN misses. Next: `git status -sb`; owner review only.
