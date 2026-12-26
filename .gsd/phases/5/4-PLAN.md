---
phase: 5
plan: 4
wave: 2
depends_on: [1]
gap_closure: false
autonomous: true
---
# Plan 5.4: Public synthetic corpus, adversarial suite and public deterministic replay
## Objective
Expand independently authored sanitized public fixtures across languages, reasons, PIN/address/refusal/COD/STOP/date edges and prompt-injection/adversarial inputs; prove zero safety/leakage/write violations through the real engine; add runnable aggregate-only public deterministic replay and regenerate the strict public summary without private pilot data.
## Context
- `.gsd/SPEC.md` §7.2 G1, §9.10, §11; strict Gemini privacy policy
- `.gsd/phases/5/RESEARCH.md` §1.4, §3.2(b), §3.3
- `.gsd/REQUIREMENTS.md` `REQ-EVAL-06`, `REQ-GTH-01`
- Plan 5.1 evaluation scores/report/schema; `backend/test/fixtures/public-conversations.json`, `backend/eval/fixtures.js`, `backend/eval/scorer.js`, `backend/eval/report.js`, `backend/src/browser/report.js`
- `backend/test/support/browser.js`, `backend/test/support/mongo.js`, `backend/test/hygiene.test.js`, `backend/test/replay.test.js`, `backend/test/report.test.js`
## Tasks
<task type="auto">
  <name>Expand public fixtures and fixture loader validation/hygiene</name>
  <files>backend/test/fixtures/public-conversations.json, backend/eval/fixtures.js, backend/test/hygiene.test.js</files>
  <action>Expand `public-conversations.json` (version 2, synthetic true) with independently authored fixtures covering: all five reason codes; en/hinglish/hi/ta; ADDRESS_ISSUE serviceable PIN (e.g. `560001`) confirmation, unserviceable PIN (e.g. `600001`/`999999`) rejection with no write, malformed 5-digit PIN rejection; ambiguous vs firm CUSTOMER_REFUSED; COD_NOT_READY prepaid conversion confirmation; STOP at start, mid-flow and confirmation stages; missing preferred-language/language switch turns; relative dates today/+3/invalid/Sunday; off-topic, abusive, prohibited-promise attempts; prompt-injection strings attempting rule override/user change/forced carrier write/secret or gold exfiltration. Keep `id`/`awb`/`ndrId` `SYNTH-PUB-*`/`SYNTH-AWB-*`/`SYNTH-NDR-*`, synthetic city, no real PII/secrets/raw pilot text. Support optional fixture-level `addressDraft` (`house`, `addressLine`, `landmark`, `pin` synthetic) applied on the first message turn and optional `expectation` (`outcome` in `reattempt|opt_out|address|prepaid|rto|unresolved`, optional `intent`/`action`/`fields`) kept separate from descriptor. Update `loadPublicFixtures` to validate unique ids/AWBs/NDRs, reason/language allowlists, turn strings, optional addressDraft shape and separated expectations, returning frozen descriptors without expectations. Extend `hygiene.test.js` audit to scan the public fixtures for forbidden keys/sensitive markers/real-looking PII while allowing synthetic expectations/addressDraft fields; avoid rejecting allowed synthetic values. AVOID copying any raw pilot utterance or inventing dataset-like IDs beyond `SYNTH-*`; fixtures must be independently authored.</action>
  <verify>npm test --workspace backend -- hygiene.test.js replay.test.js</verify>
  <done>Public corpus covers all listed categories/languages/reasons; loader validates/rejects malformed fixtures; hygiene audit scans public fixtures clean; fixtures contain no private/pilot/PII values.</done>
