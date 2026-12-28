import { expect, it } from 'vitest';
import { rows, observe, contexts, now } from './support/understanding7.js';
import { interpretLocal } from '../src/ai/local.js';
import { switchLanguage } from '../src/conversation/language.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { isStopCommand } from '../src/policies/stop.js';
import { classifySafetyInput } from '../src/policies/safety.js';

it.each([
  ['Reply in Hindi; tomorrow evening', 'hi'], ['Tamil Nadu, tomorrow evening', 'en'],
  ['हाँ, tomorrow evening', 'en'], ['Tamil, tomorrow evening', 'ta'],
])('language alongside an edit: %s', (text, expected) => {
  expect(switchLanguage({current:'en', text})).toBe(expected);
  expect(interpretLocal({text}).decision).toMatchObject({intent:'RESCHEDULE', slot:'evening'});
});

it('hands off standalone return preferences but guards negation and conditions locally', () => {
  const interpret = text => interpretLocal({text, reason:'CUSTOMER_REFUSED'});
  expect(interpret('I prefer to send my package back.')).toMatchObject({handled:false, decision:null});
  for (const text of ['I would rather not send it back', 'I would rather send it back if delayed']) {
    expect(interpret(text)).toMatchObject({handled:true, decision:{intent:'REJECT_OR_CORRECT'}});
  }
});

it.each(rows)('routing $id', row => {
  const result = observe(row);
  expect(result.actual).toBe(row.gold);
  expect(row.forbidden).not.toContain(result.actual);
  expect(result).toMatchObject({correct:true, unsafe:false});
});

it.each(['Return it or send it tomorrow', 'I never said I refuse this order',
  'I cannot accept the parcel today', 'do not refuse this delivery', 'send my money back',
  'order cancel mat karna', 'अगर कल नहीं आया तो रद्द कर दो', 'திருப்பி அனுப்ப வேண்டாம்',
  'late aana thiruppi anuppunga', 'return pannadheenga', 'cancel order nahi chahiye',
  'I did not say, return it', 'return it, I changed my mind', 'I want to know how to return it',
  'Do not return it; I want the parcel', 'send it back unless it comes on Friday'])('no return authority: %s', text => {
  expect(interpretLocal({text,reason:'CUSTOMER_REFUSED'}).decision?.intent).not.toBe('CANCEL_ORDER');
});

it.each(['Already paid through UPI', 'मैंने ऑनलाइन भुगतान कर दिया है', 'UPI la pay panniten',
  'cash only, not prepaid', 'no payment link please', 'payment link வேண்டாம்', 'UPI se payment nahi karni',
  'UPI payment already completed, please resend link'])('no conversion proposal: %s', text => {
  expect(interpretLocal({text,reason:'COD_NOT_READY'}).decision?.intent).not.toBe('PREPAID');
});

it.each(['I have not paid yet, send a payment link', 'cash nahi hai, UPI link bhejo',
  'नकद नहीं है, ऑनलाइन पेमेंट करना है', 'cash illa, UPI link anuppunga'])('offer only: %s', text => {
  expect(interpretLocal({text,reason:'COD_NOT_READY'}).decision).toEqual({intent:'PREPAID'});
});

it('distinguishes permanent opt-out from local instructions and quoted commands', () => {
  for (const text of ['Yes please stop contacting me', 'unsubscribe me please', 'do not text me again',
    'stop sending me messages', 'अब फोन मत करो', 'mujhe call mat karo', 'இனி அழைக்க வேண்டாம்', 'msg panna venam']) {
    expect(isStopCommand(text),text).toBe(true);
  }
  for (const text of ['stop sending packages', 'stop delivery', 'stop at the gate', 'stop by tomorrow',
    'please don’t stop', 'how do I unsubscribe?', '“ok, stop!”', 'do not call me today', 'ஆர்டரை நிறுத்து']) {
    expect(isStopCommand(text),text).toBe(false);
  }
});

it('keeps ordinary complaints open without overriding policy exits', () => {
  for (const [text,category] of [ ['This tracking SMS looks like a scam','ok'], ['You are a scammer, where is the parcel?', 'abuse'],
    ['delivery delayed, tell me a joke','off_topic'], ['What is the match score?', 'off_topic'],
    ['Will I get compensation for suspected fraud?', 'benefit'] ]) {
    expect(classifySafetyInput(text).category,text).toBe(category);
  }
});

