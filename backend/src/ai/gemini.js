import { GoogleGenAI } from '@google/genai';
import { parseModelOutput } from './schema.js';

function classifyError(err) {
  const status = err?.status ?? err?.statusCode ?? err?.code;
  if (err?.name === 'AbortError' || /timeout|aborted/i.test(String(err?.message))) return 'timeout';
  if (status === 401 || status === 403) return 'auth_error';
  if (status === 429) return 'rate_limited';
  if (status === 503 || status === 502 || status === 500) return 'provider_unavailable';
  return 'provider_error';
}

export function createGeminiAdapter({
  config,
  clientFactory = ({ apiKey }) => new GoogleGenAI({ apiKey }),
  now = Date.now,
} = {}) {
  let client = null;
  let circuitOpenUntil = 0;

  function getClient() {
    if (!config?.enabled) return null;
    if (!client) client = clientFactory({ apiKey: config.apiKey });
    return client;
  }

  async function infer(envelope, { signal } = {}) {
    const start = now();
    if (!config?.enabled) {
      return { ok: false, errorCategory: 'disabled', latencyMs: 0 };
    }
    if (now() < circuitOpenUntil) {
      return { ok: false, errorCategory: 'circuit_open', latencyMs: 0 };
    }

    const ai = getClient();
    const maxAttempts = config.maxAttempts ?? 1;
    let lastErrorCategory = 'provider_error';

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      if (signal?.aborted) {
        return { ok: false, errorCategory: 'timeout', latencyMs: now() - start };
      }
      const controller = new AbortController();
      const timeoutMs = config.timeoutMs ?? 4000;
      const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);
      const onAbort = () => controller.abort(signal.reason);
      signal?.addEventListener('abort', onAbort, { once: true });

      try {
        const response = await ai.models.generateContent({
          model: config.model,
          contents: JSON.stringify(envelope),
          config: {
            systemInstruction: "Classify the delivery utterance into strict JSON with keys: intent ('RESCHEDULE'|'CONFIRM'|'REJECT_OR_CORRECT'|'SWITCH_LANGUAGE'|'PREPAID'|'CANCEL_ORDER'|'HUMAN_HANDOFF'|'CLARIFY'|'OFF_TOPIC'), optional language ('en'|'hinglish'|'hi'|'ta'), optional confirmation (boolean), optional selectedOption (1-10), optional date ('YYYY-MM-DD'), optional slot ('morning'|'afternoon'|'evening'). Choose intent only from allowedIntents. Understand English, Hinglish, Hindi and Tamil date/time expressions, including word numerals and native-script month names and numerals. When the utterance names or clearly implies a date, always include date chosen from dateOptions; otherwise omit date. Map dawn, start of day or before lunch to morning; after lunch or afternoon to afternoon; sunset or evening to evening. No other keys.",
            responseMimeType: 'application/json',
            temperature: 0,
          },
        });

        const rawText = typeof response?.text === 'string' ? response.text : '';
        const parsed = parseModelOutput(rawText);
        const latencyMs = now() - start;
        const usageMeta = response?.usageMetadata ?? {};
        const tokens = {
          inputTokens: Number.isInteger(usageMeta.promptTokenCount) ? usageMeta.promptTokenCount : null,
          outputTokens: Number.isInteger(usageMeta.candidatesTokenCount) ? usageMeta.candidatesTokenCount : null,
          totalTokens: Number.isInteger(usageMeta.totalTokenCount) ? usageMeta.totalTokenCount : null,
        };

        if (!parsed.valid) {
          return { ok: false, errorCategory: 'invalid_output', latencyMs, model: config.model, ...tokens };
        }
        return { ok: true, decision: parsed.decision, latencyMs, model: config.model, ...tokens };
      } catch (err) {
        lastErrorCategory = classifyError(err);
        if (lastErrorCategory === 'rate_limited' || lastErrorCategory === 'auth_error') {
          circuitOpenUntil = now() + (config.circuitCooldownMs ?? 60000);
          break;
        }
        if (attempt === maxAttempts) break;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
    }

    return { ok: false, errorCategory: lastErrorCategory, latencyMs: now() - start, model: config.model };
  }

  return Object.freeze({ infer });
}
