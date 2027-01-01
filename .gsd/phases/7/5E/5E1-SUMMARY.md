# 5E.1 — named approval routing

At `2a7f6b9`, fresh cancellation approvals reached a valid revision 1 but failed consent and repeated `CANCEL_ORDER`. Prepaid (revision 3) repeated `PREPAID`; reattempt (1) clarified. Address also failed local consent (baseline runtime probe stopped at an incorrect test assumption: address uses `action`, not `operation`). A recognized named return reached VERIFIED with one POST but `auditTurn` reported two violations because its one-argument predicate rejected the text.

`local.js` now recognizes complete affirmative instructions lexically; `orchestrator.js` scopes both consent and CONFIRM to the same validated live operation. Generic agreement and dispatch checks are unchanged. No evaluator, TMS or protected test edits.

One primary fix. `node backend/test/support/consent5E1Runtime.js <owned-mongod-pid>` on disposable 5A rerouteTest: **29/29** persisted synthetic cases, 12 verified single writes (6 refusal-coded returns), no repeat effects, 12 mismatches and 4 qualified replies without writes, one STOP opt-out. Zero audit violations or outbound/model attempts. Owned DB and logs removed. Serial `refusal5E` **14/14**; `policies-cod-refusal` **2/2** via Vitest. Bounded grammar only; frozen cohort and release verdict remain independent. Next: `git status -sb`.