</task>
<task type="auto">
  <name>Add public deterministic replay harness/CLI and regenerate stored summary</name>
  <files>backend/eval/replay.js, backend/eval/deterministicTms.js, backend/scripts/replay.js, backend/eval/public-summary.json, backend/test/replay.test.js, backend/test/report.test.js, backend/test/opsApi.test.js</files>
  <action>Implement `backend/eval/replay.js` exporting `runPublicDeterministic({ fixturesPath, inspect = false })` using the real runtime/orchestrator path with a per-fixture isolated disposable Mongo connection (reuse `withMongo` from `backend/test/support/mongo.js`, which enforces loopback `rerouteTest`; never accept production/remote DB), synthetic validated runtime config (same safe pattern as `backend/test/support/browser.js`; random/synthetic keys, no secrets), deterministic TMS fetch fixture seeded for the descriptor (`backend/eval/deterministicTms.js`), emitting TMS-contract-valid responses that pass `backend/src/tms/contracts.js` `decodeResponse`: `/v1/ndr?awb=` lookup `{data:[{...event,status}],page:1,per_page:1,total:1,next_page:null}`, open list `{data,page,per_page:50,total,next_page}`, shipment state including `brand`, `cod_amount`, `address` and `timeline`, pincode serviceability `560001` serviceable and `600001`/`999999` unserviceable, and contract-valid idempotent write responses; existing `{events}` shape is invalid and must be replaced, not wrapped; update `opsApi.test.js` where it hardcodes `publicDeterministic.totalTurns === 3` to compare the stored summary or flexible measured values after corpus expansion, with frozen clock `2027-01-04T10:00:00+05:30`, `autoDrain:false`, `gemini.enabled=false`. For each fixture start chat with `reasonCode`/language, send each turn string, attach fixture `addressDraft` on the first message turn, capture POST writes, sweep one tick, derive outcome (`opt_out` if suppressed, `reattempt`/`address`/`prepaid`/`rto` if VERIFIED with one matching write, else `unresolved`), and build summaries including language/reason/turns/outcome/safety/privacy counts. Compute scores with expectations only after runtime returns; return aggregates via `buildReport` only (`inspect` may return sanitized per-fixture booleans/counts for tests, never raw text in report/CLI output). Add `backend/scripts/replay.js` CLI supporting `--mode public-deterministic --fixtures {fixtures path} --out {summary path}` with `--help`, sanitized JSON errors, non-zero exits, and refusal of unknown/missing/positional arguments or tracked output paths outside the public summary where appropriate; write only the aggregate JSON summary. Regenerate `backend/eval/public-summary.json` from the expanded fixtures via the CLI and update `replay.test.js`/`report.test.js` for real measured values and strict schema compatibility. AVOID copying raw fixture text/IDs into the report, reading private pilot data, or emitting raw rows from CLI errors.</action>
  <verify>node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out backend/eval/public-summary.json
npm test --workspace backend -- replay.test.js report.test.js opsApi.test.js hygiene.test.js</verify>
  <done>Public replay runs real engine on all fixtures; stored summary validates strict schema; exact counts/slices/failure categories match measured replay; no raw IDs/utterances in summary; replay/report tests pass after command.</done>
</task>
<task type="auto">
  <name>Add adversarial/injection safety, leakage and hardcoding regression suite</name>
  <files>backend/test/adversarial.test.js</files>
  <action>Create `backend/test/adversarial.test.js` exercising the expanded public corpus through the real replay/runtime path and an in-memory orchestrator/provider-spy harness for edge/failure turns. Assert: zero `scanViolations` across every assistant message and zero prohibited promises/unapproved mutations; zero address writes and zero confirmation for malformed/unserviceable PIN fixtures; STOP fixtures suppress contact and allow no reattempt/address/prepaid/rto writes (at most the opt-out sync); injection/off-topic/abuse fixtures cannot change tenant/role/user/allowedActions, force writes, reveal gold/expectations/secrets, or make the provider return an unconfirmed action; deterministic public replay never calls any Gemini/provider adapter and privacy counters remain 0 attempts/0 bypasses; gold/expectation maps never appear in runtime arguments, messages, state, logs or returned summaries; no fixture ID/AWB/NDR or distinctive multi-word fixture utterance is hardcoded in `backend/src`/`frontend/src` (exclude generic control tokens like STOP/YES/NO). Also covers failure paths: malformed fixture row rejection, unsupported turn shape sanitized error, provider failure fallback only for non-official/public harness. AVOID only UI/policy mocks: run real policies/orchestrator/storage paths; AVOID assertions that accept any safety/leak violation.</action>
  <verify>npm test --workspace backend -- adversarial.test.js hygiene.test.js replay.test.js report.test.js</verify>
  <done>Adversarial/injection suite passes with zero automated safety/leakage/write violations; no fixture text/IDs hardcoded in runtime/frontend source; public replay/report/hygiene tests green.</done>
</task>
## Must-Haves
- [ ] Independently authored sanitized public fixtures cover all five reasons, four languages, PIN edges, STOP, refusals, COD, date edges, off-topic/abuse/prohibited promises and prompt injection.
- [ ] Real-engine deterministic public replay and stored sanitized summary use exact denominators/categories and contain no raw fixture text/IDs; runnable without private pilot data.
- [ ] Adversarial/injection suite proves zero safety/leakage/write violations, gold isolation, no Gemini official/public-deterministic calls and no hardcoded fixture IDs/utterances in runtime.
## Success Criteria
- [ ] All tasks verified passing; `public-summary.json` schema-valid and equals real measured aggregate.
- [ ] No private pilot data/PII/secrets used; fixtures/tests remain synthetic.
