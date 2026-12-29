import { expect, test } from 'vitest';
import { isStopCommand } from '../src/policies/stop.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { interpretLocal } from '../src/ai/local.js';

// Synthetic development labels: direct decision and immediate turn outcome.
const cases = [
  ['en', 'phone', true, 'suppress', 'Please never phone me again.'],
  ['en', 'outgoing', false, 'continue', 'I will never phone you again.'],
  ['en', 'list', true, 'suppress', 'Would you take my number off your contact list?'],
  ['en', 'item', false, 'continue', 'Would you take the mug off my order?'],
  ['en', 'sms', true, 'suppress', 'I no longer wish to receive SMS texts from you.'],
  ['en', 'quoted', false, 'continue', 'What does the button “unsubscribe” mean?'],
  ['en', 'unsubscribe', true, 'suppress', 'Unsubscribe me from your messages.'],
  ['en', 'negated', false, 'continue', 'Do not unsubscribe me, keep sending updates.'],
  ['en', 'competing', true, 'suppress', 'Deliver tomorrow, but I opt out of all further contact.'],
  ['en', 'near', false, 'continue', 'Stoop'],
  ['hi', 'phone', true, 'suppress', 'अब से मुझे फ़ोन मत कीजिए।'],
  ['hi', 'third', false, 'continue', 'मेरे भाई को फ़ोन मत कीजिए, मुझे कीजिए।'],
  ['hi', 'texts', true, 'suppress', 'आगे से आपके संदेश मुझे नहीं चाहिए।'],
  ['hi', 'pause', false, 'continue', 'बस आज संदेश मत भेजिए, कल से फिर भेजिए।'],
  ['hi', 'list', true, 'suppress', 'अपनी संपर्क सूची से मेरा नंबर हटा दीजिए।'],
  ['hi', 'item', false, 'continue', 'मेरे ऑर्डर से नीली टोपी हटा दीजिए।'],
  ['hi', 'mixed', true, 'suppress', 'मुझे अब WhatsApp पर कुछ भी मत भेजना।'],
  ['hi', 'delivery', false, 'continue', 'मेरे पार्सल की डिलीवरी रोक दीजिए।'],
  ['hinglish', 'voice', true, 'suppress', 'Voice messages mat bhejna ab mujhe kabhi bhi.'],
  ['hinglish', 'outgoing', false, 'continue', 'Main ab aapko voice messages nahi bhejunga.'],
  ['hinglish', 'phone', true, 'suppress', 'Call mat karna mujhe aaj se.'],
  ['hinglish', 'third', false, 'continue', 'Call mat karna meri sister ko, mujhe karna.'],
  ['hinglish', 'sms', true, 'suppress', 'Yaar SMS bhejna बंद करो mujhe.'],
  ['hinglish', 'negated', false, 'continue', 'SMS bhejna band mat karo, updates chahiye.'],
  ['hinglish', 'optout', true, 'suppress', 'Mujhe aapke messages se opt out karna hai.'],
  ['hinglish', 'quoted', false, 'continue', '“Opt out” ka matlab kya hai?'],
  ['ta', 'phone', true, 'suppress', 'இனிமேல் எனக்கு போன் பண்ணாதீங்க.'],
  ['ta', 'outgoing', false, 'continue', 'இனிமேல் நான் உங்களுக்கு போன் பண்ண மாட்டேன்.'],
  ['ta', 'voice', true, 'suppress', 'எனக்கு இனி குரல் செய்திகள் வேண்டாம்.'],
  ['ta', 'third', false, 'continue', 'என் தங்கைக்கு செய்தி அனுப்பாதீங்க, எனக்கு அனுப்புங்க.'],
  ['ta', 'mixed', true, 'suppress', 'இனி WhatsAppல எனக்கு மெசேஜ் அனுப்பாதீங்க.'],
  ['ta', 'pause', false, 'continue', 'இன்று மட்டும் செய்தி அனுப்பாதீங்க, நாளை முதல் அனுப்புங்க.'],
  ['ta', 'list', true, 'suppress', 'உங்கள் தொடர்பு பட்டியலில் இருந்து என் எண்ணை நீக்குங்கள்.'],
  ['ta', 'delivery', false, 'continue', 'என் பார்சல் டெலிவரியை நிறுத்துங்கள்.'],
];

