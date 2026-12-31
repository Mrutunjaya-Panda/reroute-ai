import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretLocal } from '../src/ai/local.js';

const reason = 'CUSTOMER_REFUSED';
const intent = text => interpretLocal({text, reason}).decision?.intent;
for (const [firm, contrasts] of [
  ["I won't accept this parcel", ["I can't accept this parcel during exams", 'I reject the evening slot for this parcel', 'I never ordered this parcel, send it back']],
  ['I no longer want the package', ['I do not want to cancel the package', 'The seller said cancel my order', 'Cancel my order or deliver it again']],
  ['Mujhe ye parcel nahi chahiye, cancel kar do', ['Parcel cancel nahi karna', 'Kal nahi chahiye', 'Agar late hua cancel kar do']],
  ['मेरा ऑर्डर रद्द कर दें', ['ऑर्डर रद्द मत कर दें', 'क्या ऑर्डर रद्द कर दें?', 'उसने कहा रद्द कर दें']],
  ['எனக்கு இந்த பார்சல் வேண்டவே வேண்டாம்', ['இன்று பார்சல் வேண்டாம்', 'பார்சல் ரத்து செய்ய வேண்டாம்']],
]) test(`firm decision: ${firm}`, () => {
  assert.equal(intent(firm), 'CANCEL_ORDER');
  for (const text of contrasts) assert.notEqual(intent(text), 'CANCEL_ORDER', text);
});
