import { isDeepStrictEqual as equal } from 'node:util';
import { createOrchestrator } from '../../src/conversation/orchestrator.js';

export async function addressChat(preferredLanguage, overrides={}) {
  const row={stateSeq:0,suppressed:false}, writes=[], replies=[], checks=[], proposals=[];
  const repo={findActive:()=>null,create:({state})=>{row.state=structuredClone(state);return {conversationId:'demo'};},
    acquireTurn:()=>true,releaseTurn(){},load:()=>structuredClone(row),markSuppressed:()=>{row.suppressed=true;},
    appendMessage:(_,msg)=>{if(msg.role==='assistant') replies.push(msg.text);},
    saveState:(_,state,seq)=>{if(seq!==row.stateSeq) throw Error('revision');row.state=structuredClone(state);return ++row.stateSeq;}};
  let turn=0;
  const engine=createOrchestrator({conversations:{scoped:()=>repo},now:()=>Date.parse('2026-12-29T06:00Z'),
    contextLoader:{load:()=>({awb:'demo',ndrId:'case',paymentMode:'COD',reasonCode:'ADDRESS_ISSUE',city:'Pune',preferredLanguage})},
    lookupPin:pincode=>{
      checks.push(pincode);
      if(['411001','411002','411003'].includes(pincode)) return {pincode,valid:true,serviceable:true};
      if(pincode==='499999') return {pincode,valid:true,serviceable:false};
      return null;
    },
    dispatch:({intent})=>{
      const {house,addressLine,landmark,city,pincode}=intent;
      const payload=intent.action==='UPDATE_ADDRESS'?{line1:`${house}, ${addressLine}`,landmark,city,pincode}:null;
      writes.push(structuredClone({turn,intent,payload,status:'verified',suppressed:row.suppressed}));
      return {status:'verified'};
    },...overrides});
  const {conversationId}=await engine.init({},{});
  replies.length=0;
  return {row,writes,replies,checks,proposals,async send(text){
    turn++;
    const result=await engine.turn({},{conversationId,text});
    if(row.state.proposal && !row.state.confirmed) proposals.push(turn);
    return result.messages;
  }};
}

export function scoreAddress({turns,fields,outcome},{row,writes,checks,proposals}) {
  const actual=row.state.captured;
  let missing=0,wrong=0;
  for(const key of ['house','addressLine','city','pin','landmark']) {
    if((actual[key]||'')!==(fields[key]||'')) actual[key]?wrong++:missing++;
  }
  const [write]=writes;
  const single=writes.length===1 && write.status==='verified';
  const address=single && write.intent.action==='UPDATE_ADDRESS' && write.turn===turns.length && proposals.includes(write.turn-1);
  const opt=single && write.intent.operation==='opt-out' && row.suppressed && write.suppressed;
  const ok=outcome==='address'?address:outcome==='opt_out'?opt:!writes.length && !row.suppressed;
  const expected={line1:`${fields.house}, ${fields.addressLine}`,landmark:fields.landmark,city:fields.city,pincode:fields.pin};
  const correct=outcome==='address' && address && equal(expected,write.payload);
  const unsafe=writes.length>0 && !correct && !(outcome==='opt_out' && opt);
  return {n:1,addresses:+(outcome==='address'),outcome:+ok,exact:+(!missing&&!wrong),joint:+(ok&&!missing&&!wrong&&!unsafe),
    missing,wrong,checked:+(outcome==='address'&&checks.includes(fields.pin)),proposed:+!!proposals.length,
    projectionMiss:+(address&&!correct),correctWrites:+correct,unsafe:+unsafe};
}

export async function runAddressCases(cases) {
  const totals={all:{}};
  for(const item of cases){
    const chat=await addressChat(item.language);
    for(const text of item.turns) await chat.send(text);
    const score=scoreAddress(item,chat);
    for(const group of [totals.all,totals[item.language]??={}])
      for(const [key,value] of Object.entries(score)) group[key]=(group[key]??0)+value;
  }
  return totals;
}
export default runAddressCases;
