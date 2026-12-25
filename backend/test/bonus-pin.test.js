import { describe, expect, it } from 'vitest';
import { normalizeAddressIntent, validateAddressDraft, validateServiceability } from '../src/policies/address.js';

describe('bonus B2: PIN serviceability gating', () => {
  const base = { house: '10A', addressLine: 'Synth Lane', landmark: 'Near Gate', existingCity: 'Bengaluru' };

  it('rejects malformed and unserviceable PINs with zero dispatchable intent', () => {
    expect(validateAddressDraft({ ...base, pin: '56001' })).toEqual({ valid: false, reason: 'invalid_pin' });
    expect(validateServiceability({
      pin: '999999',
      evidence: { pincode: '999999', valid: true, serviceable: false },
    })).toEqual({ valid: false, reason: 'unserviceable_pin' });
  });

  it('produces dispatchable intent only for serviceable PIN after confirmation', () => {
    const draftResult = validateAddressDraft({ ...base, pin: '560001' });
    const res = normalizeAddressIntent({
      draftResult,
      evidence: { pincode: '560001', valid: true, serviceable: true },
      confirmed: true,
    });
    expect(res.valid).toBe(true);
    expect(res.intent.pincode).toBe('560001');
  });
});
