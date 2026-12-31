# Batch 5C.1 — targeted address repair

Candidate `178394e285c3d99d9fe149537a706c33d1b91c65` on `feat/accuracy-v2`, compared with `5ec3b85`. **Focused checks passed; independent recovery did not improve. Release remains blocked.**

## Changes

- [Diagnosis](DIAGNOSIS.md): a bare number with an unclassified property could erase unrelated labelled clauses before validation. `addressExtract.js` now separates a single bounded property from independently proven landmark, PIN and city clauses, and keeps two-word Hindi/Hinglish landmark markers intact. Competing destinations remain blocked.
- `state.js` and `orchestrator.js` start a fresh destination, invalidate prior approval and request clarification. The unresolved property fingerprint checks continuity only. Reuse requires fresh matching labelled house and line evidence. A PIN can reach lookup while the property remains incomplete. Review still requires a grounded, serviceable draft and execution requires current explicit approval. Incomplete or different evidence may require a full restatement.
- [SPEC §ADDRESS_ISSUE](../../../SPEC.md#L216) permits shipment city reuse when appropriate and requires clarification if missing or contradicted. `policies/address.js:29–36` already enforces this. An accepted PIN cannot override a contradictory city. No simulator, city policy or scoring changes.
- `eval/addressStages.js` counts fixed numeric keys on inspected offline turns. `scripts/replay.js` prints `addressStages` in the **console summary**, separate from scored JSON. Role rejections count nonempty candidates lost during retention; parser losses may instead appear as empty edits. Attempts include rechecks; address POSTs and audited verified effects are separate. No text, field values or identifiers in counters.

## Evidence per configuration

Default and replay-like runs had identical counts below. Each used the same scripts with mode-appropriate serviceability, city and clock. Do not pool them as independent observations.

| Measure | Before | Candidate |
|---|---:|---:|
| Development checks | 12/14 | 14/14 |
| Repair subset: sibling proofs | 0/4 | 4/4 |
| Repair subset: exact draft + clarification | 0/2 | 2/2 |
| Repair subset: PIN calls / reviews / exact simulated writes | 0 / 0 / 0 | 6 / 2 / 2 |
| Frozen expected fields correct / missing / wrong | 23 / 17 / 0 | 23 / 17 / 0 |
| Frozen unexpected nonempty fields | 1 | 1 |
| Frozen exact resolutions | 5/12 | 5/12 |
| Frozen correct / incorrect / missed / duplicate simulated writes | 3 / 0 / 1 / 0 | 3 / 0 / 1 / 0 |

[Frozen comparison](VERIFICATION.md): 22 turns per mode. Both revisions: 17 address intent turns, 14 PIN calls, 6 malformed, 7 proposals, 3 invalidations, 3 approvals. Candidate-only counters: 6 empty edits, 1 residue turn, 10 clarifications, 3 PIN rechecks included, 2 rejections, 0 failures or skips. Extracted/retained/rejected: house 8/8/0, line 7/7/0, landmark 9/9/0, PIN 10/10/0, city 0/0/0. These count edits, not final fields. Three dispatch calls per mode; spy runs lack transport POSTs and audited effects. Separate reducer controls verified one valid effect and zero for absent, mismatched or duplicate requests.

[Development evidence](1-SUMMARY.md): 85/85 focused tests passed across eight files, including STOP, consent, stale proposals, repeated approval, privacy, invalid PIN, ambiguity and reattempt. Zero incorrect simulated writes. No DB-backed idempotency or persistence run, official replay or full regression. The owner’s prior 97/97 reattempt result remains unverified for this candidate. Six empty edits and the missed write remain unresolved; the holdout does not establish broader gains.

## Owner-only replay

Use the [isolated setup and cleanup](../5A/RESULTS.md#owner-only-deterministic-replay) from repo root on D: with disposable `rerouteTest` at `127.0.0.1:37127`. Replace its revision check with `git diff --quiet 178394e -- backend package-lock.json package.json` and its replay line with:

```powershell
node backend/scripts/replay.js --mode official-deterministic --conversations local-evaluation/run-d/inputs.jsonl --gold local-evaluation/run-d/gold.jsonl --out local-evaluation/run-d/aggregate-p7-5c1-178394e.json
```

Keep the console `addressStages` object alongside sanitized aggregate totals. Compare with 190/300 outcomes, 202/461 fields, 117 recovery proxies, four PIN lookups and zero address writes. Stop for owner review.
