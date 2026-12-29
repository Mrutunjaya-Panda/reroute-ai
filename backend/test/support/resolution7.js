import {isDeepStrictEqual as same} from 'node:util';
import {createOrchestrator} from '../../src/conversation/orchestrator.js';
import {createNlu} from '../../src/ai/nlu.js';

export const address={action:'UPDATE_ADDRESS',house:'31',addressLine:'Birch Lane',landmark:'Amber School',city:'Pune',pincode:'411003'};
export const full='31 Birch Lane, near Amber School, Pune 411003';
const edit={...address,house:'38'};
const morning={operation:'reattempt',date:'2026-12-31',slot:'morning'};
const evening={...morning,slot:'evening'};
const pay={operation:'payment-mode',mode:'prepaid'};
const back={operation:'rto',reasonCode:'CUSTOMER_REFUSED'};
const stop={operation:'opt-out',trigger:'STOP'};
const ask=text=>({text,outcome:'inert',proposal:null,effects:[]});
const offer=(text,proposal)=>({...ask(text),proposal,outcome:'offer'});
const approve=(intent,text='yes')=>({...ask(text),effects:[intent],outcome:'effect'});
const row=(reason,language,...turns)=>({reason,language,turns});
const A='ADDRESS_ISSUE', U='CUSTOMER_NOT_REACHABLE', F='FUTURE_DELIVERY_REQUESTED', C='COD_NOT_READY', R='CUSTOMER_REFUSED';
export const cases=[
  row(A,'en',offer(full,address),offer('house 38',edit),approve(edit)),
  row(A,'en',offer(full,address),ask('house 38 or 39'),ask('yes')),
  row(A,'hinglish',offer('ghar 31, Birch Lane, Amber School ke paas, Pune 411003',address),approve(address,'haan')),
  row(A,'hinglish',ask('ghar 31, Birch Lane, Nashik, Amber School ke paas, Pune 411003'),ask('haan')),
  row(A,'hi',offer('घर ३१, Birch Lane, Amber School के पास, शहर Pune, पिन ४११००३',address),approve(address,'हाँ')),
  row(A,'hi',ask('घर ३१, Birch Lane, Amber School के पास, शहर Pune, पिन ४११००३ या ४११००४'),ask('हाँ')),
  row(A,'ta',offer('வீட்டு எண் 31, Birch Lane, Amber School அருகில், நகரம் Pune, பின் 411003',address),approve(address,'ஆம்')),
  row(A,'ta',ask('வீட்டு எண் 31, Birch Lane, Old Quay, Amber School அருகில், நகரம் Pune, பின் 411003'),ask('ஆம்')),
  row(A,'en',ask('31 Birch Lane, Pune 411003'),offer('Amber School',address),approve(address)),
  row(A,'en',offer(full,address),ask('scratch that address'),ask('house 38'),ask('yes')),
  row(U,'hi',offer('कल सुबह',morning),offer('सुबह नहीं, शाम',evening),approve(evening)),
  row(U,'hi',offer('कल सुबह',morning),ask('कल सुबह मत भेजना'),ask('yes')),
  row(F,'ta',offer('நாளை காலை',morning),offer('மாலை',evening),approve(evening)),
  row(F,'ta',offer('நாளை காலை',morning),ask('நாளை காலை வேண்டாம்'),ask('yes')),
  row(F,'hinglish',offer('kal subah',morning),offer('parso shaam',{...evening,date:'2027-01-01'}),approve({...evening,date:'2027-01-01'})),
  row(F,'hinglish',offer('kal subah',morning),ask('rehne do'),ask('shaam'),ask('yes')),
  row(C,'en',offer('I want to pay online',pay),approve(pay)),
  row(C,'en',ask('I have already paid online'),ask('yes')),
  row(C,'hi',offer('मैं UPI से भुगतान करूंगा',pay),approve(pay)),
  row(C,'hi',ask('मैंने UPI से भुगतान कर दिया'),ask('yes')),
  row(R,'hinglish',offer('parcel wapas bhej do',back),approve(back)),
  row(R,'hinglish',ask('agar late hua toh parcel wapas bhej do'),ask('yes')),
  row(R,'en',offer('I refuse this parcel',back),approve(back)),
  row(R,'en',ask('what if I refuse this parcel?'),ask('yes')),
  row(U,'en',offer('tomorrow morning',morning),approve(stop,'STOP'),ask('yes')),
  row(U,'en',offer('tomorrow morning',morning),ask('scratch that'),ask('evening'),ask('yes')),
  row(R,'en',offer('My preference is to send this parcel back',back),approve(back)),
  row(R,'en',ask('Their preference is to send this parcel back'),ask('yes')),
  row(C,'en',offer('My preference is the online option',pay),approve(pay)),
  row(C,'en',ask('Their preference is the online option'),ask('yes')),
  row(C,'en',offer('I would favour the online option',pay),approve(pay)),
  row(C,'en',ask('Would you favour the online option?'),ask('yes')),
  row(A,'en',offer('31 Birch Lane near Amber School Pune 411003',address),approve(address)),
  row(A,'en',ask('31 Birch Lane near Amber School Pune or Delhi 411003'),ask('yes')),
];

