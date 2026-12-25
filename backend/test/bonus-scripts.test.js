import { describe, expect, it } from 'vitest';
import { renderTemplate } from '../src/conversation/templates.js';

describe('bonus B3: native Hindi and Tamil scripts', () => {
  it('renders native Devanagari and Tamil Unicode scripts across key flows', () => {
    const keys = [
      'greeting_CUSTOMER_NOT_REACHABLE',
      'greeting_ADDRESS_ISSUE',
      'stop_ack',
      'status_verified',
      'safe_exit',
    ];
    for (const key of keys) {
      const hi = renderTemplate(key, 'hi');
      const ta = renderTemplate(key, 'ta');
      expect(/\p{Script=Devanagari}/u.test(hi)).toBe(true);
      expect(/\p{Script=Tamil}/u.test(ta)).toBe(true);
    }
  });
});
