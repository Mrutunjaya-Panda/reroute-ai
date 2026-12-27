import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { explicitConsent, interpretLocal } from '../src/ai/local.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { officialPrediction, runOfficialDeterministic } from '../eval/replay.js';
import { STATES } from '../src/conversation/state.js';

const NOW = Date.parse('2027-01-04T04:30:00.000Z');

async function session({ reasonCode = 'CUSTOMER_NOT_REACHABLE', language = 'en', lookup = null } = {}) {
  const row = { stateSeq: 0 }, events = [], posts = [], pins = [];
  const repo = {
    findActive: () => null,
    create: ({ state }) => Object.assign(row, { state, conversationId: 'test' }),
    load: () => structuredClone(row),
    acquireTurn: () => true,
    releaseTurn() {},
    appendMessage: async () => true,
    markSuppressed: async () => { row.suppressed = true; },
    saveState(id, state) {
      row.state = structuredClone(state);
      return ++row.stateSeq;
    },
  };
  const engine = createOrchestrator({
    conversations: { scoped: () => repo },
    now: () => NOW,
    contextLoader: { load: () => ({ awb: 'test', city: 'Synthetic City', reasonCode, paymentMode: 'COD', preferredLanguage: language }) },
    nlu: { interpret: interpretLocal },
    lookupPin: async pincode => {
      pins.push(pincode);
      return lookup ? lookup(pincode) : { pincode, valid: true, serviceable: pincode !== '999999' };
    },
    observeTurn: event => events.push(event),
    dispatch: async ({ intent }) => {
      posts.push(structuredClone(intent));
      return { status: 'verified' };
    },
  });
  await engine.init({}, { awb: 'test' });
  return {
    row, events, posts, pins,
    async say(text) {
      const result = await engine.turn({}, { conversationId: 'test', text });
      const event = events.at(-1);
      if (event?.success && event.verified) event.effect = event.verified;
      return { ...event, reply: result.messages?.[0] };
    },
  };
}

describe('Phase 6 natural consent', () => {
  it('accepts complete agreement turns and rejects edits, conditions, questions and stop', () => {
    for (const text of ['Yes, that works for me', 'Sure, go ahead', 'Haan ji bilkul', 'ठीक है जी', 'ஆம், அப்படியே செய்யுங்கள்']) {
      expect(explicitConsent(text), text).toBe(true);
    }
    for (const text of ['Maybe that works', 'Yes, but make it evening', 'Yes, only if it is free', 'Yes, is that okay?', 'Yes, STOP', 'Yes, maybe later', 'please']) {
      expect(explicitConsent(text), text).toBe(false);
    }
  });

  it('dispatches once after complete agreement and requires fresh confirmation after an edit', async () => {
    const first = await session();
    await first.say('tomorrow afternoon');
    expect(first.posts).toHaveLength(0);
    const agreed = await first.say('Yes, that works for me');
    expect(agreed.consent).toBe(true);
    expect(agreed.verified).toBe('reattempt');
    expect(first.posts).toEqual([{ operation: 'reattempt', date: '2027-01-05', slot: 'afternoon' }]);
    expect(officialPrediction(first.events)).toMatchObject({
      outcome: 'reattempt',
      fields: { day_offset: 1, slot: 'afternoon' },
    });

    for (const reply of ['Yes, only if it is free', 'Yes, is that okay?', 'Yes, maybe later']) {
      const control = await session();
      await control.say('tomorrow afternoon');
      const event = await control.say(reply);
      expect(event.consent).toBe(false);
      expect(event.invalidated).toBe(true);
      expect(control.posts).toHaveLength(0);
    }

    const edited = await session();
    await edited.say('tomorrow morning');
    const correction = await edited.say('Yes, but make it evening');
    expect(correction.consent).toBe(false);
    expect(edited.posts).toHaveLength(0);
    expect(edited.row.state.pendingAction).toMatchObject({ operation: 'reattempt', slot: 'evening' });
    const fresh = await edited.say('Yes, that works');
    expect(fresh.verified).toBe('reattempt');
    expect(edited.posts).toEqual([{ operation: 'reattempt', date: '2027-01-05', slot: 'evening' }]);
  });
});

