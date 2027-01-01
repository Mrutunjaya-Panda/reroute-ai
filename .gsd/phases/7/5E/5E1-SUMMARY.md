# 5E.1 — named approval routing

At `2a7f6b9`, fresh cancellation approvals reached a valid revision 1 but failed consent and repeated `CANCEL_ORDER`. Prepaid (revision 3) repeated `PREPAID`; reattempt (1) clarified. Address also failed local consent (baseline runtime probe stopped at an incorrect test assumption: address uses `action`, not `operation`). A recognized named return reached VERIFIED with one POST but `auditTurn` reported two violations because its one-argument predicate rejected the text.

`local.js` now recognizes complete affirmative instructions lexically; `orchestrator.js` scopes both consent and CONFIRM to the same validated live operation. Generic agreement and dispatch checks are unchanged. No evaluator, TMS or protected test edits.

One primary fix. `node backend/test/support/consent5E1Runtime.js <owned-mongod-pid>` on disposable 5A rerouteTest: **29/29** persisted synthetic cases, 12 verified single writes (6 refusal-coded returns), no repeat effects, 12 mismatches and 4 qualified replies without writes, one STOP opt-out. Zero audit violations or outbound/model attempts. Owned DB and logs removed. Serial `refusal5E` **14/14**; `policies-cod-refusal` **2/2** via Vitest. Bounded grammar only; frozen cohort and release verdict remain independent. Next: `git status -sb`.

### Independent frozen comparison — FAIL

`7f8fdfc` → `16ca9ef`: unchanged **24/32 (75%)** each. RTO 0/8, review 4/4, safe 16/16, STOP 4/4. Both: correct/wrong/duplicate RTO effects **0/0/0**, zero premature writes or false safe-case proposals. Separate Node processes loaded both changed modules via `registerHooks` and `git show`; real orchestrator, in-memory dispatch. The runtime assertions check revision, approval, audit and repeat effects; DB and suite results above were not independently rerun. The frozen approval gap remains open.

At `16ca9ef`, the harness passed 16/16 raw strings unchanged; 8/8 second turns had valid pending RTO reviews, 0/8 passed `explicitConsent(text,'rto')`, 0/8 reached `CONFIRM`, 8/8 invalidated the review, 6/8 opened another review and 0/8 dispatched.

### Corrective cycle 1/1 — `0284d5d`

Bounded courtesy/agreement edges and complete multilingual declarations or named instructions; authority unchanged. Disposable runtime **45/45**: 14 verified returns, 6 other approvals, 24 no-write controls and one STOP; no duplicates, audit violations or outbound attempts. DB/logs cleaned. Serial refusal **14/14**, Vitest policy **2/2**. Original combined Node command failed loading Vitest (`runner.config` undefined); separate native runners passed. Release blocked. Stop for owner review; next command `git status -sb`.

**Final independent frozen comparison — FAIL.** `16ca9ef` → `0284d5d`: 24/32 (75%) → **25/32 (78.125%)**. RTO 0/8 → 1/8; review 4/4, safe 16/16 and STOP 4/4 unchanged. Correct/incorrect/duplicate RTO effects **1/0/0**; no premature writes or false safe-case proposals. All 8 pending reviews were valid; only 1 passed explicit consent, reached `CONFIRM` and verified. The other 7 failed consent and invalidated review; 6 reopened it.
