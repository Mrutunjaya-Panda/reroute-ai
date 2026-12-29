# Batch 1 — synthetic regression probes

Compared `interpretLocal({reason,text}).decision` at `60e62b3` → `d1cd95e` via Node VM modules loaded recursively from `git show` in memory. References below are under `backend/src` at d1cd95e. These are local decisions, not executed actions; no holdout access or attribution of the aggregate gap.

## Restore narrowly

- **COD_NOT_READY:** `I will use UPI`, `UPI only`, `online payment is fine`, `yes, UPI`, `prepaid only` all PREPAID → REJECT_OR_CORRECT. `UPI please` still works. Accept anchored choices and explicit commitments, not generic method mentions. Bare `UPI` and `GPay` also lost; restrict those to a live choice prompt. Preserve rejection of `already paid via UPI` and the new block on `UPI or cash` (ai/local.js:155–168; conversation/orchestrator.js:431–432).
- **Same gate, multilingual:** `UPI se kar dunga`, `online payment karungi`, `यूपीआई से भुगतान करूंगी`, `ऑनलाइन भुगतान कर दूंगा`, `ऑनलाइन पेमेंट`, `ஆன்லைனில் பணம் செலுத்துவேன்` all PREPAID → REJECT_OR_CORRECT. Cover first-person future forms across genders and scripts; align option spelling with mention recognition (`आनलाइन पेमेंट` vs `ऑनलाइन पेमेंट`). Keep question and completion guards (ai/local.js:93–96,150–168).
- **CUSTOMER_REFUSED:** `return it to the driver`, `send it back with the courier` CANCEL_ORDER → REJECT_OR_CORRECT. Exempt only unambiguous recipient/transport complements of direct return commands from the global third-party veto; retain report, competing action and uncertainty checks (ai/local.js:117–130; conversation/orchestrator.js:445).
- **STOP:** `stop calling me, thank you`, `stop, thank you` OPT_OUT → null; `do not call me, thanks` still works. Allow bounded gratitude spans alongside `thanks`, not arbitrary extra clauses (policies/stop.js:94–114; conversation/orchestrator.js:123,182).

## Guard before broadening

- `send payment link, actually no` REJECT_OR_CORRECT → PREPAID. Negation now checks only payment-bearing spans. Veto standalone retractions without treating lack of cash as refusal (ai/local.js:156–168).
- `English or cancel my order` REJECT_OR_CORRECT → CANCEL_ORDER. Language removal drops `or`; preserve disjunction as ambiguity before stripping spans. `English or Hindi, send payment link` already returns null (conversation/language.js:68–101; ai/local.js:357–365; conversation/orchestrator.js:239).
- **CUSTOMER_UNAVAILABLE:** `tomorrow morning, no wait` and `tomorrow morning, not sure` RESCHEDULE with both fields null → tomorrow/morning. Block trailing withdrawals before merging; keep `no, tomorrow morning` and `not tomorrow morning, Friday evening` corrections. `tomorrow morning or Friday evening` remains null/null. No clear previously complete schedule lost in this sample (ai/local.js:329–343,373–379; conversation/orchestrator.js:413–416).

Next: verify proposal creation, invalidation and fresh consent in synthetic multi-turn tests; downstream outcomes not measured here.
