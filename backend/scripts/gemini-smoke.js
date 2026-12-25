import { loadGeminiConfig } from '../src/config/gemini.js';
import { createGeminiAdapter } from '../src/ai/gemini.js';

const config = loadGeminiConfig(process.env);
if (!config.enabled) {
  console.error(JSON.stringify({ ok: false, errorCategory: 'disabled', message: 'GEMINI_API_KEY is required' }));
  process.exit(1);
}

const adapter = createGeminiAdapter({ config });
const syntheticEnvelope = {
  reason: 'CUSTOMER_NOT_REACHABLE',
  language: 'en',
  utterance: 'Please deliver tomorrow morning',
  allowedIntents: ['RESCHEDULE', 'CLARIFY'],
  options: [],
};

const result = await adapter.infer(syntheticEnvelope);
const summary = {
  date: new Date().toISOString(),
  ok: result.ok,
  model: config.model,
  latencyMs: result.latencyMs,
  inputTokens: result.inputTokens ?? null,
  outputTokens: result.outputTokens ?? null,
  totalTokens: result.totalTokens ?? null,
  errorCategory: result.errorCategory ?? null,
};

console.log(JSON.stringify(summary));
if (!result.ok) process.exit(1);
