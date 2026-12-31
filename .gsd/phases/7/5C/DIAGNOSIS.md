# Phase 7 / 5C — differential address diagnosis

`feat/accuracy-v2` at `52ecfbc` (application `f6d1842`). Owner reports identical 5A/5B outcomes 190/300, fields 202/461, 117 proxies, 97/97 reattempt, zero recorded violations and model attempts. Diagnostic only. No private rows, replay, DB, live services or application edits.

**First reproduced loss: `parseEdit` can erase even an explicitly labelled PIN and landmark before provenance checks.** A blank edit object still triggers UPDATE_ADDRESS. Four PIN requests across the entire replay mean at most four conversations reached the simulated PIN endpoint. Serviceability, confirmation and scoring cannot by themselves explain the missing requests. The aggregate does not pair the 55 observed intents to the 55 targets or attribute the 37 invalidations to addresses. It cannot identify which early exit dominated or prove any specific private input pattern.

## Source trace and comparison (paths under backend/)

1. **Shared application.** `scripts/replay.js:74–79` → `eval/replay.js:70–105,120–134` (`runOfficialDeterministic`, `officialRow`) → `src/runtime.js:155–171,230,244–265` → `createOrchestrator.init/turn`. Official passes text only, no structured draft, Gemini disabled. `src/conversation/orchestrator.js:275–309,441–446` calls 5B `addressCandidates` on eligible ADDRESS_ISSUE turns after language/affirmative processing, then `reviseAddress`. Consent, conflicting language and switching can skip extraction. No alternate official extractor. This verifies wiring, not branch hit counts on private data.
2. **Initialization and lifecycle.** `test/support/addressHarness7.js:4–32` starts sandbox, Pune, December clock, cloned state and sequence checks, direct lookup and always-verified dispatch spy. `test/address5B.test.js:7–29` supplies known serviceable PINs and scripted corrections/approval. Official reads `city` in `eval/fixtures.js:6–16` but drops it in input projection and seeds `Synthetic City` (`eval/replay.js:72,125–128,152–159`). It uses a fixed January clock, per-row Mongo, tenant-bound request/reload, adapter reads, durable action preparation and reconciliation. Only supplied turns run; needing one extra clarification may exhaust them. No evidence that persistence drops fields; DB round trips were not tested.
3. **Early rejection.** `src/policies/addressExtract.js:125,171–209` defines property evidence by road, locality or line marker. A bare number without it returns `unresolved()` immediately, including blank sibling roles. `addressCandidates:290–318` can validate normalized spans only for surviving values. `src/conversation/state.js:158–193` treats explicit blanks as revocations, retaining only supported same-destination omissions. `orchestrator.js:441–466` records intent and draft before testing six digits; an incomplete draft without a new PIN also skips lookup. This explains how intent can survive with no useful fields. 5B's span repair cannot recover values already blank at parser exit. In these probes the first-turn nonempty raw and proof keys matched in all 20 runs.
4. **Later gates.** `eval/deterministicTms.js:3–8,38–43` and the harness use disjoint accepted PIN sets. `src/policies/address.js:12–56` requires separate house, line, landmark, compatible city and positive PIN evidence. `orchestrator.js:468–499` checks PIN response, unassigned text, validation and grounded sources before masked review. City mismatch blocks review even after accepted lookup. `validProposal`, invalidation and approval (`:53–69,194–217,372–397`) bind approval to the current proposal and recheck PIN. These gates can explain lost writes even with correct projected fields.
5. **Measurement.** `eval/replay.js:24–67,75–79,90–115`: `officialPrediction` clears on invalidation before applying that turn's draft, otherwise accumulates truthy fields (older values can persist). It needs both house and line for line1, but neither consent nor a write for PIN/landmark. `auditTurn` requires a matching published revision, permission, explicit consent, matching POST and verification for effect; raw spy success alone is insufficient. PIN requests and address POSTs are counted separately before scoring. Mapping cannot hide an actual POST from the write counter. The [5B independent result](../5B/VERIFICATION.md) measured captured fields and spy dispatch; the [development checks](../5B/1-SUMMARY.md) also projected drafts. Neither establishes audited runtime success.

## Observed differential — 10 new scripts × 2 configurations

| Script | Replay-like trace | Interpretation |
|---|---|---|
| clean | 3 address fields, 2 checks, revision 1 approved, 1 dispatch | Same text unavailable in default harness |
| other | 3 fields, 1 unknown lookup, no proposal | Only PIN changed; default harness approved and dispatched |
| city | 3 fields, accepted PIN, city prompt | Explicit city differs from seed; no proposal |
| join | line1 + PIN; landmark absent at parse | Conjunction alone changed the captured roles |
| building | landmark + PIN, accepted, residue, no proposal | Unclassified building text blocks composition |
| bare | UPDATE_ADDRESS, empty raw/proof/state/projection, malformed, 0 checks | Removing the house label from building erased even separate labelled siblings in both configurations |
| hindi | 3 fields, accepted, residue, no proposal | Digit recovery succeeded; unassigned text still blocks review (`addressExtract.js:248–249,317`, `orchestrator.js:475`) |
| partial | 3 checks, proposal and approval revision 3, 1 dispatch | Same-destination incremental capture works |
| correction | revision 1 invalidated, 3 approved, 3 checks, 1 dispatch | Replacement needs fresh review |
| stop | OPT_OUT, no address dispatch | Draft projection still present; fields do not authorize action |

