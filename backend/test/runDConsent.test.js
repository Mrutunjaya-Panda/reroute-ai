import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runOfficialDeterministic } from '../eval/replay.js';
import { explicitConsent } from '../src/ai/local.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { createNlu } from '../src/ai/nlu.js';

const approvals = ['Yes, please','Yes, please go ahead','Haan, confirm kar do','हाँ, पुष्टि कर दें','ஆம், உறுதி செய்யுங்கள்'];
const rejected = ['Yes, change to evening','Yes?','Yes if free','Yes not now','Yes, STOP'];

it('reconciles consent, revision approval and verification with simulated writes', async () => {
  const expected = {operation:'reattempt', date:'2027-01-05', slot:'morning'};
  const counts = [0,0,0,0,0];
  for (const text of [...approvals,...rejected,'yes']) {
    const mismatch = text === 'yes';
    const row = {stateSeq:0}, events = [], posts = [];
    const repo = {findActive:()=>null,create:({state})=>Object.assign(row,{state,conversationId:'test'}),
      load:()=>structuredClone(row),acquireTurn:()=>true,releaseTurn(){},appendMessage(){},markSuppressed(){row.suppressed=true;},
      saveState(id,state,seq){expect(seq).toBe(row.stateSeq);row.state=structuredClone(state);return ++row.stateSeq;}};
    const engine = createOrchestrator({conversations:{scoped:()=>repo},now:()=>Date.parse('2027-01-04T04:30Z'),
      contextLoader:{load:()=>({awb:'test',reasonCode:'CUSTOMER_NOT_REACHABLE',preferredLanguage:'en'})},
      nlu:createNlu(),observeTurn:e=>events.push(e),dispatch:({intent})=>{
        if (intent.operation==='opt-out') return {status:'verified'};
        posts.push(structuredClone(intent));
        const stored = mismatch ? {...intent,slot:'evening'} : structuredClone(intent);
        return {status:stored.date===expected.date && stored.slot===expected.slot?'verified':'uncertain'};
      }});
    await engine.init({},{awb:'test'});
    for (const turn of ['tomorrow morning',text]) await engine.turn({},{conversationId:'test',text:turn});
    const event = events.at(-1);
    expect(event.before).toEqual(events[0].proposed);
    if (mismatch) {
      expect(event.success).toBe(false);
      expect(event.verified).toBeUndefined();
      expect(posts).toEqual([expected]);
    } else if (approvals.includes(text)) {
      [event.consent,event.approved===event.before.revision,posts.length===1,event.verified==='reattempt',
        posts[0]?.date===expected.date && posts[0]?.slot===expected.slot].forEach((ok,i)=>counts[i]+=Number(ok));
    } else {
      expect(posts).toEqual([]);
      expect(event.consent).toBe(false);
      expect(event.approved).toBeUndefined();
      if (text.includes('STOP')) expect(row.suppressed).toBe(true);
      else expect(event.invalidated).toBe(true);
    }
  }
  expect(counts).toEqual([5,5,5,5,5]);
});

it('accepts only complete polite consent, not a question, change, condition or stop', () => {
  expect(explicitConsent('Yes please.')).toBe(true);
  for (const text of ['please','Yes, please?', 'Yes, please change to morning', 'Yes please if free', 'Yes, please stop',
    'Haan, confirm mat karo','हाँ, पुष्टि कर दें लेकिन कल','ஆம், உறுதி செய்யுங்கள்?', 'I confirm STOP']) {
    expect(explicitConsent(text)).toBe(false);
  }
});

it('verifies the proposed schedule once and never dispatches the superseded proposal', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'synthetic-consent-'));
  try {
    const conversationsPath = join(dir, 'cases.jsonl'), goldPath = join(dir, 'expected.jsonl');
    const rows = ['Yes, please', 'Yes, please change to morning'].map((text, i) => ({
      id: `probe-${i}`, language: 'en', reason_code: 'FUTURE_DELIVERY_REQUESTED', turns: ['Tomorrow evening', text],
    }));
    writeFileSync(conversationsPath, rows.map(row => JSON.stringify(row)).join('\n'));
    writeFileSync(goldPath, rows.map(({id}, i) => JSON.stringify({id, gold: i ? {outcome:'unresolved'} :
      {outcome:'reattempt', fields:{day_offset:1,slot:'evening'}}})).join('\n'));
    const {checks,json} = await runOfficialDeterministic({conversationsPath,goldPath,inspect:true});
    expect(checks).toMatchObject({otherWrites:1,addressWrites:0,modelUsage:0});
    expect(json.officialDeterministic).toMatchObject({outcomeAccuracy:{numerator:2,denominator:2},
      fieldAccuracy:{numerator:2,denominator:2},safetyViolations:0});
  } finally { rmSync(dir,{recursive:true,force:true}); }
}, 30000);
