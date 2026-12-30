import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES } from '../src/conversation/language.js';
import { TEMPLATE_KEYS, renderTemplate } from '../src/conversation/templates.js';

const BANNED_PROMISES = /\b(refund|discount|free delivery|cashback|compensation)\b/i;

describe('conversation/templates', () => {
  it('covers all keys in all four languages with native scripts and no banned promises', () => {
    const required = `greeting_CUSTOMER_NOT_REACHABLE greeting_ADDRESS_ISSUE missing_house missing_address_line
      missing_landmark invalid_pin check_pin ask_city rejected_pin greeting_FUTURE_DELIVERY_REQUESTED
      greeting_CUSTOMER_REFUSED confirm_prepaid confirm_return refusal_exit greeting_COD_NOT_READY
      language_choice capture_ask invalid_input confirm_address confirm_summary ask_date ask_slot confirm_repeat
      correction_ack status_pending status_verified status_failed status_uncertain safe_exit reminder handoff
      stop_ack silence_fallback abuse_exit no_promise off_topic_redirect clarification`.split(/\s+/);
    expect([...TEMPLATE_KEYS].sort()).toEqual([...required].sort());
    for (const key of required) {
      for (const lang of SUPPORTED_LANGUAGES) {
        const sampleParams = key === 'capture_ask' ? { field: 'date' }
          : key === 'invalid_input' ? { reason: 'invalid date' }
          : key === 'confirm_address' ? { summary: 'House 4, Sample Road' }
          : key === 'confirm_summary' ? { summary: '2027-01-05 morning' }
          : key === 'confirm_repeat' ? { date: '2027-01-05', slot: 'morning' }
          : {};
        const rendered = renderTemplate(key, lang, sampleParams);
        expect(rendered.length).toBeGreaterThan(5);
        expect(BANNED_PROMISES.test(rendered)).toBe(false);
        if (lang === 'hi') expect(/[\u0900-\u097F]/.test(rendered)).toBe(true);
        if (lang === 'ta') expect(/[\u0B80-\u0BFF]/.test(rendered)).toBe(true);
      }
    }
  });

  it('rejects unknown keys, unsupported languages, and unexpected placeholders', () => {
    expect(() => renderTemplate('nonexistent', 'en')).toThrow();
    expect(() => renderTemplate('safe_exit', 'fr')).toThrow();
    expect(() => renderTemplate('safe_exit', 'en', { extra: 'x' })).toThrow();
    expect(() => renderTemplate('capture_ask', 'en', { field: { nested: true } })).toThrow();
  });
});