Counts describe mechanics, not accuracy. No attribution of private failures or estimate of official gains. The missing link is aggregate stage counts between intent and transport, including adapter failures before a request.

## Recommended 5C.1, in impact order (approval required)

1. **Localize uncertain property parsing.** In `parseEdit`, isolate bounded, explicitly labelled and independently proven sibling clauses before rejecting an unclassified property. Preserve tentative PIN/landmark only for a single unambiguous destination; keep unknown property unresolved, revoke stale approval, require restatement. Highest potential field/lookup gain. Risk: combining destinations or treating OTP as PIN. Retain whole-draft quarantine for competing destinations, withdrawal and unrelated numbers. Never infer a house or manufacture line1.
2. **Clarify the unresolved component.** For bounded residue request the missing role and resolve only with fresh evidence. Potential extra reviews; risk of silently dropping meaningful place text. Keep full restatement for ambiguous residue, city contradiction and fresh serviceability checks intact. Defer broader grammar work.
3. **Verification gate, before changing behavior:** freeze paired synthetic controls with replay-like context, then verify a small synthetic runtime slice including request persistence, audited effects and no-action controls. Count only aggregate empty edits, proof loss, malformed/skipped PIN, adapter attempts, residue, proposals, approvals and verified effects; no text, IDs or scoring changes. Require zero wrong/duplicate writes, STOP and stale-consent contrasts, targeted reattempt checks. If owner authorizes later measurement, compare stage counts before expanding scope. Do not special-case seed city or PINs, change evaluator, or relax consent. Next after approval: `git status -sb`.

## Reproducible synthetic probes

From repository root, feed the following JavaScript block to `node --input-type=module -` with UTF-8 stdin. No files or network inputs. The in-memory harness supplies the repository and dispatch spy in both configurations; the second uses the replay clock, city, mode and actual deterministic PIN handler. Mode is set after initialization. `raw`, `proof`, `saved` and `projection` report nonempty keys only. `writes` means dispatch calls, not audited effects.

```js
import {addressChat} from './backend/test/support/addressHarness7.js';
import {addressEdit,addressCandidates} from './backend/src/policies/addressExtract.js';
import {officialPrediction} from './backend/eval/replay.js';
import {createDeterministicTms} from './backend/eval/deterministicTms.js';
const base='House 38, Cedar Road, near Lotus Clinic, PIN 560001';
const keys=o=>Object.keys(o??{}).filter(k=>o[k]).sort().join('/');
for(const [id,turns] of Object.entries({
 clean:[base,'yes'], city:[base+', city Pune','yes'],
 other:[base.replace('560001','411001'),'yes'],
 join:[base.replace(', PIN',' and PIN'),'yes'],
 building:[base.replace('Cedar Road','Cedar Heights'),'yes'],
 bare:[base.replace('House ','').replace('Cedar Road','Cedar Heights'),'yes'],
 partial:['House 38, PIN 560001','Cedar Road','near Lotus Clinic','yes'],
 correction:[base,'PIN 110001','yes'], stop:[base,'stop'],
 hindi:['घर ३८, चंदन रोड, के पास कमल बैंक, पिन ५६०००१','yes']
}))for(const mirror of [false,true]){
 const events=[],t=createDeterministicTms();let calls=0;
 const chat=await addressChat(id==='hindi'?'hi':'en',{observeTurn:e=>{if(!e.opening)events.push(e)},...(mirror?{
  contextLoader:{load:()=>({awb:'demo',ndrId:'case',paymentMode:'COD',reasonCode:'ADDRESS_ISSUE',city:'Synthetic City',preferredLanguage:id==='hindi'?'hi':'en'})},
  now:()=>Date.parse('2027-01-04T04:30:00Z'),lookupPin:async p=>{calls++;return (await t.fetchImpl('https://d2fx6o52qv8n2b.cloudfront.net/v1/pincodes/'+p,{method:'GET'})).json()}
 }:{})});
 const row=chat.row;if(mirror)row.state.mode='official';
 const s=row.state,raw=addressEdit(turns[0],s.captured,s.context.city,s.addressPrompt);
 const c=addressCandidates(turns[0],s,row.stateSeq+1), trace=[];
 for(const text of turns){await chat.send(text);const e=events.at(-1);
  trace.push([e.intent,e.pin,row.state.addressPrompt,row.state.proposal?.revision,e.invalidated,e.approved]);}
 console.log(JSON.stringify({id,mirror,raw:keys(raw),residue:c?.residue,proof:keys(c?.sources),saved:keys(row.state.captured),trace,
  projection:keys(officialPrediction(events).fields),calls:mirror?calls:chat.checks.length,writes:chat.writes.map(w=>w.intent.action)}));
}
```
