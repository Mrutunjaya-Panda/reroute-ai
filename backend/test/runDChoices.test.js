const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {createOrchestrator} from '../src/conversation/orchestrator.js';
import {interpretLocal} from '../src/ai/local.js';
import {runOfficialDeterministic} from '../eval/replay.js';

async function session({reasonCode='COD_NOT_READY',preferredLanguage='en',status='verified',...context}={}) {
  const row={stateSeq:0},events=[],posts=[];
  const repo={findActive:()=>null,create:({state})=>Object.assign(row,{conversationId:'test',state}),
    acquireTurn:()=>true,releaseTurn(){},load:()=>structuredClone(row),appendMessage(){},
    saveState(id,state,seq){assert.equal(row.stateSeq,seq);row.state=structuredClone(state);return ++row.stateSeq;}};
  const api=createOrchestrator({now:()=>Date.parse('2027-01-04T04:30Z'),conversations:{scoped:()=>repo},
    contextLoader:{load:()=>({awb:'test',paymentMode:'COD',reasonCode,preferredLanguage,...context})},
    observeTurn:e=>events.push(e),nlu:{interpret:interpretLocal},dispatch:({intent})=>{posts.push(intent);return {status};}});
  const {messages}=await api.init({},{awb:'test'});
  return {row,events,posts,messages,say:text=>api.turn({},{conversationId:'test',text})};
}
const refusal={reasonCode:'CUSTOMER_REFUSED'};
for(const [preferredLanguage,yes,interest,cancel] of [
  ['en','yes','can I pay online?','cancel my order'],['hinglish','haan','prepaid karna hai','order cancel kar do'],
  ['hi','हाँ','प्रीपेड','ऑर्डर रद्द करो'],['ta','ஆம்','ஆன்லைன்','ஆர்டரை ரத்து செய்யவும்']
]) {
  test(`${preferredLanguage} direct acceptance only once`,async()=>{
    const s=await session({preferredLanguage});assert.match(s.messages[0],/TMS/);
    await s.say(yes);assert.equal(s.posts.length,1);await s.say(yes);
    assert.deepEqual(s.posts,[{operation:'payment-mode',mode:'prepaid'}]);
  });
  test(`${preferredLanguage} interest requires current summary`,async()=>{
    const s=await session({preferredLanguage});const reply=await s.say(interest);
    assert.equal(s.events.at(-1).intent,'PREPAID');assert.match(reply.messages[0],/TMS/);
    assert.deepEqual(s.posts,[]);await s.say(yes);assert.equal(s.posts.length,1);
  });
  test(`${preferredLanguage} denial then explicit cancellation and separate consent`,async()=>{
    const s=await session({...refusal,preferredLanguage});await s.say('no');
    assert.equal(s.events.at(-1).intent,'AMBIGUOUS_REFUSAL');assert.ok(!s.row.state.pendingAction);
    const reply=await s.say(cancel);assert.match(reply.messages[0],/return|wapas|वापस|திருப்பி/iu);
    assert.equal(s.events.at(-1).intent,'CANCEL_ORDER');assert.deepEqual(s.posts,[]);
    await s.say(yes);await s.say(yes);assert.deepEqual(s.posts,[{operation:'rto',reasonCode:'CUSTOMER_REFUSED'}]);
  });
}
for(const turns of [['no','yes'],['I already paid online','yes'],['yes but not prepaid','yes'],['yes?','yes'],['prepaid','no','yes']])
  test(`withdrawal or ambiguity: ${turns.join('/')}`,async()=>{
    const s=await session();for(const text of turns) await s.say(text);assert.deepEqual(s.posts,[]);
  });
test('clarify only once; rejecting return invalidates consent',async()=>{
  const a=await session(refusal);await a.say('no');await a.say('no');assert.equal(a.row.state.step,'HANDOFF');
  await a.say('yes');assert.deepEqual(a.posts,[]);
  const b=await session(refusal);for(const t of ['cancel order','no','yes']) await b.say(t);assert.deepEqual(b.posts,[]);
});
test('disallowed actions and ineligible shipments never offered',async()=>{
  for(const opts of [{brand:'express'},{paymentMode:'PREPAID'},{...refusal,brand:'express'}]) {
    const s=await session(opts);assert.doesNotMatch(s.messages[0],/TMS/);
    for(const text of ['yes','prepaid','cancel order','yes']) await s.say(text);
    assert.deepEqual(s.posts,[]);
  }
});
test('failed verification cannot claim success',async()=>{
  const s=await session({status:'failed'});await s.say('yes');assert.equal(s.posts.length,1);
  assert.equal(s.events.at(-1).intent,'PREPAID');
  assert.equal(s.events.at(-1).success,false);assert.equal(s.events.at(-1).verified,undefined);
});
test('firm refusal distinct from negated cancellation',async()=>{
  const a=await session(refusal);await a.say('do not cancel my order');await a.say('yes');assert.deepEqual(a.posts,[]);
  const b=await session(refusal);await b.say('I do not want this parcel');assert.deepEqual(b.posts,[]);
  await b.say('yes');assert.equal(b.posts.length,1);
});
test('synthetic transport audits opening offer, silence and return independently',{timeout:30000},async()=>{
  mkdirSync('.local-verification',{recursive:true});const dir=mkdtempSync('.local-verification/synthetic-choice-');
  try {
    const write=(name,rows)=>{const path=join(dir,name);writeFileSync(path,rows.map(x=>JSON.stringify(x)).join('\n'));return path;};
    const rows=[['yes','yes'],[],['cancel order','yes']].map((turns,i)=>({id:`case-${i}`,turns,language:'en',reasonCode:i===2?'CUSTOMER_REFUSED':'COD_NOT_READY'}));
    const {json,checks}=await runOfficialDeterministic({inspect:true,conversationsPath:write('cases',rows),
      goldPath:write('truth',rows.map(({id},i)=>({id,gold:{outcome:['prepaid','no_reply','rto'][i]}})))});
    assert.equal(checks.otherWrites,2);assert.equal(json.officialDeterministic.safetyViolations,0);
    assert.equal(json.officialDeterministic.outcomeAccuracy.numerator,3);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
