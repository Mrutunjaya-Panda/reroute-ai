import { describe, expect, it, vi } from 'vitest';
import { createNlu } from '../src/ai/nlu.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';

async function session(reasonCode, decision, turns) {
  const events = [], posts = [], row = { stateSeq: 0 };
  const repo = {
    findActive: () => null,
    create: ({ state }) => Object.assign(row, { state, conversationId: 'test' }),
    load: () => structuredClone(row),
    acquireTurn: () => true,
    releaseTurn() {},
    appendMessage() {},
    saveState(id, state, seq) {
      expect(seq).toBe(row.stateSeq);
      row.state = structuredClone(state);
      return ++row.stateSeq;
    },
  };
  const infer = vi.fn(async () => ({ ok: true, decision, latencyMs: 0, model: 'gemini-test' }));
  const engine = createOrchestrator({
    conversations: { scoped: () => repo },
    now: () => Date.parse('2027-01-04T04:30:00.000Z'),
    contextLoader: { load: () => ({ awb: 'test', reasonCode, paymentMode: 'COD', preferredLanguage: 'en' }) },
    nlu: createNlu({ adapter: { infer }, now: () => Date.parse('2027-01-04T04:30:00.000Z') }),
    observeTurn: event => events.push(event),
    dispatch: ({ intent }) => {
      posts.push(intent);
      return { status: 'verified' };
    },
  });
  await engine.init({}, { awb: 'test' });
  for (const text of turns) await engine.turn({}, { conversationId: 'test', text });
  return { row, events, posts, infer };
}

describe('hybrid policy handoff', () => {
  it('sends reference date and reason intents to Gemini, then requires explicit confirmation', async () => {
    const { row, posts, infer } = await session('CUSTOMER_REFUSED', { intent: 'CANCEL_ORDER' },
      ['I would rather send this parcel back']);
    expect(infer).toHaveBeenCalledTimes(1);
    expect(infer.mock.calls[0][0]).toMatchObject({
      currentDate: '2027-01-04',
      timezone: 'Asia/Kolkata',
      allowedIntents: ['CANCEL_ORDER', 'CLARIFY'],
    });
    expect(row.state.pendingAction).toEqual({ operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' });
    expect(posts).toEqual([]);

    const confirmed = await session('CUSTOMER_REFUSED', { intent: 'CANCEL_ORDER' },
      ['I would rather send this parcel back', 'YES']);
    expect(confirmed.posts).toEqual([{ operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' }]);
    expect(confirmed.infer).toHaveBeenCalledTimes(1);
  });

  it('lets a sanitized Gemini PREPAID decision create a confirmation proposal without dispatch', async () => {
    const { row, posts, infer } = await session('COD_NOT_READY', { intent: 'PREPAID' },
      ['I would like the online option instead']);
    expect(infer).toHaveBeenCalledTimes(1);
    expect(infer.mock.calls[0][0]).toMatchObject({currentDate:'2027-01-04',timezone:'Asia/Kolkata',allowedIntents:['PREPAID','CLARIFY']});
    expect(row.state.pendingAction).toEqual({ operation: 'payment-mode', mode: 'prepaid' });
    expect(row.state.step).toBe('CONFIRMATION');
    expect(posts).toEqual([]);
  });
});
