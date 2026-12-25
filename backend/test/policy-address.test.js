import { describe, expect, it } from 'vitest';
import { normalizeAddressIntent, validateAddressDraft, validateServiceability } from '../src/policies/address.js';

describe('policies/address', () => {
  const baseDraft = {
    house: '42B',
    addressLine: 'Synthetic Residency',
    landmark: 'Near Metro Gate 2',
    pin: '560001',
    existingCity: 'Bengaluru',
  };

  it('reuses existing city when not contradicted and requires confirmation + serviceability', () => {
    const draftResult = validateAddressDraft(baseDraft);
    expect(draftResult.valid).toBe(true);
    expect(draftResult.draft.city).toBe('Bengaluru');

    const unconfirmed = normalizeAddressIntent({
      draftResult,
      evidence: { pincode: '560001', valid: true, serviceable: true },
      confirmed: false,
    });
    expect(unconfirmed).toEqual({ valid: false, reason: 'confirmation_required' });

    const confirmed = normalizeAddressIntent({
      draftResult,
      evidence: { pincode: '560001', valid: true, serviceable: true },
      confirmed: true,
    });
    expect(confirmed.valid).toBe(true);
    expect(confirmed.intent.pincode).toBe('560001');
  });

  it('rejects malformed PIN, unserviceable PIN, and city contradiction', () => {
    expect(validateAddressDraft({ ...baseDraft, pin: '56001' })).toEqual({
      valid: false,
      reason: 'invalid_pin',
    });
    expect(validateAddressDraft({ ...baseDraft, city: 'Mumbai' })).toEqual({
      valid: false,
      reason: 'city_contradiction',
    });
    expect(validateServiceability({
      pin: '560001',
      evidence: { pincode: '560001', valid: true, serviceable: false },
    })).toEqual({ valid: false, reason: 'unserviceable_pin' });
  });
});
