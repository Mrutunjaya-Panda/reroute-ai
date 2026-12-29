# Phase 7 — focused address repair (blocked)

Base `fbeded2`, local synthetic checks only. Task 1 (`4576a6b`): bounded identifiers, label and suffix parsing, guarded numbers, uncertainty and replacement resets. New parser contrasts 12/12.

Task 2 candidate (this commit): defer fallback until valid draft, compare the exact captured projection on consent, guard duplicate house prefixes and unsupported numeric edits. Initial synthetic test caught a bare numeric edit after an affirmative wrapper; corrected the guard and reran.

- Repair + flow: 41/41, including four exact multilingual single-effect projections, negative consent probes, and three local persistence/read-back paths.
- Policy + development: 28/28 tests, including all three formerly failing policy checks. Public development outcomes 16/16, exact and joint **14/16** (down from 16): two missing fields (English and Hindi), no wrong fields. Context city is not filled on incomplete or invalid drafts. Expected lookup 9/9, correct writes 9, unsafe 0.
- Legacy runDAddress: **18/23**, exit 1. Four plaintext confirmation assertions conflict with masking. The standalone PIN case now fails at lookup expectations: unsupported standalone digits do not establish a PIN slot. Historical tests unchanged.

No independent aggregate or release verdict. Task 2 remains blocked by legacy failures; reduced incomplete-draft recall and heuristic field boundaries need independent review. Next: `git log -1 --oneline` then parent-only evaluation.
