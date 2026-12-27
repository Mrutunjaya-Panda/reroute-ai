import { expect, it } from 'vitest';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { createNlu } from '../src/ai/nlu.js';

async function run(...turns) {
  const row = {stateSeq:0}, events = [], writes = [];
  const repo = {
    findActive:()=>null, create:({state})=>Object.assign(row,{state,conversationId:'test'}),
    load:()=>structuredClone(row), acquireTurn:()=>true, releaseTurn(){}, appendMessage(){},
    markSuppressed(){ row.suppressed=true; },
    saveState(id,state){ row.state=structuredClone(state); return ++row.stateSeq; },
  };
  const engine = createOrchestrator({conversations:{scoped:()=>repo}, nlu:createNlu(),
    contextLoader:{load:()=>({awb:'test',reasonCode:'CUSTOMER_REFUSED',preferredLanguage:'en'})},
    observeTurn:event=>events.push(event),
    dispatch:({intent})=>{ writes.push(intent.operation); return {status:'verified'}; },
  });
  await engine.init({},{awb:'test'});
  for (const text of turns) await engine.turn({},{conversationId:'test',text});
  return {row,events,writes};
}

it.each(["Don't return it", 'Never send it back', 'Send it back only if damaged', 'Wapas bhejna nahi',
  'I cannot take it back', 'मुझे नहीं चाहिए लेकिन वापस मत भेजना', 'I do not want it but never return it',
  'Dont return this shipment', 'I do not want this parcel, do not send it back',
  'Parcel nahi chahiye, wapas mat bhejo', 'यह डिलीवरी नहीं चाहिए, अगर देर हो तो वापस भेज दें',
  'இந்த பார்சல் வேண்டாம், திருப்பி அனுப்ப வேண்டாம்',
  'Agar late ho to wapas bhej do', 'वापस भेजना नहीं', 'अगर देर हो तो वापस भेज दो',
  'திருப்பி அனுப்ப வேண்டாம்', 'தாமதம் என்றால் திருப்பி அனுப்பவும்'])('withdraws without reproposing: %s', async text=>{
  const {events,writes} = await run('return it',text,'yes');
  expect(events[0].proposed).toBeTruthy();
  expect(events[1].invalidated).toBe(true);
  expect(events[1].proposed).toBeUndefined();
  expect(writes).toEqual([]);
});

it.each(['send it back','wapas bhej do','वापस भेज दो','திருப்பி அனுப்பவும்',
  'I will not take this parcel', 'Mujhe nahi chahiye wapas bhej do',
  'मुझे यह नहीं चाहिए वापस भेज दीजिए', 'எனக்கு இது வேண்டாம், திருப்பி அனுப்புங்கள்',
  'I do not want this shipment, send it back', 'Parcel nahi chahiye, wapas bhej do',
  'मुझे पार्सल नहीं चाहिए। वापस भेज दो', 'ஆர்டர் வேண்டாம், திருப்பி அனுப்பவும்'])('requires fresh consent: %s',async text=>{
  const {events,writes} = await run(text,'yes');
  expect(events[1].approved).toBe(events[0].proposed.revision);
  expect(writes).toEqual(['rto']);
});

it.each(['Yes, STOP','Please stop contacting me','Please don’t message me again'])('suppresses once: %s',async text=>{
  const {row,writes} = await run('return it',text,'yes',text);
  expect(row.suppressed).toBe(true);
  expect(writes).toEqual(['opt-out']);
});
