import { describe, expect, it, vi } from 'vitest';
import { createNlu } from '../src/ai/nlu.js';
import { createUsageRecorder } from '../src/ai/usage.js';

describe('ai/nlu', () => {
  it('makes zero provider calls for deterministic local and privacy-blocked turns', async () => {
    const adapter = { infer: vi.fn() };
    const usage = createUsageRecorder();
    const nlu = createNlu({ adapter, usage });

    const localRes = await nlu.interpret({ text: 'STOP' });
    expect(localRes.route).toBe('local');
    expect(localRes.decision.intent).toBe('OPT_OUT');

    const addrRes = await nlu.interpret({ text: 'deliver to 560001', reason: 'ADDRESS_ISSUE' });
    expect(addrRes.route).toBe('fallback');
    expect(addrRes.fallbackReason).toBe('address_intent');

    const officialRes = await nlu.interpret({ text: 'can you come later', mode: 'official' });
    expect(officialRes.route).toBe('fallback');
    expect(officialRes.fallbackReason).toBe('official_mode');

    expect(adapter.infer).not.toHaveBeenCalled();
  });

  it('calls adapter for safe unhandled sandbox turns and falls back on failure', async () => {
    const adapter = {
      infer: vi.fn().mockResolvedValueOnce({ ok: false, errorCategory: 'timeout', latencyMs: 4000, model: 'm1' }),
    };
    const usage = createUsageRecorder();
    const nlu = createNlu({ adapter, usage });

    const invalid = await nlu.interpret({ text: 'can you please come next week maybe?', mode: 'sandbox' });
    expect(invalid.route).toBe('local');
    expect(invalid.decision.dateToken).toBeNull();
    expect(adapter.infer).not.toHaveBeenCalled();
    const res = await nlu.interpret({ text: 'can you please come later maybe?', mode: 'sandbox' });
    expect(adapter.infer).toHaveBeenCalledTimes(1);
    expect(res.route).toBe('fallback');
    expect(res.decision.intent).toBe('CLARIFY');
    expect(res.fallbackReason).toBe('timeout');
  });
});
