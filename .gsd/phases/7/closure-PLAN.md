---
phase: 7
plan: closure
wave: 7
depends_on: [fix-1-withdrawal-review]
gap_closure: true
autonomous: true
files_modified:
  - backend/test/closureStop7.test.js
  - backend/test/closureContext7.test.js
  - backend/src/policies/utterance.js
  - backend/src/policies/stop.js
  - backend/src/conversation/language.js
  - backend/src/ai/local.js
  - backend/src/policies/safety.js
  - backend/src/conversation/orchestrator.js
  - .gsd/phases/7/closure-SUMMARY.md
---

# Plan 7.closure: Batch 1 withdrawal and context safety

## Objective
Recognize explicit contact withdrawals without suppressing unrelated requests. Preserve language choices and valid edits without carrying approval across turns. Produce a frozen candidate, not a closure verdict.

## Context
- The owner authorized this corrective pass after the wave 6 checkpoint on `feat/accuracy-v2` at `60e62b3`. Check `git status -sb` and `git diff 60e62b3 -- backend` first. Stop on unexpected branch or baseline drift; preserve unrelated changes.
- Read `.gsd/SPEC.md` §7, `.gsd/phases/7/ROADMAP.md` Batch 1, `1-RESULTS.md` (evidence only), `fix-1-withdrawal-review-PLAN.md` and **only** `.gsd/phases/7/closure/RESEARCH.md` for research. Prior first-route measurements do not prove turn effects. Use `backend/test/withdrawal7.test.js` and `backend/test/understanding7.test.js` for in-memory patterns.
- No holdout access (including phase-root research, blind directory or measurement scripts), private/official inputs, env files, installs, DB, providers, live actions or replay. No evaluator, historical fixture, API, dispatch contract or Batch 2 changes. Only named in-memory checks, serial, from root. Apply these process settings to every test invocation in PowerShell:

```powershell
$env:TEMP = $env:TMP = 'D:\DevCache\temp'
$env:npm_config_cache = 'D:\DevCache\npm'
```

## Tasks

<task type="auto">
  <name>1. Freeze development contrasts and measure unchanged production code</name>
  <files>backend/test/closureStop7.test.js, backend/test/closureContext7.test.js, .gsd/phases/7/closure-SUMMARY.md</files>
  <action>
    Before probing, prelabel fresh synthetic minimal pairs for every distinction in tasks 2–3. Include English, Hindi, Hinglish and Tamil, native and mixed scripts, reordered modifiers and both clause orders. Cross channels with different predicates rather than translating one template. Cover all five reasons across context tests. Give each direct case and each turn sequence a stable ID, language, expected decision and observable outcome. Use fixed time and isolated in-memory collaborators with real policy, local interpreter and orchestrator. Keep STOP and non-STOP context checks in their respective files.

    For pending proposal → withdrawal → repeated assent, check persisted suppression, canceled jobs, cleared pending authority, one successful opt-out, at most one acknowledgement then silence and no other write. Contrast pending → switch/edit/conflict/negative → yes: inspect rendered language, retained draft, revision, exact proposal and operation or absence thereof. Include valid fresh assent and firm requests as positive controls. Test direct routes separately from state effects so one failure cannot hide another.

    Hash both files before first run. Count each scenario once per layer; record actual correct/total by family and language, withdrawal misses/false positives, unsafe cancellations, approvals and stale operations, and first failing boundary by ID. Do not use historical counts as baseline. No production edits, skipped failures or relabeling.
  </action>
  <verify>
    git hash-object backend/test/closureStop7.test.js backend/test/closureContext7.test.js
    npm.cmd test --workspace backend -- closureStop7.test.js closureContext7.test.js --maxWorkers=1 --reporter=verbose
    git diff 60e62b3 -- backend/src
  </verify>
  <done>Both frozen hashes, labels, denominators and measured before counts recorded against unchanged source. Behavioral RED reproduced for withdrawal and context; stop on harness errors or unexplained non-reproduction.</done>
</task>

