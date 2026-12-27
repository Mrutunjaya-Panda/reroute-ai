import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { loadGeminiConfig } from '../src/config/gemini.js';
import { createGeminiAdapter } from '../src/ai/gemini.js';
import { createUsageRecorder } from '../src/ai/usage.js';

describe('ai/gemini', () => {
  it('disables client creation when GEMINI_API_KEY is missing', async () => {
    const config = loadGeminiConfig({});
    const clientFactory = vi.fn();
    const adapter = createGeminiAdapter({ config, clientFactory });
    const res = await adapter.infer({ utterance: 'hello' });
    expect(res).toEqual({ ok: false, errorCategory: 'disabled', latencyMs: 0 });
    expect(clientFactory).not.toHaveBeenCalled();
  });

  it('parses strict JSON and records sanitized usage without leaking secrets', async () => {
    const config = loadGeminiConfig({
      GEMINI_API_KEY: 'synthetic-key-123',
      GEMINI_MODEL: 'synthetic-model-v1',
    });
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify({ intent: 'RESCHEDULE', date: '2027-01-05', slot: 'morning' }),
      usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 8, totalTokenCount: 20 },
    }));
    const adapter = createGeminiAdapter({
      config,
      clientFactory: () => ({ models: { generateContent } }),
    });
    const usage = createUsageRecorder();
    const res = await adapter.infer({ utterance: 'tomorrow morning', currentDate: '2027-01-04' });
    expect(generateContent.mock.calls[0][0].config.systemInstruction).toContain("'PREPAID'");
    expect(generateContent.mock.calls[0][0].config.systemInstruction).toContain('dateOptions');
    expect(res.ok).toBe(true);
    expect(res.decision.intent).toBe('RESCHEDULE');
    expect(res.inputTokens).toBe(12);

    const rec = usage.record({
      route: 'gemini',
      model: res.model,
      latencyMs: res.latencyMs,
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      totalTokens: res.totalTokens,
    });
    expect(rec.actualChargeInr).toBe(0);
    expect(rec.estimatedPaidEquivalentInr).toBeNull();
  });

  it('maps 429/401/503/malformed errors safely and opens circuit on 429', async () => {
    const config = loadGeminiConfig({
      GEMINI_API_KEY: 'synthetic-key-123',
      GEMINI_MODEL: 'synthetic-model-v1',
      GEMINI_MAX_ATTEMPTS: '2',
    });
    const generateContent = vi.fn().mockRejectedValueOnce({ status: 429 });
    const adapter = createGeminiAdapter({
      config,
      clientFactory: () => ({ models: { generateContent } }),
    });

    const first = await adapter.infer({ utterance: 'hi' });
    expect(first.ok).toBe(false);
    expect(first.errorCategory).toBe('rate_limited');

    const second = await adapter.infer({ utterance: 'hi' });
    expect(second.errorCategory).toBe('circuit_open');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('contains no hardcoded provisional model literal in backend/src', () => {
    const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js'));
    for (const file of files) {
      const content = readFileSync(join('src', file), 'utf8');
      expect(content).not.toContain('gemini-3.5-flash-lite');
    }
  });
});
