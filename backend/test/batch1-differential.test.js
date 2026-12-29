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

async function fresh(c,text,operation) {
  const previous=c.doc.state.proposal;
  await c.say(text);
  expect(c.doc.state.proposal?.revision).toBeGreaterThan(previous?.revision ?? 0);
  expect(c.doc.state.pendingAction.operation).toBe(operation);
  expect(c.dispatch).not.toHaveBeenCalled();
  await c.say('yes');
  expect(c.dispatch).toHaveBeenCalledTimes(1);
  await c.say('yes');
  expect(c.dispatch).toHaveBeenCalledTimes(1);
}

describe('prepaid',()=>{
  it.each(['GPay only','prepaid only','UPI please','yes, GPay','online payment is fine','I will use GPay',
    'UPI se kar dungi','online payment karunga','यूपीआई से भुगतान करूंगा','ऑनलाइन भुगतान कर दूंगी',
    'आनलाइन पेमेंट','ऑनलाइन पेमेंट','ஆன்லைனில் பணம் செலுத்துவேன்'])('choice %s',async text=>{
    expect.soft(local(cod,text)?.intent).toBe('PREPAID');
    await fresh(await chat(cod),text,'payment-mode');
  });
  it.each(['UPI','GPay'])('requires live offer %s',async text=>{
    expect(local(cod,text)?.intent).not.toBe('PREPAID');
    await fresh(await chat(cod),text,'payment-mode');
    const stale=await chat(cod);
    stale.doc.stateSeq++;
    await withdrawn(stale,text);
    const absent=await chat(cod);
    await absent.say('no');
    await withdrawn(absent,text);
  });
  it.each(['I have UPI','GPay or cash','already paid with GPay','UPI only?','can I use UPI',
    'GPay only, actually no','UPI se kar dungi?','I used UPI yesterday'])('no choice %s',async text=>{
    expect(local(cod,text)?.intent).not.toBe('PREPAID');
    await withdrawn(await chat(cod),text);
  });
  it('does not offer conversion for prepaid shipments',async()=>{
    await withdrawn(await chat(cod,'PREPAID'),'UPI only');
  });
});

async function withdrawn(c,text) {
  await c.say(text);
  expect(c.doc.state.proposal).toBeFalsy();
  expect(c.doc.state.pendingAction).toBeFalsy();
  await c.say('yes');
  expect(c.dispatch).not.toHaveBeenCalled();
}

describe('returns and STOP',()=>{
  it.each(['please return it to the driver','send it back with the courier'])('direct %s',async text=>{
    expect.soft(local(refused,text)?.intent).toBe('CANCEL_ORDER');
    await fresh(await chat(refused),text,'rto');
  });
  it.each(['the driver said return it to the courier','if late, return it to the driver',
    'do not send it back with the courier','maybe return it to the driver',
    'return it to the driver or deliver tomorrow','the courier will return it to the driver'])('not direct %s',async text=>{
    expect(local(refused,text)?.intent).not.toBe('CANCEL_ORDER');
    await withdrawn(await chat(refused),text);
  });
  it.each(['stop, thank you!','stop calling me, thank you','do not call me, thanks','stop thanks'])('preempt %s',async text=>{
    const c=await chat(cod);
    expect(c.doc.state.proposal).toBeTruthy();
    expect.soft(local(cod,text)?.intent).toBe('OPT_OUT');
    await c.say(text);
    expect(c.doc.state).toMatchObject({step:'OPT_OUT',proposal:null,pendingAction:null});
    expect(c.dispatch.mock.calls[0][0].intent.operation).toBe('opt-out');
    await c.say('yes');
    expect(c.dispatch).toHaveBeenCalledTimes(1);
  });
  it.each(['thank you','"stop", thank you','do not stop calling me, thank you',
    'stop the van, thank you','stop, thank you for waiting'])('not STOP %s',async text=>{
    expect(local(cod,text)?.intent).not.toBe('OPT_OUT');
    const c=await chat(cod);
    await c.say(text);
    expect(c.doc.state.step).not.toBe('OPT_OUT');
    expect(c.dispatch).not.toHaveBeenCalled();
  });
});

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
