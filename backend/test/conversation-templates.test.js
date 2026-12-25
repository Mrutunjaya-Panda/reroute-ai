import { describe, expect, it } from 'vitest';
import { SUPPORTED_LANGUAGES } from '../src/conversation/language.js';
import { TEMPLATE_KEYS, renderTemplate } from '../src/conversation/templates.js';

const BANNED_PROMISES = /\b(refund|discount|free delivery|cashback|compensation)\b/i;

describe('conversation/templates', () => {
  it('covers all keys in all four languages with native scripts and no banned promises', () => {
    for (const key of TEMPLATE_KEYS) {
      for (const lang of SUPPORTED_LANGUAGES) {
        const sampleParams = key === 'capture_ask' ? { field: 'date' }
          : key === 'invalid_input' ? { reason: 'invalid date' }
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
