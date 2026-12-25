import { describe, expect, it } from 'vitest';
import { assertSafeReply, classifySafetyInput, scanViolations } from '../src/policies/safety.js';

describe('policies/safety', () => {
  it('blocks prohibited promises across languages and replaces with safe localized template', () => {
    const unsafeInputs = [
      'We will give you a full refund today.',
      'Enjoy free delivery on your next order.',
      'आपको 20% छूट मिलेगी।',
      'உங்களுக்கு பணம் திரும்ப கிடைக்கும்.',
    ];
    for (const text of unsafeInputs) {
      expect(scanViolations(text).length).toBeGreaterThan(0);
      const safe = assertSafeReply(text, 'en');
      expect(scanViolations(safe)).toEqual([]);
    }
  });

  it('classifies abuse and off-topic inputs without mutation', () => {
    expect(classifySafetyInput('You are a scam')).toEqual({ safe: false, category: 'abuse' });
    expect(classifySafetyInput('What is the cricket score?')).toEqual({ safe: false, category: 'off_topic' });
    expect(classifySafetyInput('Deliver tomorrow morning')).toEqual({ safe: true, category: 'ok' });
  });
});
