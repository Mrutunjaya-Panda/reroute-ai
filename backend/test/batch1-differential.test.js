import { describe, expect, it, vi } from 'vitest';
import { interpretLocal } from '../src/ai/local.js';
import { createNlu } from '../src/ai/nlu.js';
import { createUsageRecorder } from '../src/ai/usage.js';
import { createContextLoader } from '../src/conversation/context.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';

const cod = 'COD_NOT_READY', refused = 'CUSTOMER_REFUSED', unavailable = 'CUSTOMER_NOT_REACHABLE';
const local = (reason,text) => interpretLocal({reason,text}).decision;
async function chat(reason, paymentMode = 'COD') {
  const doc = {conversationId:'synthetic', stateSeq:0};
  const messages = [];
  const repo = {
    findActive:()=>null, create:({state})=>Object.assign(doc,{state}), load:()=>doc,
    saveState(id,state,seq) {
      expect(seq).toBe(doc.stateSeq);
      doc.state=state;
      return ++doc.stateSeq;
    },
    acquireTurn:()=>true, releaseTurn:()=>true, markSuppressed:()=>doc.suppressed=true,
    appendMessage:(_,msg)=>messages.push(msg), readMessages:()=>messages,
  };
  const dispatch = vi.fn(async()=>({ok:true,status:'verified',actionId:'test'}));
  const bot = createOrchestrator({
    conversations:{scoped:()=>repo}, dispatch, now:()=>Date.parse('2027-01-04T10:00:00+05:30'),
    jobs:{enqueue:async()=>true,cancelByRef:async()=>1}, nlu:createNlu({usage:createUsageRecorder()}),
    contextLoader:createContextLoader(async ({operation,awb})=>operation==='ndr-lookup'
      ? {events:[{ndr_id:'test',reason_code:reason,attempt_no:1,attempted_at:'2027-01-03T10:00:00Z'}]}
      : {shipment:{awb,preferred_language:'en',city:'Bengaluru',payment_mode:paymentMode,cod_amount:350}}),
  });
  const scope={tenantId:'a'.repeat(24)};
  const {conversationId}=await bot.init(scope,{awb:'SYNTH-72'});
  return {doc,dispatch, say:text=>bot.turn(scope,{conversationId,text})};
}

async function withdrawn(c,text) {
  await c.say(text);
  expect(c.doc.state.proposal).toBeFalsy();
  expect(c.doc.state.pendingAction).toBeFalsy();
  await c.say('yes');
  expect(c.dispatch).not.toHaveBeenCalled();
}

describe('guards',()=>{
  it.each(['share the payment link, actually no','send a payment link; never mind'])('payment reversal %s',async text=>{
    const c=await chat(cod);
    expect.soft(local(cod,text).intent).toBe('REJECT_OR_CORRECT');
    await withdrawn(c,text);
  });
  it.each(['no cash, share the payment link','Hindi and send me a payment link'])('clear request %s',async text=>{
    const c=await chat(cod);
    expect(local(cod,text).intent).toBe('PREPAID');
    await c.say(text);
    expect(c.doc.state.pendingAction.operation).toBe('payment-mode');
    expect(c.dispatch).not.toHaveBeenCalled();
  });
  it.each(['Tamil or cancel the parcel','cancel my order or Hindi','Hindi or Tamil, cancel the order'])('alternative %s',async text=>{
    const c=await chat(refused);
    await c.say('cancel my parcel');
    expect(c.doc.state.proposal).toBeTruthy();
    expect.soft(local(refused,text)).toBeNull();
    await withdrawn(c,text);
  });
  it.each(['Friday morning, no wait','Friday morning, not sure','Friday morning or Saturday evening','Friday morning or evening'])('withdraw %s',async text=>{
    const c=await chat(unavailable);
    await c.say('tomorrow evening');
    expect(c.doc.state.proposal).toBeTruthy();
    expect.soft(local(unavailable,text)).toMatchObject({dateToken:null,slot:null});
    await withdrawn(c,text);
    expect(c.doc.state.captured.date).toBeFalsy();
    expect(c.doc.state.captured.slot).toBeFalsy();
  });
  it.each(['morning, wait','morning, maybe','morning or evening'])('partial draft %s',async text=>{
    const c=await chat(unavailable);
    await c.say('tomorrow');
    expect(c.doc.state.captured.date).toBeTruthy();
    await withdrawn(c,text);
    expect(c.doc.state.captured.slot).toBeFalsy();
  });
  it.each(['no, Wednesday morning','not tomorrow evening, Wednesday morning'])('replacement %s',async text=>{
    const c=await chat(unavailable);
    await c.say(text);
    expect(c.doc.state.pendingAction).toMatchObject({operation:'reattempt',date:'2027-01-06',slot:'morning'});
  });
});
