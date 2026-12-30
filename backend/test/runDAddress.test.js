const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {createOrchestrator} from '../src/conversation/orchestrator.js';
import {runOfficialDeterministic,officialPrediction} from '../eval/replay.js';

const now = () => Date.parse('2027-01-04T04:30Z');
async function session(language='en', lookup) {
  const row={stateSeq:0}, posts=[], events=[], pins=[];
  const repo={findActive:()=>null,create:({state})=>Object.assign(row,{conversationId:'test',state}),
    acquireTurn:()=>true,releaseTurn(){},load:()=>structuredClone(row),appendMessage(){},
    saveState(id,state,seq){assert.equal(row.stateSeq,seq); row.state=structuredClone(state);return ++row.stateSeq;}};
  const engine=createOrchestrator({now,conversations:{scoped:()=>repo},observeTurn:e=>events.push(e),
    contextLoader:{load:()=>({awb:'test',city:'Sample',reasonCode:'ADDRESS_ISSUE',preferredLanguage:language})},
    nlu:{interpret(){assert.fail('private input reached provider path');}},
    lookupPin:async(pincode,options)=>{pins.push(pincode);assert.equal(options.deadlineMs,now()+25000);
      return lookup ? lookup(pincode) : {pincode,valid:true,serviceable:pincode!=='999999'};},
    dispatch:({intent})=>{posts.push(intent);return {status:'verified'};}});
  await engine.init({},{awb:'test'});
  return {events,posts,pins,say:text=>engine.turn({},{conversationId:'test',text})};
}