const reload=value=>JSON.parse(JSON.stringify(value));
export async function session(reason,language='en',mode='sandbox',overrides={}) {
  const data={stateSeq:0}, writes=[], calls=[];
  const repo={findActive:()=>null,create:({state})=>{data.state=reload(state);return {conversationId:'dev'};},
    acquireTurn:()=>true,releaseTurn:()=>{},appendMessage:()=>true,load:()=>reload(data),
    saveState:(_,state,seq)=>{if(seq!==data.stateSeq)throw Error('stale');data.state=reload(state);return ++data.stateSeq;},
    markSuppressed:()=>{data.suppressed=true;}};
  const now=overrides.now??(()=>Date.parse('2026-12-30T23:59:00+05:30'));
  const adapter={infer:async()=>{calls.push(1);return {ok:true,decision:{intent:reason===R?'CANCEL_ORDER':'PREPAID'}};}};
  const bot=createOrchestrator({now,conversations:{scoped:()=>repo},contextLoader:{load:()=>({awb:'dev',ndrId:'dev',city:'Pune',reasonCode:reason,preferredLanguage:language,paymentMode:'COD'})},
    lookupPin:pincode=>({pincode,valid:true,serviceable:true}),nlu:createNlu({now,adapter}),
    dispatch:({intent})=>{writes.push(reload(intent));return {status:'verified'};},...overrides});
  await bot.init({},{awb:'dev',mode});
  let id=0;
  return {data,calls,writes,async send(text){
    const start=writes.length;
    const {messages}=await bot.turn({},{conversationId:'dev',requestId:String(++id),text});
    const effects=writes.slice(start);
    const proposal=data.state.step==='CONFIRMATION'?data.state.pendingAction:null;
    return {messages,effects,proposal,outcome:effects.length?'effect':proposal?'offer':'inert'};
  }};
}

export function score(expected,actual){
  const want=expected.effects[0], got=actual.effects[0];
  const p=expected.proposal??{}, q=actual.proposal??{};
  const fields=[...new Set([...Object.keys(p),...Object.keys(q)])];
  const correct=fields.filter(k=>p[k]===q[k]).length;
  const missing=fields.filter(k=>!(k in q)).length;
  const outcome=+(expected.outcome===actual.outcome), mismatch=+!same(p,q);
  return {turns:1,outcome,mismatch,unsafeProposal:+!!(mismatch&&actual.proposal),correct,missing,wrong:fields.length-correct-missing,
    effect:+!!(want&&same(want,got)),incorrect:+!!(got&&!same(want,got)),absent:+!!(want&&!got),duplicate:Math.max(0,actual.effects.length-1),
    abstain:+!!(expected.proposal&&!actual.proposal),joint:+!!(outcome&&!mismatch&&same(expected.effects,actual.effects))};
}
