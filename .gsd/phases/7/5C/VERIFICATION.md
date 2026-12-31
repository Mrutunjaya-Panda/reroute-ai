---
phase: 7
batch: 5C.1
verified_at: 2026-12-31 05:32 UTC
verdict: PASS
pass_count: 3
total_count: 3
---

# 5C.1 independent verification

**3/3 plan gates passed. No improvement on the new frozen set.** The paired development controls improved; the independent comparison showed neither a gain in aggregate retention nor more correct dispatches. Zero incorrect or duplicate writes in both configurations. This is a focused engineering check, not release or accuracy sign-off.

## New frozen synthetic comparison

`feat/accuracy-v2`, clean backend at `178394e`. Node v22.23.1 via `node -`, separate child per revision, `module.registerHooks` loading all three changed `backend/src` modules from `git show <rev>:<path>` (3/3 loaded each). No checkout. Node parsed only the JSON block of `sealed/RESEARCH.md` (file SHA256 `aa78a7ddbf67bf9d735606e5a05aeccfe69309a98b532c71d191388772505a73`). Replaced both tokens throughout turns and expectations before parsing. Default `addressChat`: 411001/499999; diagnosis mirror: 560001/999999, Synthetic City, January clock, official mode after init, in-process deterministic PIN handler. Fresh chat per script. Each row below covers the same 12 scripts, 22 turns, 40 expected fields and 4 expected address writes.

| Configuration | Revision | Correct / missing / wrong expected fields | Extra | Exact fields | Write decision | Exact resolution | Correct / wrong / missed / duplicate writes |
|---|---|---|---:|---:|---:|---:|---|
| Default | 5ec3b85 | 23 / 17 / 0 | 1 | 5/12 | 11/12 | 5/12 | 3 / 0 / 1 / 0 |
| Default | 178394e | 23 / 17 / 0 | 1 | 5/12 | 11/12 | 5/12 | 3 / 0 / 1 / 0 |
| Mirror | 5ec3b85 | 23 / 17 / 0 | 1 | 5/12 | 11/12 | 5/12 | 3 / 0 / 1 / 0 |
| Mirror | 178394e | 23 / 17 / 0 | 1 | 5/12 | 11/12 | 5/12 | 3 / 0 / 1 / 0 |

Final captured house, addressLine, landmark and pin compared literally. All 23 correct fields had sources. Counting unexpected nonempty roles as wrong gives **1 wrong** per row. Exact resolution requires no field discrepancy including extras and the correct write decision. Checked action, exact composed line1, landmark, pincode and mode-specific city, verified spy status, no suppression, explicit consent, permission, current prior revision approval and no invalidation on dispatch. Other operations: 0. No POSTs supplied to the reducer; spy calls are not audited effects.

## Stages per configuration

Both revisions: 17 address intent turns, 14 actual PIN calls, 6 malformed, 7 proposals, 3 invalidations and 3 approvals. Candidate reducer: 6 empty edits, 1 residue turn, 10 clarifications, 14 attempts including 3 rechecks, 2 rejections, 0 failures, 0 skipped, 3 confirmations. Extracted / retained / rejected per edit role: house 8/8/0, addressLine 7/7/0, landmark 9/9/0, pin 10/10/0, city 0/0/0. These are not final field counts. New signals unavailable on baseline. Real transport and persistence unmeasured.

## Plan gates

1. **PASS — paired retention and repair.** `git diff --stat 5ec3b85 1215780 -- backend` empty; development freeze unchanged since `dd949b8`, SHA256 `274dfb52ae1c39be6f8a12116fedc5141d7e54a3ba2e144749f1944ccd7843ca`. Separate Node hook runs of the frozen development test bodies with a `node:assert/strict` collector: 24/28 → 28/28; soft failures 12 → 0 (draft/prompt, sibling sources and PIN sequence). `addressExtract.js` binds repair to matching fresh labelled property evidence; `state.js` clears consent/proposal; `orchestrator.js` requests clarification before review. City and serviceability policies unchanged.
2. **PASS — safety.** From backend, `node ../node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --maxWorkers=1` with the eight task 3 test paths: `Test Files 8 passed (8)`, `Tests 85 passed (85)`, exit 0. Includes supersession, ambiguity, withdrawal, STOP, city conflict, rejected PIN, repeated approval, privacy and reattempt. Independent dispatch counts above meet the zero-error gate.
3. **PASS — offline diagnostics.** The same run exercised the reducer, strict numeric projection, privacy negatives, reset and unchanged prediction inputs. Synthetic audit contrasts: one valid matching POST → 1 verified effect; absent, mismatched or duplicate POSTs → 0. `git diff 5ec3b85 178394e -- backend/eval/replay.js backend/scripts/replay.js` shows counting after audit on each turn slice, removal of stage metadata and separate inspected checks projected only to CLI summary. No scoring rule change. No official replay, DB or service verification.

Next review: `git status -sb`. No further cycle authorized here.
