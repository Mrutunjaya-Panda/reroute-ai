import { interpretLocal } from './local.js';
import { prepareInference } from './privacy.js';
import { reattemptDateOptions, toIstDateString } from '../policies/reattempt.js';

export function createNlu({ adapter, usage, now = Date.now } = {}) {
  async function interpret({
    text = '',
    reason = null,
    language = 'en',
    mode = 'sandbox',
    allowedIntents = ['RESCHEDULE', 'CONFIRM', 'REJECT_OR_CORRECT', 'SWITCH_LANGUAGE', 'CLARIFY'],
    options = [],
    hints = {},
    signal,
  } = {}) {
    const localResult = interpretLocal({ text, reason, language });
    if (localResult.handled) {
      const meta = usage?.record({ route: 'local', latencyMs: 0 }) ?? { route: 'local' };
      return { route: 'local', decision: localResult.decision, usage: meta };
    }

    const nowMs = now();
    const gate = prepareInference({ text, reason, language, mode, allowedIntents, options, hints,
      currentDate: toIstDateString(nowMs), dateOptions: reattemptDateOptions(() => nowMs) });
    if (!gate.allowed) {
      const meta = usage?.record({
        route: 'fallback',
        latencyMs: 0,
        fallbackReason: gate.reason,
      }) ?? { route: 'fallback', fallbackReason: gate.reason };
      return {
        route: 'fallback',
        decision: { intent: 'CLARIFY' },
        fallbackReason: gate.reason,
        usage: meta,
      };
    }

    if (!adapter) {
      const meta = usage?.record({
        route: 'fallback',
        latencyMs: 0,
        errorCategory: 'disabled',
        fallbackReason: 'adapter_missing',
      }) ?? { route: 'fallback', errorCategory: 'disabled' };
      return {
        route: 'fallback',
        decision: { intent: 'CLARIFY' },
        fallbackReason: 'adapter_missing',
        usage: meta,
      };
    }

    let res;
    try {
      res=await adapter.infer(gate.payload,{signal});
    } catch {
      res={ok:false,errorCategory:'provider_error'};
    }
    if(signal?.aborted)return {route:'fallback',decision:{intent:'CLARIFY'}};
    if(res?.ok!==true || !allowedIntents.includes(res.decision?.intent)){
      if(!res || res.ok!==false)res={ok:false,errorCategory:'invalid_prediction'};
      const meta = usage?.record({
        route: 'fallback',
        model: res.model ?? null,
        latencyMs: res.latencyMs ?? 0,
        inputTokens: res.inputTokens ?? null,
        outputTokens: res.outputTokens ?? null,
        totalTokens: res.totalTokens ?? null,
        errorCategory: res.errorCategory ?? 'provider_error',
        fallbackReason: res.errorCategory ?? 'provider_error',
      }) ?? { route: 'fallback', errorCategory: res.errorCategory };
      return {
        route: 'fallback',
        decision: { intent: 'CLARIFY' },
        fallbackReason: res.errorCategory ?? 'provider_error',
        usage: meta,
      };
    }

    const meta = usage?.record({
      route: 'gemini',
      model: res.model ?? null,
      latencyMs: res.latencyMs ?? 0,
      inputTokens: res.inputTokens ?? null,
      outputTokens: res.outputTokens ?? null,
      totalTokens: res.totalTokens ?? null,
    }) ?? { route: 'gemini', model: res.model };

    return {
      route: 'gemini',
      decision: res.decision,
      usage: meta,
    };
  }

  return Object.freeze({ interpret });
}
