import { describe, expect, it } from 'vitest';
import { addressEdit, normalizeAddressIntent, validateAddressDraft, validateServiceability } from '../src/policies/address.js';

describe('local address evidence',()=>{
  const draft={house:'9',addressLine:'West Street',landmark:'Cafe',pin:'400100',city:'City'};
  it.each([
    ['My new address is flat AB-18, Birch Road, Sector 6, near Gym, City, 400100','AB-18','Birch Road, Sector 6','Gym'],
    ['ghar no. 5B Park Lane, Green Colony, ATM ke paas, pin 400100 hai','5B','Park Lane, Green Colony','ATM'],
    ['मकान नं ५, शांति मार्ग, सेक्टर ३, स्कूल के पास, पिन कोड ४००१००','5','शांति मार्ग, सेक्टर 3','स्कूल'],
    ['கதவு எண் 3/8\nமலர் வீதி\nஅம்மன் நகர்\nகோவில் அருகில்\nஅஞ்சல் குறியீடு 400100','3/8','மலர் வீதி, அம்மன் நகர்','கோவில்'],
  ])('extracts %s',(text,house,addressLine,landmark)=>{
    expect(addressEdit(text,{},'City')).toMatchObject({house,addressLine,landmark,pin:'400100'});
  });
  it.each(['OTP 400100','order number 400100','₹400100','phone 400100','mobile 9999 400100','amount: 400100','ref 400100','400100 is my OTP','pay 400100'])('rejects %s',text=>{
    expect(addressEdit(text,draft)?.pin).not.toBe('400100');
    expect(addressEdit(text,draft)?.landmark).toBeFalsy();
  });
  it('merges corrections and drops stale replacement data',()=>{
    expect(addressEdit('actually change the landmark to Bridge',draft)).toEqual({landmark:'Bridge'});
    expect(addressEdit('pin is wrong',draft)).toEqual({pin:''});
    expect(addressEdit('new address: 9 West Street',draft)).toMatchObject({house:'9',addressLine:'West Street',landmark:'',pin:''});
    expect(addressEdit('house 23 or 24',draft)).toMatchObject({house:''});
    expect(addressEdit('near Bank or Mall',draft)).toMatchObject({landmark:''});
    expect(addressEdit('400100 or 400101',draft)).toMatchObject({pin:''});
    expect(addressEdit('West Street, East Road',{})).toMatchObject({addressLine:''});
    expect(addressEdit('Sector 8',{addressLine:'East Road'})).toEqual({addressLine:'East Road, Sector 8'});
    expect(addressEdit('city New Town',draft)).toEqual({city:'New Town'});
    expect(addressEdit('no',draft)).toBeNull();
  });
});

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
