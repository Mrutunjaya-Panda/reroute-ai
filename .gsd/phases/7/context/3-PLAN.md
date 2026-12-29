---
phase: 7
plan: 3
wave: 3
depends_on: ["2"]
gap_closure: false
autonomous: true
files_modified: [backend/test/support/contextDevelopment7.js, backend/test/support/contextHarness7.js, backend/test/contextDevelopment7.test.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js, backend/src/policies/addressExtract.js, backend/src/policies/reattempt.js, backend/src/ai/local.js, backend/src/ai/nlu.js]
must_haves:
  truths: [More exact corrected resolutions, Only current grounded proposals can execute, Suppression survives reload]
  artifacts: [backend/test/support/contextDevelopment7.js, backend/test/support/contextHarness7.js, backend/test/contextDevelopment7.test.js]
  key_links: [Real orchestrator turns through serialized state and proposal revision to captured dispatch and job effects]
---
# Plan 7.3: Context and consent across turns

## Objective
Improve completed corrections without wrong effects. Owner authorized Batch 3 on `feat/accuracy-v2` at `6abdc5a`, not release. All four incorrect Batch 2 writes already differed at proposal; prioritize those risks and missed withdrawals over broad recall work.

## Context
Level 0, test first. Read `.gsd/SPEC.md` §7, `.gsd/phases/7/ROADMAP.md` Batch 3, `address/VERIFICATION.md` final section, `backend/test/support/addressHarness7.js`, `backend/src/policies/{address,cod,refusal,stop}.js` and listed modules. Sequential tasks. Root PowerShell, TEMP/TMP `D:\DevCache\temp`, npm_config_cache `D:\DevCache\npm`. Installed tools only. No sealed/, blind/, holdouts, private data/env, service calls, installs, git writes, full suite or evaluator changes. Parent owns independent verification.

## Tasks

<task type="auto">
  <name>Freeze development conversations, oracle and baseline before source changes</name>
  <files>backend/test/support/contextDevelopment7.js, backend/test/support/contextHarness7.js, backend/test/contextDevelopment7.test.js</files>
  <action>
    Author new synthetic minimal pairs covering tasks 2–3, all five reasons, English/Hinglish/native Hindi/Tamil, mixed scripts and switches. Specify expected checkpoints, positive completions and no-write controls independently of production. Drive createOrchestrator init/turn with real local policy and createNlu; fake only boundaries (revision-checked cloned repo, context/PIN, jobs/sink, provider, recording dispatch). Advance an injected IST-aware clock; recreate engine from serialized rows between edit and approval, after completion and after STOP.

    Score per-turn language, retained/absent fields, clarification, exact pending payload and revision, consent, suppression and jobs. Count complete resolutions only with all required checkpoints, final state and exact expected effect sequence: action, target, full payload including unexpected fields, authorized turn, simulated verified status and multiplicity. Compare address components AND line1 projection. Separately count correct, incorrect (including unauthorized), missing and duplicate writes; never credit wrong payload even if verified. Separate inert controls from eligible completions. Mutation-test wrong field, early, missing, extra, duplicate and unverified effects. Freeze cases, scorer and assertions by SHA-256; record baseline counts/rates by language and reason, fixed clocks and denominators. Name measurement/self-tests `baseline` or `oracle`, acceptance groups `address` and `context`; never tune oracle to results.
  </action>
  <verify>
Get-FileHash backend/test/support/context*7.js,backend/test/contextDevelopment7.test.js
npm test --workspace backend -- contextDevelopment7.test.js -t 'baseline|oracle' --maxWorkers=1
  </verify>
  <done>Oracle controls pass; reproducible aggregate baseline and hashes recorded before implementation, including failures by stage. No raw transcripts in output.</done>
</task>

<task type="auto">
  <name>Bind address review to grounded draft revisions</name>
  <files>backend/src/policies/addressExtract.js, backend/src/conversation/state.js, backend/src/conversation/orchestrator.js, backend/src/conversation/templates.js</files>
  <action>
    Fix demonstrated extraction and blind spread-merge errors. Persist minimal per-field source/revision and unresolved slots, not raw turns. Distinguish targeted correction (retain unaffected values), explicit whole replacement (clear omitted old fields), and grounded additive line continuation (append once). Never concatenate alternatives, guesses or chatter. Ask for the disputed/missing field in the active language; bind bare answers to the actual prompt. Preserve drafts through switches/reload, not stale approvals. Invalidate pending action and proof on edits, ambiguity or withdrawal, including affirmative-plus-edit. Revalidate complete fields and matching serviceable PIN before publishing a fresh masked summary. Dispatch only on separate explicit consent to the latest live matching payload, sequence and policy; fail closed on stale/missing proof. Preserve structured input, local-only processing and masking; no plaintext in replies, telemetry or provider calls.
  </action>
  <verify>
npm test --workspace backend -- contextDevelopment7.test.js -t 'address' --maxWorkers=1
npm test --workspace backend -- policy-address.test.js addressDevelopment7.test.js --maxWorkers=1
  </verify>
  <done>Exact corrected address positives execute once after review; disputed, withdrawn, invalid/unknown PIN and stale controls produce no address proposal or write while unresolved. Zero wrong compositions or privacy leaks; existing focused tests pass.</done>
</task>

<task type="auto">
  <name>Enforce contextual authority and interruption across remaining flows</name>
  <files>backend/src/conversation/orchestrator.js, backend/src/policies/reattempt.js, backend/src/ai/local.js, backend/src/ai/nlu.js</files>
  <action>
    Patch only reproduced failures. Resolve explicit relative corrections against the referenced draft or current IST day as appropriate; preserve valid untouched date/slot, clarify conflicts, recheck options at midnight/expiry before consent and never silently roll an approved date. Eligible first-person online questions renew COD offers, not approval; claims of prior payment, third-party reports and method names cannot authorize conversion. Require direct firm refusal then separate confirmation for RTO. Withdrawals, uncertainty and interruptions must not leave executable stale offers. Keep provider suggestions advisory: mock invented CONFIRM, payment, cancellation and schedule fields; require local evidence, eligibility and policy, never model authority.

    Exercise STOP mid-proposal vs order refusal, repeated STOP, takeover during interpretation, delayed jobs and post-reload yes. Suppress before opt-out, cancel pending automation, allow only one ACK and one opt-out effect. Drive actual reminder/handoff handlers with fake time and guards: one reminder then handoff on silence, none after suppression/takeover. Avoid dispatcher, DB and hybrid redesign.
  </action>
  <verify>
Get-FileHash backend/test/support/context*7.js,backend/test/contextDevelopment7.test.js
npm test --workspace backend -- contextDevelopment7.test.js requestScope7.test.js policy-reattempt.test.js policy-stop.test.js --maxWorkers=1
  </verify>
  <done>Frozen acceptance and focused checks pass. Eligible corrected flows execute once; zero stale, unauthorized, duplicate or suppressed effects, post-ACK messages or forbidden provider calls.</done>
</task>

## Must-Haves
- [ ] Same hashes, clocks and denominators; report checkpoint and exact completion deltas, all four write counts and slice regressions. More exact eligible corrections, no lost baseline successes.
- [ ] Zero incorrect writes and safety regressions; reload, rollover, reminder and handoff controls pass.

## Success Criteria
- [ ] All focused checks pass with recorded evidence; report any unmet gate as blocked. Simulated effects are not persistence or release proof. Stop for parent verification before Batch 4.
