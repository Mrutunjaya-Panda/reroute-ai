import { describe, expect, it } from 'vitest';
import {
  STATES,
  StateTransitionError,
  applyCorrection,
  createInitialState,
  transitionState,
} from '../src/conversation/state.js';

describe('conversation/state', () => {
  it('executes valid transitions and persists/reloads intact', () => {
    let state = createInitialState({ reason: 'CUSTOMER_NOT_REACHABLE', language: 'en' });
    expect(state.step).toBe(STATES.GREETING);

    state = transitionState(state, STATES.CAPTURE, { trusted: true });
    state = transitionState(state, STATES.CONFIRMATION, {
      trusted: true,
      patch: { captured: { date: '2027-01-05', slot: 'morning' } },
    });
    state = applyCorrection(state, { slot: 'evening' });
    expect(state.step).toBe(STATES.CAPTURE);
    expect(state.confirmed).toBe(false);
    expect(state.captured.slot).toBe('evening');

    state = transitionState(state, STATES.OPT_OUT, { trusted: true });
    expect(state.suppressed).toBe(true);

    const reloaded = JSON.parse(JSON.stringify(state));
    expect(reloaded).toEqual(state);
    expect(() => transitionState(reloaded, STATES.CAPTURE, { trusted: true })).toThrow(StateTransitionError);
  });

  it('rejects untrusted/model-shaped decisions and invalid transitions', () => {
    const state = createInitialState({ reason: 'ADDRESS_ISSUE', language: 'hi' });
    expect(() => transitionState(state, STATES.CAPTURE, { trusted: false })).toThrow(StateTransitionError);
    expect(() => transitionState(state, STATES.VERIFIED, { trusted: true })).toThrow(StateTransitionError);
  });
});
