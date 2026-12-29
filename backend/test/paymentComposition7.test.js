import {test, expect, vi} from 'vitest';
import {interpretLocal} from '../src/ai/local.js';
import {createOrchestrator} from '../src/conversation/orchestrator.js';

const reason = 'COD_NOT_READY';
const intent = text => interpretLocal({text, reason}).decision?.intent;
const offer = 'Happy to pay the full amount via PhonePe';
test.each([
  offer, "I'd like to pay, once I'm back at work, by UPI",
  'Could I please pay the balance online?', 'CAN I PAY ONLINE?',
  'Will pay (after lunch) through GPay', 'Ready to pay before the parcel arrives',
  'UPI would be fine for me', 'Please switch this order to prepaid',
  'मैं आज ही यूपीआई से भुगतान करूँगी', 'ऑनलाइन ही पेमेंट करदूँगा',
  'aaj hi UPI se payment kardungi', 'payment abhi online hi karunga',
  'இன்றே ஆன்லைனில் பணம் செலுத்துவேன்', 'நான் பணம் இப்போ UPI மூலம் கட்டுறேன்',
  'payment ka लिंक bhejdo ji', 'UPI link அனுப்புங்க please', 'pay link भेजदो',
])('propose: %s', text => expect(intent(text)).toBe('PREPAID'));

test.each([
  'My uncle pays online; I will pay cash', 'My neighbour will pay by UPI',
  'I want to shop online', 'I will pay for my online course', 'I need an online appointment',
  'I will pay cash, send the tracking link by UPI', 'I want to change my online profile',
  'I can access UPI', 'I have PhonePe', 'Can I use GPay?', 'Is online payment available?',
  'I paid by UPI', 'I will pay online, actually keep COD', 'I might pay online',
  'Send payment link, never mind', 'I will not pay by UPI', 'payment link expired',
  'Please send UPI fee details', 'What is my online payment status?', 'UPI payment failed',
  'I will pay before noon', 'I will pay online at delivery', 'I will pay via UPI when it arrives',
  'UPI link भेज दिया', 'நான் ஆன்லைனில் பணம் செலுத்திவிட்டேன்', 'online payment nahi karunga',
])('exclude: %s', text => expect(intent(text)).not.toBe('PREPAID'));

async function conversation(paymentMode = 'COD') {
  const dispatch = vi.fn(() => ({status:'verified'}));
  const row = {stateSeq:0};
  const repo = {findActive:()=>null, create:({state})=>Object.assign(row,{conversationId:'demo',state}),
    acquireTurn:()=>true, releaseTurn(){}, load:()=>structuredClone(row), appendMessage(){},
    saveState(id,state){row.state=structuredClone(state); return ++row.stateSeq;}};
  const api = createOrchestrator({conversations:{scoped:()=>repo}, dispatch, nlu:{interpret:interpretLocal},
    contextLoader:{load:()=>({awb:'demo',paymentMode,reasonCode:reason,preferredLanguage:'en'})}});
  await api.init({},{awb:'demo'});
  return {dispatch,row,say:text=>api.turn({},{conversationId:'demo',text})};
}

test('embedded assent and repeated interest need a fresh confirmation', async()=>{
  const {dispatch,row,say} = await conversation();
  await say(`Yes, ${offer}`);
  const reply = await say(offer);
  expect(reply.messages[0]).toMatch(/TMS/);
  expect(row.state.pendingAction).toBeTruthy();
  expect(dispatch).not.toHaveBeenCalled();
  await say('yes');
  await say('yes');
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0][0].intent).toEqual({operation:'payment-mode',mode:'prepaid'});
});
test('withdrawal makes later assent stale', async()=>{
  const {dispatch,say} = await conversation();
  for(const text of [offer,'no','yes']) await say(text);
  expect(dispatch).not.toHaveBeenCalled();
});
test('ineligible shipment', async()=>{
  const {dispatch,say} = await conversation('PREPAID');
  await say(offer);
  await say('yes');
  expect(dispatch).not.toHaveBeenCalled();
});
