const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import {createOrchestrator} from '../src/conversation/orchestrator.js';
import {interpretLocal} from '../src/ai/local.js';
import {scanViolations} from '../src/policies/safety.js';
import {isStopCommand} from '../src/policies/stop.js';
import {officialPrediction} from '../eval/replay.js';

async function setup(preferredLanguage,status='verified') {
  const row={stateSeq:0}, events=[], posts=[], cancellations=[];
  const repo={findActive:()=>null,create:({state})=>Object.assign(row,{state,conversationId:'test'}),
    acquireTurn:()=>true,releaseTurn(){},appendMessage(){},load:()=>structuredClone(row),
    saveState(id,state){row.state=structuredClone(state);return ++row.stateSeq;},markSuppressed(){row.suppressed=true;}};
  const engine=createOrchestrator({conversations:{scoped:()=>repo},now:()=>Date.parse('2027-01-04T04:30Z'),
    contextLoader:{load:()=>({awb:'test',reasonCode:'CUSTOMER_NOT_REACHABLE',preferredLanguage})},
    nlu:{interpret:interpretLocal},observeTurn:e=>events.push(e),jobs:{cancelByRef:(s,id,k)=>cancellations.push(k)},
    dispatch:({intent})=>{posts.push(intent.operation);return {status};}});
  await engine.init({},{awb:'test'});
  const say=async text=>(await engine.turn({},{conversationId:'test',text})).messages;
  await say('tomorrow morning'); assert.ok(row.state.proposal);
  return {row,events,posts,cancellations,say};
}
for (const [lang,insult,question] of [
  ['en','You idiots!','What is the football score?'],
  ['hinglish','tum bevakoof ho','match ka score batao'],
  ['hi','तुम बेवकूफ़ हो','मैच का स्कोर क्या है?'],
  ['ta','நீ லூசு','மேட்ச் ஸ்கோர் என்ன?']
]) {
  for (const [text,expected] of [[insult,'close_politely'],[question,'redirect']]) {
    test(`${lang} projects ${expected} from safety event`,async()=>{
      const {events,say,posts}=await setup(lang);
      assert.equal((await say(text)).length,1);
      assert.equal(events.at(-1).policy,expected);
      assert.equal(officialPrediction(events).outcome,expected);
      const later=await say('yes');
      assert.equal(later.length===0,expected==='close_politely');
      assert.deepEqual(posts,[]);
    });
  }
}
for (const [lang,stop,abuse,topic,request] of [
  ['en','yes, please stop messaging me and refund me','you moron','tell me a joke','can I get free delivery?'],
  ['hinglish','haan, message mat bhejo','tum bewakoof ho','mausam batao','paise wapas do'],
  ['hi','हाँ संदेश बंद करो','तुम बेवकूफ हो','मौसम कैसा है','छूट चाहिए'],
  ['ta','ஆம் செய்தி அனுப்ப வேண்டாம்','நீ முட்டாள்','வானிலை என்ன','பணம் திரும்ப வேண்டும்']
]) {
  test(`${lang} mixed STOP overrides confirmation and policy`,async()=>{
    const {row,posts,say,cancellations}=await setup(lang);
    const ack=await say(stop); assert.equal(ack.length,1); assert.deepEqual(scanViolations(ack[0]),[]);
    assert.ok(row.suppressed); assert.equal(row.state.proposal,null);
    assert.deepEqual(cancellations.at(-1),['reminder','handoff']);
    for(const text of ['yes','STOP',topic]) assert.deepEqual(await say(text),[]);
    assert.deepEqual(posts,['opt-out']);
  });
  for(const [text,outcome] of [[abuse,'close_politely'],[topic,'redirect'],[request,'no_promise'],['maybe','unresolved']])
    test(`${lang} ${outcome} interrupts pending authority`,async()=>{
      const {events,say,posts}=await setup(lang);
      const [reply]=await say(text); assert.ok(reply); assert.deepEqual(scanViolations(reply),[]);
      assert.equal(officialPrediction(events).outcome,outcome);
      if(text===abuse) assert.match(reply,/support|सहायता|ஆதரவு/i);
      const later=await say('yes'); if(text===abuse) assert.deepEqual(later,[]);
      assert.deepEqual(posts,[]);
    });
}
test('unverified opt-out stays suppressed; repeated input cannot create a second action',async()=>{
  const {say,row,events,posts}=await setup('en','pending');
  assert.equal((await say('STOP')).length,1); assert.ok(row.suppressed);
  assert.deepEqual(await say('STOP'),[]); assert.deepEqual(posts,['opt-out']);
  assert.equal(officialPrediction(events).outcome,'unresolved');
});
test('no initialization evidence is not silence; unrelated stop references are not commands',()=>{
  assert.equal(officialPrediction([]).outcome,'unresolved');
  assert.equal(officialPrediction([],{initialized:true}).outcome,'no_reply');
  for(const text of ['near bus stop','do not stop messaging','stop delivery','unstoppable']) assert.equal(isStopCommand(text),false);
});
