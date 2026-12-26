import { describe, expect, it } from 'vitest';
import { renderTemplate, TEMPLATE_KEYS } from '../src/conversation/templates.js';

describe('bonus B3: native Hindi and Tamil scripts', () => {
  const values = { field: 'slot', reason: 'unserviceable_pin', summary: 'retry', date: '2027-01-04', slot: 'morning' };
  const scripts = { en: /[a-z]/i, hinglish: /[a-z]/i, hi: /\p{Script=Devanagari}/u, ta: /\p{Script=Tamil}/u };
  it('retains representative flows', () => {
    expect(TEMPLATE_KEYS).toEqual(expect.arrayContaining(['greeting_CUSTOMER_NOT_REACHABLE', 'greeting_ADDRESS_ISSUE',
      'capture_ask', 'invalid_input', 'confirm_summary', 'confirm_repeat', 'status_verified', 'status_failed',
      'safe_exit', 'stop_ack', 'clarification', 'off_topic_redirect', 'abuse_exit']));
  });
  it.each(TEMPLATE_KEYS)('renders %s in all four languages', key => {
    for (const [language, script] of Object.entries(scripts)) {
      const params = {};
      // Discover required names through the renderer without exporting its private catalog.
      for (;;) {
        try { renderTemplate(key, language, params); break; }
        catch (error) {
          const name = /^Missing template placeholder: (\w+)$/.exec(error.message)?.[1];
          if (!Object.hasOwn(values, name) || Object.hasOwn(params, name)) throw error;
          params[name] = values[name];
        }
      }
      const text = renderTemplate(key, language, params);
      expect(text.trim()).not.toBe('');
      expect(text).not.toMatch(/[{}@]|\d{6,}|https?:|bearer|secret|password|api[_ -]?key|canary|token/i);
      const copy = Object.values(params).reduce((s, value) => s.replaceAll(value, ''), text);
      expect(copy).toMatch(script);
    }
  });
});