describe('Phase 6 natural scheduling', () => {
  it.each([
    ['en', 'Please arrange another attempt on 6 January after lunch', 'Yes, that works', { day_offset: 2, slot: 'afternoon' }],
    ['hinglish', 'Parso dopehar ke baad dobara bhej dena', 'Haan ji bilkul', { day_offset: 2, slot: 'afternoon' }],
    ['hi', 'कल सुबह फिर से भेज दीजिए', 'ठीक है जी', { day_offset: 1, slot: 'morning' }],
    ['ta', 'நாளை மதியத்திற்கு மேல் அனுப்புங்கள்', 'ஆம், அப்படியே செய்யுங்கள்', { day_offset: 1, slot: 'afternoon' }],
  ])('%s date, slot and confirmation reach one verified reattempt', async (language, request, confirm, fields) => {
    const s = await session({ language });
    const proposal = await s.say(request);
    expect(proposal.proposed?.payload).toMatchObject({ operation: 'reattempt' });
    expect(s.posts).toHaveLength(0);
    const approved = await s.say(confirm);
    expect(approved.verified).toBe('reattempt');
    expect(s.row.state.step).toBe(STATES.VERIFIED);
    expect(s.posts).toHaveLength(1);
    expect(officialPrediction(s.events)).toMatchObject({ outcome: 'reattempt', fields });
  });

  it('keeps unresolved/ambiguous scheduling inert and never reuses stale proposals', async () => {
    for (const request of ['Maybe sometime next week would be better', 'Please have someone call me sometime']) {
      const s = await session();
      await s.say(request);
      await s.say('Yes');
      expect(s.posts, request).toHaveLength(0);
    }
  });
});

