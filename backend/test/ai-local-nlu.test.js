import { describe, expect, it } from 'vitest';
import { interpretLocal } from '../src/ai/local.js';
import { parseModelOutput } from '../src/ai/schema.js';

describe('ai/local & ai/schema', () => {
  it('resolves deterministic Layer 1 intents without any provider', () => {
    expect(interpretLocal({ text: 'STOP' })).toEqual({
      handled: true,
      route: 'local',
      decision: { intent: 'OPT_OUT' },
    });
    expect(interpretLocal({ text: 'YES' }).decision.intent).toBe('CONFIRM');
    expect(interpretLocal({ text: 'kal morning' }).decision).toEqual({
      intent: 'RESCHEDULE',
      dateToken: 'tomorrow',
      slot: 'morning',
    });
    expect(interpretLocal({ text: 'தமிழ்' }).decision).toEqual({
      intent: 'SWITCH_LANGUAGE',
      language: 'ta',
    });
  });

  it('validates strict model JSON and rejects unknown/authority/sensitive fields', () => {
    expect(parseModelOutput('{"intent":"RESCHEDULE","date":"2027-01-05","slot":"morning"}')).toEqual({
      valid: true,
      decision: { intent: 'RESCHEDULE', date: '2027-01-05', slot: 'morning' },
    });
    expect(parseModelOutput('{bad json')).toEqual({ valid: false, errorCategory: 'invalid_output' });
    expect(parseModelOutput({ intent: 'RESCHEDULE', pincode: '560001' }).valid).toBe(false);
    expect(parseModelOutput({ intent: 'RESCHEDULE', action: 'UPDATE_ADDRESS' }).valid).toBe(false);
    expect(parseModelOutput({ intent: 'RESCHEDULE', slot: 'midnight' }).valid).toBe(false);
    expect(parseModelOutput({ intent: 'PREPAID' })).toEqual({ valid: true, decision: { intent: 'PREPAID' } });
  });
});
