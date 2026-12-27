import { describe, expect, it } from 'vitest';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { STATES, applyCorrection, createInitialState, transitionState } from '../src/conversation/state.js';
import { officialPrediction } from '../eval/replay.js';
import { createNlu } from '../src/ai/nlu.js';

describe('Phase 6 invalidation trace', () => {
  it('state correction retains captured fields while prediction clears them without a replacement draft', () => {
    const initial = createInitialState({ reason: 'CUSTOMER_NOT_REACHABLE' });
    const confirmed = transitionState(initial, STATES.CONFIRMATION, {
      trusted: true,
      patch: {
        captured: { date: '2027-01-05', slot: 'morning' },
        pendingAction: { operation: 'reattempt', date: '2027-01-05', slot: 'morning' },
      },
    });
    const corrected = applyCorrection(confirmed, {});

    expect(corrected.step).toBe(STATES.CAPTURE);
    expect(corrected.pendingAction).toBeNull();
    expect(corrected.proposal).toBeNull();
    expect(corrected.captured).toEqual({ date: '2027-01-05', slot: 'morning' });

    expect(officialPrediction([{ invalidated: true }]).fields).toEqual({});
    expect(officialPrediction([{ invalidated: true, draft: corrected.captured }]).fields).toEqual({
      day_offset: 1,
      slot: 'morning',
    });
  });

  it('orchestrator invalidation clears the pending proposal without dispatching or losing captured state', async () => {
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
    const engine = createOrchestrator({
      conversations: { scoped: () => repo },
      now: () => Date.parse('2027-01-04T04:30:00.000Z'),
      contextLoader: { load: () => ({ awb: 'test', reasonCode: 'CUSTOMER_NOT_REACHABLE', paymentMode: 'COD' }) },
      nlu: createNlu(),
      observeTurn: event => events.push(event),
      dispatch: ({ intent }) => { posts.push(intent); return { status: 'verified' }; },
    });
    await engine.init({}, { awb: 'test' });
    await engine.turn({}, { conversationId: 'test', text: 'tomorrow morning' });
    const proposed = events.at(-1);
    expect(proposed.proposed.payload).toMatchObject({ operation: 'reattempt', date: '2027-01-05', slot: 'morning' });

    await engine.turn({}, { conversationId: 'test', text: 'let me think about it' });
    const invalidated = events.at(-1);
    expect(invalidated.invalidated).toBe(true);
    expect(invalidated.draft).toBeUndefined();
    expect(invalidated.effect).toBeUndefined();
    expect(posts).toHaveLength(0);
    expect(row.state.captured).toEqual({ date: '2027-01-05', slot: 'morning' });
    expect(row.state.pendingAction).toBeNull();
    expect(row.state.proposal).toBeNull();
    expect(officialPrediction(events.slice(1)).fields).toEqual({});
  });
});
