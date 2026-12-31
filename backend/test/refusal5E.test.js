import test from 'node:test';
import assert from 'node:assert/strict';
import { interpretLocal } from '../src/ai/local.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';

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

async function chat(reasonCode = reason) {
  const row = {stateSeq:0}, effects = [], events = [];
  const repo = {
    findActive: async () => null,
    create: async ({state}) => { row.state = structuredClone(state); return {conversationId:'test'}; },
    load: async () => structuredClone(row),
    acquireTurn: async () => true, releaseTurn: async () => {}, appendMessage: async () => true,
    markSuppressed: async () => { row.suppressed = true; },
    saveState: async (_, state, seq) => {
      assert.equal(seq, row.stateSeq);
      row.state = structuredClone(state);
      return ++row.stateSeq;
    },
  };
  const app = createOrchestrator({
    conversations:{scoped:() => repo}, now:() => Date.UTC(2026, 5, 10, 4),
    contextLoader:{load:async () => ({awb:'TEST', reasonCode, preferredLanguage:'en'})},
    observeTurn:event => events.push(event),
    dispatch:async ({intent}) => { effects.push(intent); return {status:'verified'}; },
  });
  const {conversationId} = await app.init({}, {awb:'TEST'});
  return {row, effects, events, say:text => app.turn({}, {conversationId,text})};
}

const approve = 'Yes, please return it';
for (const assent of [approve, 'Haan, wapas bhej do', 'हाँ, वापस भेज दें', 'ஆம், திருப்பி அனுப்புங்கள்']) {
  test(`separate approval only: ${assent}`, async () => {
    const {say,row,effects} = await chat();
    assert.notEqual(intent(assent), 'CONFIRM');
    await say('Cancel my order');
    assert.equal(row.state.proposal.payload.operation, 'rto');
    assert.deepEqual(effects, []);
    await say(assent);
    assert.deepEqual(effects, [{operation:'rto', reasonCode:reason}]);
    await say(assent);
    assert.equal(effects.length, 1);
  });
}

test('corrections and qualified replies invalidate approval', async () => {
  for (const reply of ['Wait, keep it', 'Yes, return it if delayed', 'Yes, do not return it', 'Yes, return it?']) {
    const {say,row,effects} = await chat();
    await say('Return this parcel');
    await say(reply);
    assert.ok(!row.state.proposal, reply);
    await say('yes');
    assert.deepEqual(effects, []);
  }
});

test('stale revision and different shipment cannot authorize return', async () => {
  for (const change of [{revision:0},{awb:'OTHER'}]) {
    const {say,row,effects,events} = await chat();
    await say('Cancel my order');
    Object.assign(row.state.proposal,change);
    await say(approve);
    assert.equal(events.at(-1).consent,false);
    assert.deepEqual(effects, []);
  }
});

test('STOP suppresses subsequent approval', async () => {
  const {say,row,effects} = await chat();
  await say('Cancel my order');
  await say('STOP');
  assert.ok(row.suppressed);
  assert.deepEqual((await say(approve)).messages, []);
  assert.equal(effects.length,1);
  assert.notEqual(effects[0].operation,'rto');
});

test('unresolved denial clarifies once; abuse exits immediately', async () => {
  for (const abuse of [false,true]) {
    const {say,row,effects} = await chat();
    await say(abuse ? 'Cancel my order' : 'No');
    if (!abuse) assert.equal(row.state.captured.clarificationCount,1);
    await say(abuse ? 'You fucking idiot' : 'No');
    assert.ok(row.state.handoffTriggered);
    assert.deepEqual((await say(approve)).messages, []);
    assert.deepEqual(effects, []);
  }
});

test('reattempt remains available but return assent cannot approve it', async () => {
  for (const reply of ['yes',approve]) {
    const {say,row,effects} = await chat('FUTURE_DELIVERY_REQUESTED');
    await say('Deliver tomorrow morning');
    assert.equal(row.state.proposal.payload.operation,'reattempt');
    await say(reply);
    assert.deepEqual(effects.map(a => a.operation), reply === 'yes' ? ['reattempt'] : []);
  }
});
