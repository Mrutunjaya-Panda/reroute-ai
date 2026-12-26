const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { createNlu } from '../src/ai/nlu.js';

async function chat(reasonCode='CUSTOMER_NOT_REACHABLE') {
  const events=[], posts=[], row={stateSeq:0};
  const repo={findActive:()=>null,create:({state})=>Object.assign(row,{state,conversationId:'test'}),
    load:()=>structuredClone(row),acquireTurn:()=>true,releaseTurn(){},appendMessage(){},
    saveState(id,state,seq){assert.equal(seq,row.stateSeq);row.state=structuredClone(state);return ++row.stateSeq;}};
  const engine=createOrchestrator({conversations:{scoped:()=>repo},now:()=>Date.parse('2027-01-04T04:30Z'),
    contextLoader:{load:()=>({awb:'test',reasonCode,paymentMode:'COD'})},nlu:createNlu(),
    observeTurn:e=>events.push(e),dispatch:({intent})=>{posts.push(intent);return {status:'verified'};}});
  await engine.init({},{awb:'test'});
  return {row,posts,async say(text){await engine.turn({},{conversationId:'test',text});return events.at(-1);}};
}

for (const [lang,choice,request,part,yes,no,pay,cancel] of [
  ['en','English please','tomorrow morning','evening','okay','no','pay online','please cancel my order'],
  ['hinglish','Hinglish','kal subah','shaam','haan','nahi','online payment karna hai','order cancel karo'],
  ['hi','हिंदी','कल सुबह','शाम','हाँ','नहीं','ऑनलाइन भुगतान','ऑर्डर रद्द करो'],
  ['ta','தமிழ்','நாளை காலை','மாலை','ஆம்','வேண்டாம்','ஆன்லைன் பணம்','ஆர்டரை ரத்து செய்'],
]) {
  test(`${lang}: action in choice state and explicit selection are distinct`,async()=>{
    const {row,say,posts}=await chat();
    assert.equal((await say(request)).intent,'RESCHEDULE');
    assert.equal(row.state.language,lang);
    assert.equal(row.state.pendingAction.slot,'morning');
    assert.equal((await say(choice)).intent,'SWITCH_LANGUAGE');
    assert.equal((await say(part)).intent,'RESCHEDULE');
    assert.equal((await say(no)).intent,'REJECT_OR_CORRECT');
    assert.equal((await say(yes)).intent,'CONFIRM');
    assert.deepEqual(posts,[]);
  });
  test(`${lang}: prepaid interest and firm cancellation require content`,async()=>{
    const cod=await chat('COD_NOT_READY'), refusal=await chat('CUSTOMER_REFUSED');
    assert.equal((await cod.say(pay)).intent,'PREPAID');
    assert.equal((await refusal.say(no)).intent,'AMBIGUOUS_REFUSAL');
    assert.equal((await refusal.say(cancel)).intent,'CANCEL_ORDER');
    assert.deepEqual([...cod.posts,...refusal.posts],[]);
  });
}

test('mixed switch + edit is substantive; negated or uncertain answers never approve',async()=>{
  for (const text of ['yes maybe','हाँ नहीं','ஆம் வேண்டாம்','haan nahi','yesman','not sure']) {
    const {row,posts,say}=await chat();
    await say('today morning');
    assert.equal((await say('Tamil, tomorrow evening')).intent,'RESCHEDULE');
    assert.equal(row.state.language,'ta');
    assert.equal(row.state.pendingAction.slot,'evening');
    await say(text); await say('yes');
    assert.deepEqual(posts,[]);
  }
});