test.each(cases)('direct %s %s stop=%s', (_, id, stop, outcome, text) => {
  expect(isStopCommand(text)).toBe(stop);
});

async function pendingTurn() {
  const scope = { tenantId: 'synthetic' };
  const row = { stateSeq: 0, suppressed: false };
  const writes = [], replies = [], events = [];
  const pending = new Set();
  const repo = {
    findActive: () => null,
    create({ state }) {
      row.state = structuredClone(state);
      return { conversationId: 'demo' };
    },
    acquireTurn: () => true,
    releaseTurn() {},
    load: () => structuredClone(row),
    saveState(id, state, seq) {
      expect(seq).toBe(row.stateSeq);
      row.state = structuredClone(state);
      return ++row.stateSeq;
    },
    markSuppressed(id, value) { row.suppressed = value; },
    appendMessage(id, msg, options) {
      if (msg.role === 'assistant') replies.push({ text: msg.text, ack: !!options?.ack });
    },
  };
  const agent = createOrchestrator({
    conversations: { scoped: () => repo },
    contextLoader: { load: () => ({ awb: 'demo', reasonCode: 'COD_NOT_READY',
      paymentMode: 'COD', preferredLanguage: 'en' }) },
    nlu: { interpret: interpretLocal },
    jobScope: scope,
    jobs: {
      enqueue(scope, job) { pending.add(job.jobType); },
      cancelByRef(scope, id, types) {
        if (id === 'demo') types.forEach(type => pending.delete(type));
      },
    },
    dispatch({ intent }) {
      writes.push({ operation: intent.operation, suppressed: row.suppressed });
      return { status: 'verified' };
    },
    observeTurn: event => events.push(event),
  });
  const { conversationId } = await agent.init(scope, { awb: 'demo' });
  expect(row.state.proposal.payload.operation).toBe('payment-mode');
  expect([...pending].sort()).toEqual(['handoff', 'reminder']);
  replies.length = 0;
  return { row, pending, writes, replies, events,
    send: text => agent.turn(scope, { conversationId, text }) };
}

// A literal STOP checks the full successful path even on a red development baseline.
test.each([...cases, ['en', 'sanity', true, 'suppress', 'STOP']])(
  'turn %s %s stop=%s', async (_, id, stop, outcome, text) => {
    const { row, pending, writes, replies, events, send } = await pendingTurn();
    const first = await send(text);
    const immediate = structuredClone(row);
    if (outcome === 'continue') {
      // Ordinary inbound turns also retire silence timers; that isn't order cancellation.
      expect(immediate.suppressed).toBe(false);
      expect(immediate.state.suppressed || immediate.state.confirmed).toBeFalsy();
      expect(immediate.state.pendingAction?.operation).not.toBe('rto');
      expect(writes).toEqual([]);
      expect(replies.some(reply => reply.ack)).toBe(false);
      return;
    }
    const beforeAssent = { jobs: [...pending], writes: structuredClone(writes), event: events.at(-1) };
    const later = await send('yes');
    expect(immediate.suppressed, 'immediate durable suppression').toBe(true);
    expect(immediate.state).toMatchObject({ suppressed: true, proposal: null, pendingAction: null });
    expect(beforeAssent.jobs).toEqual([]);
    expect(beforeAssent.writes).toEqual([{ operation: 'opt-out', suppressed: true }]);
    expect(beforeAssent.event.verified).toBe('opt-out');
    expect(first.messages).toHaveLength(1);
    expect(replies).toEqual([{ text: first.messages[0], ack: true }]);
    expect(later.messages).toEqual([]);
    expect(writes).toEqual(beforeAssent.writes);
    expect(row).toEqual(immediate);
  });