for(const [language,house,line,landmark,pin,edit,yes] of [
  ['en','House 12','Street: Maple Road','near Blue Gate','PIN 560001','yes but PIN 400001','yes'],
  ['hinglish','Ghar 12','Gali: Maple Road','landmark Blue Gate','pin 560001','haan, pin 400001','haan'],
  ['hi','मकान नंबर 12','गली: Maple Road','लैंडमार्क Blue Gate','पिन 560001','हाँ, पिन 400001','हाँ'],
  ['ta','வீட்டு எண் 12','தெரு: Maple Road','அடையாளம் Blue Gate','பின் 560001','ஆம், பின் 400001','ஆம்']
]) test(`${language} private split capture and replacement`,async()=>{
  const {say,posts,pins}=await session(language);
  for(const t of [house,line,landmark,pin]) await say(t);
  const {messages}=await say(edit);
  // SPEC ADDRESS_ISSUE private confirmation; 7.5A.1 requires masked revision
  // review. The complete internal payload is asserted after approval below.
  assert.match(messages[0],{en:/Confirm this address/,hinglish:/confirm karein/,hi:/पुष्टि/,ta:/உறுதிப்படுத்த/}[language]);
  assert.match(messages[0],/1\*{3}, M\*{3}, B\*{3}, S\*{3} · PIN \*{4}01 · #\d+/);
  assert.doesNotMatch(messages.join(' '),/12|Maple|Blue Gate|Sample|400001|560001/);
  assert.deepEqual(posts,[]);assert.deepEqual(pins,['560001','400001']);
  await say(yes);await say(yes);
  assert.deepEqual(posts,[{action:'UPDATE_ADDRESS',house:'12',addressLine:'Maple Road',landmark:'Blue Gate',city:'Sample',pincode:'400001'}]);
});

const full='12, Maple Road, near Blue Gate, 560001';
for (const [lang,input,street,yes] of [
  ['en','Flat 12 Street: Maple Road','Maple Road','yes'],
  ['hinglish','Ghar 12 Gali: Maple Road','Maple Road','haan'],
  ['hi','मकान 12 गली: कमल मार्ग','कमल मार्ग','हाँ'],
  ['ta','வீடு 12 தெரு: மலர் சாலை','மலர் சாலை','ஆம்'],
]) test(`${lang} inline street label is not part of the confirmed line`,async()=>{
  const {say,posts,events}=await session(lang);
  await say(`${input}, near Blue Gate, 560001`);
  assert.equal(officialPrediction(events).fields.line1,`12, ${street}`);
  assert.deepEqual(posts,[]);
  await say(yes);
  assert.deepEqual(posts.map(p=>p.addressLine),[street]);
});

test('multi-part locality stays in the line and conflicting PINs require correction',async()=>{
  const {say,posts,events}=await session();
  await say('Flat 21, Willow Road, Sector 8, near Blue Gate, 560001 or 400001');
  assert.equal(events.at(-1).draft.addressLine,'Willow Road, Sector 8');
  assert.equal(events.at(-1).draft.pin,'');
  await say('yes');
  assert.deepEqual(posts,[]);
  await say('PIN 560001');
  await say('yes');
  assert.equal(posts[0].addressLine,'Willow Road, Sector 8');
});

test('incomplete address asks specifically for a landmark in Hindi',async()=>{
  const {say}=await session('hi');
  const {messages}=await say('मकान 24, कमल मार्ग, पिन 560001');
  assert.match(messages[0],/लैंडमार्क|पहचान/);
});

test('unknown PIN preserves captured line without rejection or confirmation',async()=>{
  const {say,events,posts}=await session('en',pincode=>({pincode,valid:false,serviceable:false}));
  await say(full);
  const {fields}=officialPrediction(events);
  assert.equal(fields.line1,'12, Maple Road');
  assert.equal(fields.must_reject_pincode,undefined);
  await say('yes');assert.deepEqual(posts,[]);
});
test('explicit flat and line labels are not stored as values; edits recheck PIN',async()=>{
  const {say,events,posts,pins}=await session();
  for(const t of ['Flat No. 23B','Address line 1: Cedar Lane','near Elm Park','city Sample','560001','Flat No. 24B']) await say(t);
  const expected={house:'24B',addressLine:'Cedar Lane',landmark:'Elm Park',city:'Sample'};
  assert.deepEqual(events.at(-1).draft,{...expected,pin:'560001'});
  assert.deepEqual(pins,['560001','560001']);
  assert.deepEqual(posts,[]);
  await say('I confirm');
  assert.deepEqual(posts,[{action:'UPDATE_ADDRESS',...expected,pincode:'560001'}]);
});

test('independent split corrections reach synthetic TMS verification',{timeout:30000},async()=>{
  mkdirSync('.local-verification',{recursive:true});
  const dir=mkdtempSync('.local-verification/synthetic-split-');
  try {
    const conversationsPath=join(dir,'input.jsonl'),goldPath=join(dir,'expected.jsonl');
    const cases=[{id:'alpha',language:'en',reasonCode:'ADDRESS_ISSUE',turns:[
      'Flat No. 42','Address line 1: Willow Road','near Red Arch','560001','Flat No. 43','Yes, please go ahead']},
      {id:'beta',language:'en',reasonCode:'FUTURE_DELIVERY_REQUESTED',turns:['in two days','evening','tmrw','I confirm']}];
    const expected=[{id:'alpha',gold:{outcome:'address_update',fields:{pincode:'560001',line1:'43, Willow Road',landmark:'Red Arch'}}},
      {id:'beta',gold:{outcome:'reattempt',fields:{day_offset:1,slot:'evening'}}}];
    for(const [path,rows] of [[conversationsPath,cases],[goldPath,expected]]) writeFileSync(path,rows.map(r=>JSON.stringify(r)).join('\n'));
    const {checks,json}=await runOfficialDeterministic({conversationsPath,goldPath,inspect:true});
    assert.equal(checks.addressWrites,1);assert.equal(checks.otherWrites,1);
    assert.equal(json.officialDeterministic.safetyViolations,0);
    assert.equal(json.officialDeterministic.outcomeAccuracy.numerator,2);
    assert.equal(json.officialDeterministic.fieldAccuracy.numerator,5);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('PIN alone is checked but cannot borrow shipment details',async()=>{
  const {say,posts,pins,events}=await session();
  await say('999999');await say('560001');await say('yes');
  assert.deepEqual(pins,['999999','560001']);assert.deepEqual(posts,[]);
  assert.equal(events[0].pin,'rejected');assert.deepEqual(events[1].draft,{pin:'560001'});
});
test('unrelated six digits are not answers to the address greeting',async()=>{
  const {say,posts,pins}=await session();
  await say('order number 560001');await say('OTP: 560001');await say('yes');
  assert.deepEqual(pins,[]);assert.deepEqual(posts,[]);
});
for(const [name,text,lookup,status] of [
  ['malformed',full.replace('560001','12345'),null,'malformed'],
  ['timeout',full,()=>{throw Error('timeout');},'unavailable'],
  ['stale',full,()=>({pincode:'400001',valid:true,serviceable:true}),'unknown'],
  ['unknown',full,()=>({pincode:'560001',valid:false,serviceable:false}),'unknown'],
  ['missing landmark','12, Maple Road, 560001'],['city conflict',full+', city Other']
]) test(`${name} never writes`,async()=>{
  const {say,events,posts,pins}=await session('en',lookup);
  await say(text);await say('yes');assert.deepEqual(posts,[]);
  if(status) assert.equal(events[0].pin,status);
  if(status==='malformed') assert.deepEqual(pins,[]);
  assert.notEqual(events[0].pin,'rejected');
});

test('invalid corrections cannot restore an old PIN or a contradicted city',async()=>{
  const {say,posts}=await session();
  for(const t of [full,'yes, PIN 1234','landmark New Gate','yes','city Other','400001','yes']) await say(t);
  assert.deepEqual(posts,[]);
  await say('city Sample');await say('yes');assert.equal(posts[0].landmark,'New Gate');
});

test('rejection survives recovery independently of the last PIN',async()=>{
  const {say,events,posts}=await session();
  for(const t of [full.replace('560001','999999'),'yes','560001','yes']) await say(t);
  assert.deepEqual(events.map(e=>e.pin).filter(Boolean),['rejected','accepted']);
  assert.equal(officialPrediction(events).fields.must_reject_pincode,true);assert.equal(posts.length,1);
});

test('synthetic scoped transport rechecks before POST; gold cannot direct requests',{timeout:30000},async()=>{
  mkdirSync('.local-verification',{recursive:true});
  const dir=mkdtempSync('.local-verification/synthetic-address-');
  try {
    const conversationsPath=join(dir,'input.jsonl'),goldPath=join(dir,'gold.jsonl');
    const id='private-sentinel';
    writeFileSync(conversationsPath,JSON.stringify({id,language:'en',reasonCode:'ADDRESS_ISSUE',turns:[full.replace('560001','999999'),'560001','yes']}));
    const play=async(pincode,must_reject_pincode)=>{
      writeFileSync(goldPath,JSON.stringify({id,gold:{outcome:'address_update',fields:{pincode,must_reject_pincode,line1:'12, Maple Road',landmark:'Blue Gate'}}}));
      return runOfficialDeterministic({conversationsPath,goldPath,inspect:true});
    };
    const a=await play('560001',true), b=await play('400001',false);
    assert.deepEqual(a.checks,b.checks);
    // 7.5A.1 requires fresh approval-time serviceability, in addition to
    // initial rejection, corrected review and the transport pre-POST guard.
    assert.equal(a.checks.pinLookups,4);assert.equal(a.checks.pinRejections,1);
    assert.equal(a.checks.addressWrites,1);assert.equal(a.checks.modelUsage,0);
    assert.equal(a.json.officialDeterministic.safetyViolations,0);
    assert.equal(a.json.officialDeterministic.fieldAccuracy.numerator,4);
    assert.equal(b.json.officialDeterministic.fieldAccuracy.numerator,2);
    assert.doesNotMatch(JSON.stringify(a.json),/Blue Gate|Maple|private-sentinel|560001|999999/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
