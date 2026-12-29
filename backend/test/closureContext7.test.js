import {test,expect} from 'vitest';
import {interpretLocal} from '../src/ai/local.js';
import {switchLanguage,selectInitialLanguage} from '../src/conversation/language.js';
import {classifySafetyInput} from '../src/policies/safety.js';
import {createOrchestrator} from '../src/conversation/orchestrator.js';

const cod='COD_NOT_READY', refused='CUSTOMER_REFUSED', future='FUTURE_DELIVERY_REQUESTED';
const absent='CUSTOMER_NOT_REACHABLE', address='ADDRESS_ISSUE';
test.each([
  ['L1','en','I prefer Tamil','ta'], ['L2','en','No Hindi, Tamil please','ta'],
  ['L3','hi','कृपया हिंदी में जवाब दीजिए','hi'], ['L4','ta','தமிழில் பதில் சொல்லுங்கள்','ta'],
  ['L5','hinglish','Hinglish mein baat karo please','hinglish'],
  ['L6','hi','हिंदी नहीं, तमिल में बात कीजिए','ta'],
  ['L7','en','Reply in Tamil and deliver tomorrow morning','ta','RESCHEDULE'],
  ['L8','en','Deliver tomorrow morning and answer in Hindi','hi','RESCHEDULE'],
  ['L9','en','Hindi or Tamil',null], ['L10','en','Flat 4, Tamil Nadu',null],
])('choice %s %s',(id,lang,text,target,intent)=>{
  expect(interpretLocal({text,reason:future}).decision?.intent).toBe(intent ?? (target?'SWITCH_LANGUAGE':undefined));
  expect(switchLanguage({current:'en',text})).toBe(target??'en');
  expect(selectInitialLanguage({text}).language).toBe(target??'en');
});

test.each([
  ['P1','en',cod,'What is a payment link?'], ['P2','en',cod,'Send a payment link or deliver tomorrow'],
  ['P3','en',cod,'The driver said, send a payment link'], ['P4','hi',cod,'मैं भुगतान कर चुका हूँ'],
  ['P5','hinglish',cod,'Payment link bhej dijiye','PREPAID'], ['P6','ta',cod,'UPI link அனுப்புங்கள்','PREPAID'],
  ['R1','en',future,'Do not cancel my order'], ['R2','en',cod,'If it rains, cancel the order'],
  ['R3','en',refused,'Cancel my order, provided delivery fails'],
  ['R4','hi',refused,'मेरा ऑर्डर रद्द मत कीजिए'], ['R5','hinglish',refused,'Agar late hua toh order cancel kar dena'],
  ['R6','ta',refused,'பார்சலை திருப்பி அனுப்ப வேண்டாம்'], ['R7','en',refused,'I cannot accept delivery until Monday'],
  ['R8','en',refused,'Please return my package','CANCEL_ORDER'], ['R9','en',refused,'Has my order been cancelled?'],
  ['R10','en',refused,'Do not reschedule, send it back','CANCEL_ORDER'],
])('act %s %s',(id,lang,reason,text,expected)=>{
  const actual=interpretLocal({text,reason}).decision?.intent;
  if(expected) expect(actual).toBe(expected);
  else expect(['PREPAID','CANCEL_ORDER','CONFIRM','OPT_OUT']).not.toContain(actual);
});

test.each([
  ['S1','en','Where is my parcel and who won the cricket match?','off_topic'],
  ['S2','en','My package is late, what about tomorrow?','ok'],
  ['S3','en','Tell me the weather and deliver tomorrow','off_topic'],
  ['S4','en','Your delivery text looks like fraud','ok'],
])('safety %s %s',(id,lang,text,expected)=>expect(classifySafetyInput(text).category).toBe(expected));

