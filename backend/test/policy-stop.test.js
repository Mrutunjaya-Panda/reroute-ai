import { describe, expect, it } from 'vitest';
import { buildStopDecision, isStopCommand } from '../src/policies/stop.js';

describe('policies/stop', () => {
  it('detects STOP deterministically across variants', () => {
    expect(isStopCommand('STOP')).toBe(true);
    expect(isStopCommand('  s-t-o-p! ')).toBe(true);
    expect(isStopCommand('band karo')).toBe(true);
    expect(isStopCommand('நிறுத்து')).toBe(true);
    expect(isStopCommand('deliver tomorrow')).toBe(false);
  });

  it('returns one-ack decision with cancellation targets and honest non-undo flag', () => {
    const first = buildStopDecision({ alreadySuppressed: false });
    expect(first.ack).toBe(true);
    expect(first.cancelTypes).toEqual(['reminder', 'handoff']);
    expect(first.intent).toEqual({ operation: 'opt-out', trigger: 'STOP' });
    expect(first.honestNonUndo).toBe(true);

    const repeat = buildStopDecision({ alreadySuppressed: true });
    expect(repeat.ack).toBe(false);
  });
});
