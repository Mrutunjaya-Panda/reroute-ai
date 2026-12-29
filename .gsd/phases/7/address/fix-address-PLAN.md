---
phase: 7
plan: fix-address
wave: 1
depends_on: []
gap_closure: true
autonomous: true
files_modified: [backend/src/policies/addressExtract.js, backend/src/policies/address.js, backend/src/conversation/orchestrator.js, backend/test/addressRepair7.test.js]
must_haves:
  truths: [Grounded five-field drafts, No stale or unsupported writes, Masked fresh confirmation]
  artifacts: [backend/test/addressRepair7.test.js]
  key_links: [addressEdit → captured → validated proposal → confirmed TMS projection]
---
# Batch 2 repair — address write safety

## Objective
Repair extraction and proposal grounding on `feat/accuracy-v2` from `fbeded2`. VERIFICATION.md gaps 3–4: 70 wrong fields and 9 incorrect simulated writes despite complete proposals. Check content, not just action timing.

## Context
Read `.gsd/SPEC.md`, `.gsd/phases/7/ROADMAP.md`, `.gsd/phases/7/address/VERIFICATION.md` and the scoped files. Local synthetic development only; no sealed/, blind/, other holdouts, private data, env files, external calls or fixture tuning. Keep original tests, scorer and harness unchanged. Use TEMP/TMP `D:\DevCache\temp`, npm cache `D:\DevCache\npm`, existing test MongoDB `127.0.0.1:37127`. Run only focused checks below, separately; no consolidated rerun.

## Tasks
<task type="auto">
  <name>Recover field boundaries and distinguish corrections from replacements</name>
  <files>backend/src/policies/addressExtract.js, backend/test/addressRepair7.test.js</files>
  <action>Start with fresh English, Hinglish, Hindi and Tamil minimal pairs. Parse anchored request/address wrappers without swallowing line labels. Split inline markers only at supported boundaries: preserve names such as “behind City Library” versus an actual city field. Bound house identifiers so named words stay in the line; strip grammatical house labels from the component without losing meaningful canonical text. Preserve native digits normalization, suffix landmarks and adjacent locality order. Require address or solicited-slot evidence, not just position or digit count. Reject unrelated numbers/chatter across separators; distinguish no edit from disputed, competing or ambiguous unlabelled edits requiring clarification. Retain unaffected fields for targeted edits only; reset omitted components including landmark, PIN and stale city on replacements, without injecting context city.</action>
  <verify>npm.cmd test --workspace backend -- addressRepair7.test.js --maxWorkers=1</verify>
  <done>New parser contrasts pass with exact component values, omissions and invalidations; no guessed slot or silently reused replacement field.</done>
</task>
<task type="auto">
  <name>Gate confirmation and dispatch on the same current grounded projection</name>
  <files>backend/src/policies/address.js, backend/src/conversation/orchestrator.js, backend/test/addressRepair7.test.js</files>
  <action>Consume task 1’s edit semantics before consent. Remove eager city assignment to capture/events; resolve trusted fallback only for otherwise valid drafts with absent city, never over explicit invalid or conflicting input. Invalidate pending consent on edits, including affirmative-plus-edit; clarify uncertainty without recycling a complete old draft. Require current matching serviceable PIN evidence, localized masked summary and fresh explicit consent; recheck payload equality before dispatch. Extend synthetic chat tests through confirmation and duplicate YES: compare original five-field projection, intent and canonical TMS line1 (preserve meaningful house designator exactly once, not as a guessed customer component). Cover invalid attempts, replacements, unavailable lookup, refusal and STOP.</action>
  <verify>
    npm.cmd test --workspace backend -- addressRepair7.test.js addressFlow7.test.js --maxWorkers=1
    npm.cmd test --workspace backend -- policy6.test.js addressDevelopment7.test.js --maxWorkers=1
    npm.cmd test --workspace backend -- runDAddress.test.js --maxWorkers=1
  </verify>
  <done>Focused safety, exact payload, persistence and development checks pass; recover all three policy6 failures. Record actual counts and any residual runDAddress conflicts separately as failures, never expose plaintext, skip tests or weaken expectations.</done>
</task>

## Must-Haves
- [ ] No unsupported proposal, stale consent, duplicate or incorrect effect in focused probes; exact grounded positives still write once.
- [ ] Masking and original projection preserved. Report extraction, validation and effects separately.

## Success Criteria
- [ ] No new focused failures. Unresolved legacy conflicts remain visible and block a green verdict.
- [ ] Freeze candidate for parent-only independent aggregate: joint above 0/32, missing below 34, wrong at most 66 versus `86de37e`, zero incorrect or unsafe effects. No release claim from focused checks.
