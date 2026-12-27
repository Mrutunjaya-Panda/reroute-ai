import { describe, expect, it } from 'vitest';
import { classifySensitive, prepareInference, redactText } from '../src/ai/privacy.js';

describe('ai/privacy', () => {
  it('blocks official mode, address intent, and sensitive PII sentinels', () => {
    expect(prepareInference({ text: 'tomorrow morning', mode: 'official' })).toEqual({
      allowed: false,
      payload: null,
      reason: 'official_mode',
    });
    expect(prepareInference({ text: 'tomorrow morning', reason: 'ADDRESS_ISSUE' })).toEqual({
      allowed: false,
      payload: null,
      reason: 'address_intent',
    });

    const sentinels = [
      'My PIN is 560001',
      'Call me at 9876543210',
      'Deliver to House 42B near Metro',
      'मेरा पता मकान 42, गली Synthetic है',
      'என் முகவரி வீடு 42, தெரு Synthetic',
      'Order AWB-123456',
    ];
    for (const text of sentinels) {
      const res = prepareInference({ text, reason: 'CUSTOMER_NOT_REACHABLE', mode: 'sandbox' });
      expect(res.allowed).toBe(false);
      expect(res.payload).toBeNull();
    }
    for (const text of ['क्या आप पांच जनवरी को दिन निकलने के बाद आ सकते हैं?',
      'இந்த பார்சலை நான் திருப்பி அனுப்ப விரும்புகிறேன்']) {
      expect(prepareInference({ text, reason: 'CUSTOMER_NOT_REACHABLE', mode: 'sandbox' }).allowed).toBe(true);
    }
  });

  it('allows safe non-PII utterances with a minimal sanitized envelope', () => {
    const res = prepareInference({
      text: 'Please come tomorrow morning',
      reason: 'CUSTOMER_NOT_REACHABLE',
      language: 'en',
      mode: 'sandbox',
      allowedIntents: ['RESCHEDULE', 'CLARIFY'],
    });
    expect(res.allowed).toBe(true);
    expect(res.payload.utterance).toBe('Please come tomorrow morning');
    expect(classifySensitive('safe text').sensitive).toBe(false);
    expect(redactText('Call 9876543210 at 560001')).toBe('Call [PHONE] at [PIN]');
  });
});