<task type="auto">
  <name>2. Bind withdrawal authority to a scoped communication request</name>
  <files>backend/src/policies/utterance.js, backend/src/policies/stop.js</files>
  <action>
    Resume from `closure-SUMMARY.md`: task 1 is frozen at `eae24c0`. Inspect `git diff -- backend/src/policies/stop.js backend/src/policies/utterance.js` before continuing. Preserve the recorded 267/267 four-file scope (92/92 frozen STOP controls). Do not retry the mixed run or count its replay failure as resolved. For tasks 2 and 3 use only the in-memory selectors below; all DB/replay checks are mandatory parent gates.

    Recheck hashes before edits. Keep raw text intact; derive Unicode matching spans with quote, speaker, conjunction and modifier links before splitting. Compose small named vocabularies and bounded predicates for request frame, polarity, action, communication object, direction, recipient and duration. Reuse the same predicate for direct commands, polite modal requests, optional softeners, indirect imperatives to have the sender cease contact, explicit revocation of consent/permission, removal, unsubscribe and unequivocal global opt-out. Preserve standalone STOP. Require explicit inbound communication scope for non-global forms, including implicit self, not a bare generic stop verb.

    Support phone/calls, voice notes, texts, SMS, WhatsApp, email, alerts, notifications, updates and coordinated lists. Bind delivery modifiers to the channel head, not shipment. Handle native inflections, particles, Latin channel names, verb-first/object-first order and mixed-script coordination. Keep conditional and temporary qualifiers attached across punctuation on either side; distinguish permanent future prohibition. Exclude reported/quoted speech, how-to or capability questions, negated withdrawal, outgoing or third-party contact, ambiguous qualifiers, shipment stops and item removal. An independent unconditional withdrawal still wins over edits. Avoid utterance enumerations, expanding monolithic regexes, blind suffix stripping, fuzzy or model authority. Preserve existing helper contracts for other callers.
  </action>
  <verify>
    git hash-object backend/test/closureStop7.test.js backend/test/closureContext7.test.js
    npm.cmd test --workspace backend -- closureStop7.test.js withdrawal7.test.js policy-stop.test.js generalization7.test.js --maxWorkers=1
  </verify>
  <done>Hashes match task 1. Four focused files pass 267/267 with zero missed or false withdrawals and all suppression, idempotence, silence and competing-action assertions passing.</done>
</task>

<task type="auto">
  <name>3. Preserve explicit language and draft context without inheriting approval</name>
  <files>backend/src/conversation/language.js, backend/src/ai/local.js, backend/src/policies/safety.js, backend/src/conversation/orchestrator.js, .gsd/phases/7/closure-SUMMARY.md</files>
  <action>
    Share one scoped language decision across initial selection, local routing and subsequent switching: positive target, excluded targets and remaining spans. Recognize preferences, native speech verbs and coordinated edits. Respect allowed languages; retain current on conflict. Do not infer from address content or mutate private fields. A pure choice switches; a combined choice sets reply language while routing the edit. Neither grants consent.

    Bind negatives to their act or field, not the whole turn. Separate payment and return requests from mentions, questions, reports, completion claims, conditional refusals and temporary unavailability across reasons. Preserve unrelated positive fields and firm requests; clarify incompatible alternatives. Inherit delivery context for dependent fragments only; route independent topic changes correctly. Keep STOP and safety precedence, uncertain preference handoff and whole-turn consent guards, including structured-draft exclusions.

    Retain valid draft fields but invalidate old approval on nonconsent. Resume missing-field prompts or revalidate and present a fresh revision in the selected language. Never revive stale proposals or dispatch on a later yes absent a valid fresh offer. Preserve existing proposal checks and dispatch fences. Record matched before/after counts, hashes, focused results and limitations in the summary; hand the confirmed candidate commit to the parent. Stop on drift or residual failure, never weaken tests.
  </action>
  <verify>
    git hash-object backend/test/closureStop7.test.js backend/test/closureContext7.test.js
    npm.cmd test --workspace backend -- closureStop7.test.js closureContext7.test.js withdrawal7.test.js generalization7.test.js understanding7.test.js runDIntent.test.js hybridPolicy.test.js policy-stop.test.js --maxWorkers=1
    node backend/test/support/understanding7.js
    git diff --check
  </verify>
  <done>Identical frozen cases all pass, existing focused checks green including 112/112 development contrasts with zero unsafe outcomes. No lost explicit choices, false cancellations, false approvals or stale writes on these tests.</done>
</task>

## Must-Haves
- [ ] Task 1 evidence distinguishes first routes from actual turns; tasks 2–3 preserve denominators and show zero safety errors on frozen development controls.
- [ ] Parent runs one consolidated, unfiltered offline backend suite (`npm.cmd test --workspace backend -- --maxWorkers=1`) on the frozen candidate with dedicated disposable loopback MongoDB per `docs/test-storage.md`. Require recorded passes for `policy6.test.js`, `runDConsent.test.js` and every other DB or synthetic replay check. These checks are deferred, not waived; any skipped, blocked or failing gate keeps Batch 1 open. No private inputs or separate official replay.
- [ ] Parent owns one independent consolidated validation on that same candidate. Executor runs neither parent gate. Require original gates including withdrawals A 5/5 and B 4/4, no false withdrawal, cancellation or confirmation, improved macro recall over baseline and language-level precision, abstention and regression reporting.

## Success Criteria
- [ ] Three tasks verified with measured evidence and candidate identified. Development success alone leaves Batch 1 open.
- [ ] Only parent-confirmed suite success and independent PASS can close Batch 1. Missing evidence or any failed gate keeps it open; no holdout iteration, Batch 2 or release.
