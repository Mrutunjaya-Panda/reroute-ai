---
phase: 5
plan: 2
completed_at: 2026-12-26
---

# Run D corrections C3–4

Two tasks completed offline. Both atomic commits confirmed with `git log -1 --oneline`.

- C3 `9b3d8af`: separated explicit language selection from script and Roman hints in language, local interpretation and orchestrator logic. Four-mode actions survive initial choice and mixed edits. Nine new synthetic controls failed before the fix. `node --test backend/test/runDIntent.test.js backend/test/runDConfirmation.test.js` passed 22/22.
- C4 `4166442`: local token matching, reattempt policy, orchestrator and localized prompts now retain independent absolute IST date and slot drafts, clear invalid components, and require fresh consent after edits. The pre-fix longest-form control observed +1 instead of +2. `node --test backend/test/runDSchedule.test.js backend/test/runDIntent.test.js backend/test/runDConfirmation.test.js` passed 34/34. Both scheduling reasons covered in both orders with frozen clocks, observed drafts, verified fake dispatch payloads, duplicate confirmation and rejection controls.

No deviations. Existing NLU routing and state transition helpers sufficed. Tests exercised the C2 observation seam, not aggregate replay. Recognition is deterministic with bounded vocabulary and ISO explicit dates; no general-language accuracy claim. No private inputs, live operations, official replay, push or phase verdict. Owner document left unstaged. Next: parent routes correction plan 3; consolidated regression remains C8.
