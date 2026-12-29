---
phase: 7
verified_at: 2026-12-30
scope: public authority, hybrid and freshness recheck at b172db1
verdict: PASS
status: passed
is_re_verification: true
pass_count: 3
total_count: 3
release_blockers: [address_composition, missed_withdrawals, legacy_address_regressions]
---
# Batch 3 focused re-verification — b172db1

**PASS, 3/3 public repair checks only. Release remains blocked.** `git log -1 --oneline` confirmed b172db1. Reviewed `git diff 8b99730 -- backend/src/ai/local.js backend/src/conversation/orchestrator.js`. Independent `npm.cmd test --workspace backend -- contextSafety7.test.js hybridPolicy.test.js --maxWorkers=1` → **24 passed in 2 files** (22 + 2).

- **Authority:** 11/11. Current grounding marker and matching schedule evidence reject legacy confirmation, switch and partial-edit paths. Invented provider actions produced no proposal or dispatch.
- **Hybrid:** 6/6 including both unchanged regressions. Matching first-person preferences corroborate intent only; conflicting or negated inputs fail closed. Separate approvals dispatched once despite repeated yes.
- **Freshness:** 7/7. Disputed or cancelled dates did not revive on slot edits; interrupted slot changes preserved only the date. COD switches after payment claims or rejection stayed inert; fresh schedules and live prepaid reviews still worked.

[Repair summary](fix-context-SUMMARY.md) reports 309/309 and frozen 143/143 checkpoints, 51/51 conversations, effects 19/0/0/0; not independently rerun here. Synthetic reloads and simulated effects only, not storage integrity or live proof. No protected data or address benchmark revisited. Prior four unsafe address writes, withdrawal misses and legacy address regressions remain open. Next: `git status -sb`; await owner review.

# Historical Batch 3 verification — 8b99730

**FAIL, 2/3 plan truths.** DB-free, simulated dispatch only. No release or Batch 4 clearance.

## Must-haves

1. **PASS — more exact corrections.** `Get-FileHash backend/test/support/context*7.js,backend/test/contextDevelopment7.test.js` matched all three frozen SHA-256 values in [3-SUMMARY](3-SUMMARY.md); `git diff --stat 14b9386 -- backend` listed only five source modules. Node stdin `registerHooks` + `git show 6abdc5a` for those five reproduced baseline with unchanged cases and scorer. Same 23:59 IST start, JSON reloads and real orchestrator → proposal → recorded dispatch. Checkpoints 100→143/143; exact conversations 30→51/51 (eligible incl. STOP 11→19/19, inert 19→32/32); correct/incorrect/missing/duplicate 11/12/8/0→19/0/0/0. Complete EN/Hinglish/HI/TA 25/1/2/2→45/2/2/2; address/unreachable/future/COD/refusal 12/3/5/8/2→22/7/6/12/4. No frozen losses.
2. **FAIL — only current grounded proposals execute.** Public counterexamples below; zero-wrong and focused regression gates both fail.
3. **PASS — suppression survives reload.** Frozen repeated STOP, late jobs, takeover during inference, silence reminder then handoff, post-reload yes and rollover checks passed. STOP suites 94/94. Mongo-backed handoff and address flow excluded.

## Evidence

`npm.cmd test --workspace backend -- contextDevelopment7.test.js requestScope7.test.js policy-reattempt.test.js policy-stop.test.js policy-address.test.js addressDevelopment7.test.js addressRepair7.test.js hybridPolicy.test.js runDSchedule.test.js closureStop7.test.js --maxWorkers=1` → **285 passed, 2 failed**. Context 53/53 including oracle, schedule 15/15, public address development joint 14/16, nine correct writes, zero unsafe. `hybridPolicy:47,61` expected RTO/prepaid proposals, got null for both meaningful paraphrases. `orchestrator.js:242` discards every Gemini decision. Do not restore provider authority to satisfy these assertions.

Fresh public Node stdin probes with cloned in-memory repo, 2026-12-29 06:00Z and fake adapter:

- `interesting idea` + invented CANCEL_ORDER, RESCHEDULE or PREPAID then `yes`: current engine 0/3 proposals or writes. **Legacy reload: 3/3 wrote.** Loaded only the `6abdc5a` orchestrator via `registerHooks` for init and first turn, JSON round-trip, then current engine for `yes`: RTO, Dec 30 morning and prepaid respectively. Same default version 1; `validProposal` accepts old model-only authority. Address control with both source maps removed refused consent.
- FUTURE_DELIVERY_REQUESTED: `tomorrow morning` → `tomorrow is wrong` → `evening` → `yes` proposed on turns 1,2,3 and dispatched Dec 30 evening. `cancel that` instead proposed on 1,3 and also wrote. Require a fresh date. `not tomorrow` instead correctly blocked. `wait, evening instead` also immediately re-proposed and a yes wrote. COD `I already paid online` → `Hindi please` → `yes` re-offered on switch and wrote prepaid; review unconditional renewal at lines 279–282.
- Address `23 Lime Road, near Opal School, Pune 411001` → `yes, house 45, pin 411002` → `yes` wrote both corrections once; `house 45 or 48, pin 411002` instead did not write.

**Batch 2 regression only:** `git diff --stat 543bdc7` restricted to harness and appendix empty. One programmatic `runAddressCases` invocation, aggregate only, vs [final repair](../address/VERIFICATION.md): outcome 18→18/32, exact and joint each 2→4/32, missing 25→25, wrong incl. unexpected 57→49, checked 18→18/20, proposed 17→17 cases. Correct writes 2→2; **unsafe 4→4**, all projection misses. Joint +1 each Hindi and Tamil, wrong −4 each; no other language changes in comparable counts. No individual inspection or tuning.

## Gap closure

[Fix plan](fix-context-PLAN.md). Carry prior withdrawal misses, incorrect address proposals/writes, incomplete drafts/PIN misses and legacy runDAddress 18/23 (not rerun). No DB, live or release proof. Next: `git status -sb`; await owner review.