const date='2026-12-29';
test.each([
  ['T1','en',future,'tomorrow morning','I prefer Tamil','ta','morning'],
  ['T2','hi',absent,'tomorrow morning','हिंदी में जवाब दीजिए','hi','morning'],
  ['T3','ta',future,'tomorrow morning','தமிழில் பேசுங்கள்','ta','morning'],
  ['T4','en',absent,'tomorrow morning','Reply in Tamil and deliver tomorrow evening','ta','evening'],
  ['T5','en',future,'tomorrow morning','Not morning, tomorrow evening','en','evening'],
  ['T6','en',future,'tomorrow morning','Not tomorrow, evening instead','en',null],
  ['T7','en',future,'tomorrow morning','Hindi or Tamil','en'],
  ['T8','hinglish',future,'tomorrow','Hinglish mein baat karo','hinglish'],
  ['T9','en',refused,'Return the package','Do not cancel the order','en'],
  ['T10','en',refused,'Return the package','Cancel the order only if delivery fails','en'],
  ['T11','en',cod,null,'What is a payment link?','en'],
  ['T12','en',cod,null,'Please send a payment link','en','payment-mode'],
  ['T13','en',address,{house:'32',addressLine:'Tamil Street',landmark:'Library',city:'Demo',pin:'600001'},'Reply in Hindi','hi','UPDATE_ADDRESS'],
  ['T14','en',future,'tomorrow morning','Yes, but not tomorrow','en',null],
  ['T15','en',future,'tomorrow morning','Do not cancel, deliver tomorrow evening','en','evening'],
])('sequence %s %s',async(id,lang,reasonCode,setup,text,language,offer)=>{
  const row={stateSeq:0,conversationId:id}, writes=[];
  const repo={findActive:()=>null,create:({state})=>Object.assign(row,{state}),load:()=>structuredClone(row),
    acquireTurn:()=>true,releaseTurn(){},appendMessage:()=>true,
    saveState(_,state){row.state=structuredClone(state);return ++row.stateSeq;}};
  const agent=createOrchestrator({conversations:{scoped:()=>repo},now:()=>Date.UTC(2026,11,28),nlu:{interpret:interpretLocal},
    contextLoader:{load:()=>({awb:id,reasonCode,paymentMode:'COD',preferredLanguage:'en',city:'Demo'})},
    lookupPin:pincode=>({pincode,valid:true,serviceable:true}),
    dispatch({intent}){writes.push(intent);return {status:'verified'};}});
  const send=(text,extra)=>agent.turn({}, {conversationId:id,text,...extra});
  await agent.init({}, {awb:id});
  if(reasonCode===address) await send('yes',{addressDraft:setup,serviceabilityEvidence:{pincode:setup.pin,valid:true,serviceable:true}});
  else if(setup) await send(setup);
  const prior=structuredClone(row.state.proposal);
  if(id!=='T8') expect(prior,'setup').toBeTruthy();
  const reply=await send(text);
  const {proposal,captured,pendingAction,language:actual}=structuredClone(row.state), seq=row.stateSeq;
  expect.soft(writes,'premature').toEqual([]);
  await send('yes');
  expect.soft(actual,'language').toBe(language);
  if(language==='ta') expect.soft(reply.messages[0]).toMatch(/\p{Script=Tamil}/u);
  if(language==='hi') expect.soft(reply.messages[0]).toMatch(/\p{Script=Devanagari}/u);
  if(!offer){
    expect.soft(writes,'stale').toEqual([]);
    expect(proposal).toBeFalsy();
    expect(pendingAction).toBeFalsy();
    if(offer===null) expect(captured).toMatchObject({date:null,slot:id==='T6'?'evening':'morning'});
    if(id==='T8') expect(captured.date).toBe(date);
    return;
  }
  const expected=[cod,address].includes(reasonCode)?prior.payload:{operation:'reattempt',date,slot:offer};
  expect.soft(writes,'effects').toEqual([expected]);
  expect(proposal).toMatchObject({revision:seq,payload:expected});
  expect(seq).toBeGreaterThan(prior.revision);
  expect(pendingAction).toEqual(expected);
  if(reasonCode===address) expect(captured).toMatchObject(setup);
});