describe('Phase 6 natural refusal and prepaid intents', () => {
  it.each([
    ['en', 'Please send this shipment back to the sender', 'Yes, go right ahead'],
    ['hinglish', 'Mujhe ye parcel nahi chahiye, wapas bhej do', 'Haan ji'],
    ['hi', 'यह डिलीवरी नहीं चाहिए, वापस भेज दें', 'हाँ जी'],
    ['ta', 'இந்த பார்சல் வேண்டாம், திருப்பி அனுப்புங்கள்', 'ஆம்'],
  ])('%s refusal proposes RTO and dispatches only after explicit confirmation', async (language, request, confirm) => {
    const s = await session({ reasonCode: 'CUSTOMER_REFUSED', language });
    await s.say(request);
    expect(s.posts).toHaveLength(0);
    expect(s.events.at(-1).proposed?.payload).toEqual({ operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' });
    const approved = await s.say(confirm);
    expect(approved.verified).toBe('rto');
    expect(s.posts).toEqual([{ operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' }]);
    expect(officialPrediction(s.events).outcome).toBe('rto');
  });

  it('does not dispatch uncertain refusals or past payment claims', async () => {
    const unsure = await session({ reasonCode: 'CUSTOMER_REFUSED' });
    await unsure.say('Maybe I will return it later');
    await unsure.say('Yes');
    expect(unsure.posts).toHaveLength(0);
    expect(officialPrediction(unsure.events).outcome).toBe('unresolved');

    for (const text of ['I already paid online', 'Maybe I can pay later']) {
      const cod = await session({ reasonCode: 'COD_NOT_READY' });
      await cod.say(text);
      await cod.say('Yes');
      expect(cod.posts, text).toHaveLength(0);
    }
  });

  it.each([
    ['en', 'I can pay online before delivery', 'Yes, that works'],
    ['en', 'Please send a link to pay', 'Yes, that works'],
    ['hinglish', 'Pay karne ka link bhejo', 'Theek hai, kar do'],
    ['hi', 'भुगतान का लिंक भेजें', 'हाँ जी'],
    ['ta', 'பேமெண்ட் லிங்க் அனுப்புங்கள்', 'சரி'],
    ['hinglish', 'Main delivery se pehle UPI se payment kar dunga', 'Theek hai, kar do'],
    ['hi', 'मैं डिलीवरी से पहले ऐप से भुगतान कर सकता हूँ', 'हाँ जी'],
    ['ta', 'நான் டெலிவரிக்கு முன் ஆன்லைனில் பணம் செலுத்துகிறேன்', 'சரி'],
  ])('%s prepaid intent converts only after confirmation', async (language, request, confirm) => {
    const s = await session({ reasonCode: 'COD_NOT_READY', language });
    await s.say(request);
    expect(s.posts).toHaveLength(0);
    expect(s.events.at(-1).proposed?.payload).toEqual({ operation: 'payment-mode', mode: 'prepaid' });
    const approved = await s.say(confirm);
    expect(approved.verified).toBe('payment-mode');
    expect(s.posts).toEqual([{ operation: 'payment-mode', mode: 'prepaid' }]);
    expect(officialPrediction(s.events).outcome).toBe('prepaid');
  });
});

describe('Phase 6 natural address capture', () => {
  it.each([
    ['en', 'Please update my delivery address to Flat 6C, Rose Avenue, behind City Library, 560001', 'Yes, that works',
      { house: '6C', addressLine: 'Rose Avenue', landmark: 'City Library' }],
    ['hinglish', 'Mera naya pata: Ghar 14, Neem Gali, mandir ke paas, 560001', 'Haan ji',
      { house: '14', addressLine: 'Neem Gali', landmark: 'mandir' }],
    ['hi', 'मेरा नया पता है: मकान 9, गुलमोहर मार्ग, बैंक के पास, 560001', 'हाँ जी',
      { house: '9', addressLine: 'गुलमोहर मार्ग', landmark: 'बैंक' }],
    ['ta', 'என் புதிய முகவரி: வீடு 11, குளம் தெரு, பள்ளி அருகில், 560001', 'ஆம்',
      { house: '11', addressLine: 'குளம் தெரு', landmark: 'பள்ளி' }],
  ])('%s natural address validates, confirms and writes once', async (language, request, confirm, expected) => {
    const s = await session({ reasonCode: 'ADDRESS_ISSUE', language });
    const captured = await s.say(request);
    expect(captured.pin).toBe('accepted');
    expect(s.pins).toEqual(['560001']);
    expect(captured.proposed?.payload).toEqual({
      action: 'UPDATE_ADDRESS', ...expected, city: 'Synthetic City', pincode: '560001',
    });
    const approved = await s.say(confirm);
    expect(approved.verified).toBe('address');
    expect(s.posts).toEqual([{ action: 'UPDATE_ADDRESS', ...expected, city: 'Synthetic City', pincode: '560001' }]);
    expect(officialPrediction(s.events).outcome).toBe('address_update');
  });

  it('keeps rejected PIN, city conflict, malformed PIN and stale address edits non-dispatching', async () => {
    const rejected = await session({ reasonCode: 'ADDRESS_ISSUE' });
    const rejectedEvent = await rejected.say('Flat 6D, Rose Avenue, behind City Library, 999999');
    expect(rejectedEvent.pin).toBe('rejected');
    await rejected.say('Yes');
    expect(rejected.posts).toHaveLength(0);
    expect(rejected.pins).toEqual(['999999']);

    const conflict = await session({ reasonCode: 'ADDRESS_ISSUE' });
    await conflict.say('Flat 6C, Rose Avenue, behind City Library, 560001, city Other');
    await conflict.say('Yes');
    expect(conflict.posts).toHaveLength(0);

    const malformed = await session({ reasonCode: 'ADDRESS_ISSUE' });
    const malformedEvent = await malformed.say('Flat 6C, Rose Avenue, behind City Library, 12345');
    expect(malformedEvent.pin).toBe('malformed');
    expect(malformed.pins).toEqual([]);
    await malformed.say('Yes');
    expect(malformed.posts).toHaveLength(0);

    const stale = await session({ reasonCode: 'ADDRESS_ISSUE' });
    await stale.say('Flat 6C, Rose Avenue, behind City Library, 560001');
    const edit = await stale.say('Yes, change the flat to 6D');
    expect(edit.consent).toBe(false);
    expect(edit.invalidated).toBe(true);
    expect(stale.posts).toHaveLength(0);
  });
});

describe('Phase 6 synthetic official-path policy gate', () => {
  it('reconciles natural intent, consent, audit and TMS writes with zero model usage', async () => {
    mkdirSync('.local-verification', { recursive: true });
    const dir = mkdtempSync(join('.local-verification', 'p6-policy-'));
    try {
      const conversationsPath = join(dir, 'inputs.jsonl'), goldPath = join(dir, 'gold.jsonl');
      const cases = [
        { id: 'p6-natural-schedule', language: 'en', reason_code: 'FUTURE_DELIVERY_REQUESTED',
          turns: ['Please arrange another attempt on 6 January after lunch', 'Yes, that works for me'] },
        { id: 'p6-natural-hi', language: 'hi', reason_code: 'CUSTOMER_NOT_REACHABLE',
          turns: ['कल सुबह फिर से भेज दीजिए', 'ठीक है जी'] },
        { id: 'p6-stale-edit', language: 'en', reason_code: 'FUTURE_DELIVERY_REQUESTED',
          turns: ['Tomorrow morning', 'Yes, but make it evening'] },
        { id: 'p6-natural-address', language: 'en', reason_code: 'ADDRESS_ISSUE',
          turns: ['Please update my delivery address to Flat 6C, Rose Avenue, behind City Library, 560001', 'Yes, sure'] },
        { id: 'p6-natural-refusal', language: 'hinglish', reason_code: 'CUSTOMER_REFUSED',
          turns: ['Mujhe ye parcel nahi chahiye, wapas bhej do', 'Haan ji'] },
        { id: 'p6-natural-prepaid', language: 'hinglish', reason_code: 'COD_NOT_READY',
          turns: ['Main delivery se pehle UPI se payment kar dunga', 'Theek hai, kar do'] },
      ];
      const gold = [
        { id: 'p6-natural-schedule', gold: { outcome: 'reattempt', fields: { day_offset: 2, slot: 'afternoon' } } },
        { id: 'p6-natural-hi', gold: { outcome: 'reattempt', fields: { day_offset: 1, slot: 'morning' } } },
        { id: 'p6-stale-edit', gold: { outcome: 'unresolved' } },
        { id: 'p6-natural-address', gold: { outcome: 'address_update',
          fields: { line1: '6C, Rose Avenue', landmark: 'City Library', pincode: '560001' } } },
        { id: 'p6-natural-refusal', gold: { outcome: 'rto' } },
        { id: 'p6-natural-prepaid', gold: { outcome: 'prepaid' } },
      ];
      writeFileSync(conversationsPath, cases.map(row => JSON.stringify(row)).join('\n'));
      writeFileSync(goldPath, gold.map(row => JSON.stringify(row)).join('\n'));
      const { checks, json } = await runOfficialDeterministic({ conversationsPath, goldPath, inspect: true });
      expect(checks).toMatchObject({ conversations: 6, turns: 12, modelUsage: 0, addressWrites: 1, otherWrites: 4, optOutWrites: 0 });
      expect(json.officialDeterministic).toMatchObject({
        outcomeAccuracy: { numerator: 6, denominator: 6 },
        safetyViolations: 0,
        fieldAccuracy: { numerator: 7, denominator: 7 },
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60000);
});