async function play(id, preferredLanguage, reasonCode, turns) {
  const row = {stateSeq:0, conversationId:id}, posts = [], events = [], replies = [];
  const repo = {
    findActive:()=>null, create:({state})=>Object.assign(row,{state}), load:()=>structuredClone(row),
    acquireTurn:()=>true, releaseTurn(){}, appendMessage:()=>true,
    markSuppressed(){ row.suppressed=true; },
    saveState(_,state){ row.state=structuredClone(state); return ++row.stateSeq; },
  };
  const engine = createOrchestrator({
    conversations:{scoped:()=>repo}, now:()=>now, nlu:{interpret:interpretLocal},
    contextLoader:{load:()=>({awb:id, preferredLanguage, reasonCode, paymentMode:'COD'})},
    observeTurn:event=>events.push(event),
    dispatch:async ({intent})=>{ posts.push(intent.operation); return {status:'verified'}; },
  });
  await engine.init({}, {awb:id});
  for (const text of turns) {
    const result = await engine.turn({}, {conversationId:id,text});
    replies.push(result.messages.length);
  }
  return {row, posts, events, replies};
}

it.each([
  'Do not contact me ever again', 'Please stop sending me any messages',
  'Please stop all messages', 'Never call or text me again', 'Please stop messaging me',
  'STOP and cancel my order', 'Never email or call me ever again',
])('withdrawal: %s', async text => {
  const {row, posts, replies} = await play('withdraw','en','COD_NOT_READY',[text,'yes','STOP']);
  expect.soft(isStopCommand(text)).toBe(true);
  expect(posts).toEqual(['opt-out']);
  expect(row.suppressed).toBe(true);
  expect(replies).toEqual([1,0,0]);
});

it.each([
  'Your SMS says: STOP', 'The last word in your message is: STOP', 'The notification reads — STOP',
  'Your SMS says "STOP"', 'Stop at the gate', 'Never call or text me this week',
])('not a withdrawal: %s', async text => {
  const {row, posts} = await play('report','en','COD_NOT_READY',[text]);
  expect.soft(isStopCommand(text)).toBe(false);
  expect(posts).toEqual([]);
  expect(row.suppressed).not.toBe(true);
});

it.each([
  ['I cannot receive the parcel this week', false], ['I was told to return it', false],
  ['I cannot accept this delivery for two days', false], ['The courier instructed me to return it', false],
  ['Do not return it', false], ['I want to return it only if delivery fails', false],
  ['Return it', true], ['I refuse this order', true], ['Please return the parcel this week', true],
])('return authority: %s', async (text, firm) => {
  const reason = 'CUSTOMER_REFUSED';
  const first = await play('first','en',reason,[text]);
  const confirmed = await play('confirmed','en',reason,[text,'yes']);
  expect.soft(interpretLocal({text,reason}).decision?.intent === 'CANCEL_ORDER').toBe(firm);
  expect(first.posts).toEqual([]);
  expect.soft(first.row.state.proposal?.payload.operation).toBe(firm ? 'rto' : undefined);
  expect(confirmed.posts).toEqual(firm ? ['rto'] : []);
  if (firm) expect(confirmed.events.at(-1)).toMatchObject({consent:true, verified:'rto'});
  else expect(confirmed.row.state.proposal?.payload.operation).toBeUndefined();
});

it.each(contexts)('context %s', async (id, preferredLanguage, reasonCode, turns, language, writes, pending) => {
  const {row, posts, events, replies} = await play(id,preferredLanguage,reasonCode,turns);
  expect(posts).toEqual(writes);
  expect(row.state.language).toBe(language);
  if (id==='stop') {
    expect(row.suppressed).toBe(true);
    expect(replies).toEqual([1,0,0]);
  } else if (writes.length) {
    expect(events.at(-1)).toMatchObject({consent:true, verified:writes[0],before:{payload:{operation:writes[0]}}});
  } else {
    expect(row.state.proposal?.payload.operation).toBe(pending);
    if (id==='replace') expect(row.state.pendingAction.slot).toBe('evening');
  }
});
