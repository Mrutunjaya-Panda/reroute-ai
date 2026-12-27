---
phase: 6
plan: 1
wave: 1
depends_on: []
gap_closure: false
must_haves:
  truths: [Frozen evaluator and cohorts, Reconciled aggregate errors, State versus prediction isolated]
  artifacts: [docs/evidence/phase6-baseline.md, backend/test/fixtures/holdout6.json, backend/test/accuracy6.test.js]
---
# Plan 6.1: Freeze the baseline and isolate measurement errors
## Objective
Separate actionable policy misses from replay artifacts before tuning.
## Context
Read backend/eval/replay.js and docs/evidence/phase5-evaluation.md. Commands from root; synthetic only, local Mongo/TMS, zero model calls. No private files, pilot/gold, live operations, commits or evaluator changes.
## Tasks
<task type="auto">
<name>Lock independent coverage before inspecting failures</name>
<files>backend/test/fixtures/holdout6.json, docs/evidence/phase6-baseline.md</files>
<action>Author new public-schema multilingual corrections, ambiguous replies, refusals and consent controls from contract alone. Exclude development paraphrases. Freeze inputs and expectations; record hashes, release-pre-accuracy revision, Node version, Phase 5 clock and public cohort. Audit replay projection, normalization, scoring denominators and exclusions.</action>
<verify>Get-FileHash backend/eval/*.js,backend/test/fixtures/holdout6.json</verify>
<done>Manifest pins evaluator and holdout before policy work; no holdout cases used for debugging.</done>
</task>
<task type="auto">
<name>Measure both cohorts separately</name>
<files>backend/test/accuracy6.test.js, docs/evidence/phase6-baseline.md</files>
<action>Wrap runPublicDeterministic and existing scoring without overrides. Assert cohort sizes and repeatable counts. Record aggregate outcome, field, language, intent, safety and unscored counts with denominators or N/A. Partition public misses by first cause: extraction, policy, confirmation, projection or unknown. Suppress holdout details.</action>
<verify>npm test --workspace backend -- accuracy6.test.js</verify>
<done>Public 22 conversations/37 turns reconciled against Phase 5 or drift explained; both baselines reproducible.</done>
</task>
<task type="auto">
<name>Trace invalidation independently of score</name>
<files>backend/test/invalidation6.test.js, docs/evidence/phase6-baseline.md</files>
<action>Drive a synthetic date-plus-slot draft then slot-only correction through real policy. Compare retained date, changed slot, revoked approval and zero premature writes with officialPrediction on corresponding synthetic events. Check fields reset then repopulation from event draft against a full-draft control.</action>
<verify>npm test --workspace backend -- invalidation6.test.js</verify>
<done>Record observed divergence or non-reproduction; never treat projection-only loss as policy failure.</done>
</task>
## Must-Haves / Success Criteria — Self-check
- [ ] Hashes, repeat counts, taxonomy totals and state/control assertions verified; pass only reproducible policy gaps to wave 2.
