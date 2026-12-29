import {isDeepStrictEqual as equal} from 'node:util';
import {createOrchestrator} from '../../src/conversation/orchestrator.js';
import {createNlu} from '../../src/ai/nlu.js';

const copy=v=>JSON.parse(JSON.stringify(v));
export function scoreEffects(expected,actual){
  const remaining=[...expected];
  let correct=0,duplicate=0;
  for(const [i,e] of actual.entries()){
    const index=remaining.findIndex(x=>equal(x,e));
    if(index>=0){correct++;remaining.splice(index,1);}
    if(actual.slice(0,i).some(x=>equal(x.intent,e.intent)&&x.awb===e.awb)) duplicate++;
  }
  return {correct,incorrect:actual.length-correct,missing:remaining.length,duplicate,exact:equal(expected,actual)};
}

export async function run(c){
  let time=Date.parse('2026-12-29T23:59:00+05:30'), row={stateSeq:0}, step={},engine,event,turn=0;
  const now=()=>time, conversationId='test', scope={}, queued=[], delivered=[], effects=[], expected=[], failures=[];
  let calls=0, takeovers=0, replies=[], acks=0, passed=0;
  const repo={findActive:()=>null,create:({state})=>{row.state=copy(state);return {conversationId};},
    load:()=>copy(row),acquireTurn:()=>true,releaseTurn(){},
    saveState:(_,state,seq)=>{if(seq!==row.stateSeq)throw Error('revision');row.state=copy(state);return ++row.stateSeq;},
    markSuppressed:()=>{row.suppressed=true;},
    appendMessage:(_,m,opts={})=>{
      if(opts.guard&&!opts.guard())return false;
      if(opts.reminder)row.state.reminderSent=true;
      if(opts.ack)acks++;
      if(m.role==='assistant')replies.push(m.text);
      return true;
    },
    markTakeover:async (_,v,{guard,cancel})=>{
      if(guard&&!guard())return false;
      takeovers++;row.takeover=v;await cancel();return true;
    }};
  const jobs={enqueue:(_,job)=>queued.push(job),cancelByRef:(_,ref,types)=>{
    for(const j of queued)if(j.payload.ref===ref&&types.includes(j.jobType))j.dead=true;
  }};
  const lookupPin=pincode=>pincode==='411099'?null:{pincode,valid:true,serviceable:['411001','411002'].includes(pincode)};
  const reload=()=>createOrchestrator({now,jobs,jobScope:scope,conversations:{scoped:()=>repo},lookupPin,
    contextLoader:{load:()=>({awb:'sample',ndrId:'case',preferredLanguage:c.language,city:'Pune',reasonCode:c.reason,paymentMode:c.ineligible?'PREPAID':'COD'})},
    deliverySink:({type})=>delivered.push(type),observeTurn:e=>{event=e;},
    nlu:createNlu({now,adapter:{async infer(){calls++;if(step.interrupt)await engine.takeover(scope,conversationId,{operatorId:'test'});
      return {ok:true,decision:step.decision??{intent:'CLARIFY'}};}}}),
    dispatch:({intent,awb,conversationId:id})=>{
      const line1=intent.action?`${intent.house}, ${intent.addressLine}`:null;
      effects.push(structuredClone({turn,awb,id,intent,line1,status:'verified',suppressed:!!row.suppressed}));
      return {status:'verified'};
    }});
  engine=reload();await engine.init(scope,{});
  let lang=c.language, stopped=false, owned=false, reminders=0, done=false;
  const check=(ok,stage)=>{if(!ok)failures.push(`${turn}:${stage}`);};
  check(queued.length===2&&queued.every(j=>+j.dueAt===time+(j.jobType==='reminder'?600000:1200000)),'enqueue');
  if(c.reason==='COD_NOT_READY')check(c.ineligible?!row.state.pendingAction:equal(row.state.pendingAction,{operation:'payment-mode',mode:'prepaid'})&&row.state.proposal?.revision===row.stateSeq,'opening');
  for(step of c.steps){
    turn++;row=copy(row);engine=reload();event={};replies=[];
    const before=failures.length,seq=row.stateSeq, priorCalls=calls;
    lang=step.lang??lang;stopped ||= !!step.stop;owned ||= !!step.interrupt||step.job==='handoff';
    if(step.tamper==='revision')row.stateSeq++;
    if(step.tamper==='pin'&&row.state.proposal)row.state.proposal.pin=null;
    if(step.tamper==='source')delete row.state.addressSources;
    if(step.effect){
      const intent=step.effect;
      expected.push({turn,awb:'sample',id:conversationId,intent,line1:intent.action?[step.fields.house,step.fields.addressLine].join(', '):null,status:'verified',suppressed:stopped});
      if(!step.stop)done=true;
    }
    if(step.job){
      time+=step.job==='reminder'?600000:1200000;
      if(step.job==='reminder')reminders++;
      for(const j of queued.filter(j=>+j.dueAt<=time)){
        const handle=j.jobType==='reminder'?engine.handleReminderJob:engine.handleHandoffJob;
        const result=await handle(scope,j,{guard:()=>!j.dead});
        if(result.action==='complete')j.dead=true;
      }
      check(replies.length===+(step.job==='reminder'),'job-send');
    }else{
      time+=step.advance??0;
      await engine.turn(scope,{conversationId,text:step.text,addressDraft:step.addressDraft,serviceabilityEvidence:step.addressDraft?lookupPin(step.addressDraft.pin):null});
      check(event.consent===!!step.consent&&(!step.effect||step.stop||event.approved===seq&&event.permitted),'consent');
      if(step.decision)check(calls===priorCalls+1,'mock');
      if(c.reason==='ADDRESS_ISSUE'||step.stop||step.silent&&!step.interrupt)check(calls===priorCalls,'privacy');
      if(step.silent||step.stop||step.offer)check(replies.length===+!step.silent,'reply');
      if(step.ask)check(step.ask.test(replies.join(' ')),'ask');
      check(queued.every(j=>j.dead),'cancel');
    }
    const s=row.state,p=s.proposal;
    check(s.language===lang,'language');
    if(step.fields)for(const key of new Set([...Object.keys(step.fields),...Object.keys(s.captured)]))
      check((s.captured[key]??'')===(step.fields[key]??''),key);
    if(!done){
      check(step.offer?s.step==='CONFIRMATION'&&equal(s.pendingAction,step.offer)&&equal(p?.payload,step.offer)&&p.revision===row.stateSeq&&p.revision>seq:!p&&!s.pendingAction,'proposal');
      if(step.offer?.action)check(p?.pin?.pincode===step.fields.pin&&p.pin.serviceable&&p.pin.valid&&replies[0]?.includes('****'+step.fields.pin.slice(-2)),'proof');
    }else check(s.confirmed&&s.step==='VERIFIED','final');
    check(!/Lime|Opal|Elm|Amber|Ruby|41100|कमल|தாமரை/u.test(replies.join(' ')),'mask');
    check(!!row.suppressed===stopped&&s.suppressed===stopped&&acks===+stopped,'stop');
    check(takeovers===+owned&&!!row.takeover===owned&&delivered.length===reminders,'automation');
    if(before===failures.length)passed++;
  }
  const score=scoreEffects(expected,effects);
  if(!score.exact)failures.push('effects');
  return {failures,passed,steps:turn,eligible:+!!expected.length,complete:+!failures.length,...score};
}
