export { addressEdit } from './addressExtract.js';

const PIN_PATTERN = /^\d{6}$/;

function cleanField(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return '';
  return trimmed;
}

export function validateAddressDraft({ house, addressLine, landmark, pin, city, existingCity } = {}) {
  const cleanHouse = cleanField(house, 100);
  const cleanLine = cleanField(addressLine, 200);
  const cleanLandmark = cleanField(landmark, 150);
  const cleanPin = typeof pin === 'string' ? pin.trim() : '';

  if (!cleanHouse) return { valid: false, reason: 'missing_house' };
  // The carrier joins house and line. Never send a second copy or silently
  // discard a potentially meaningful numbered street during normalization.
  const prefix = cleanLine.slice(0, cleanHouse.length);
  if (!cleanLine || (prefix.toLowerCase() === cleanHouse.toLowerCase() &&
      /^(?:$|[ ,])/u.test(cleanLine.slice(prefix.length)))) {
    return { valid: false, reason: 'missing_address_line' };
  }
  if (!cleanLandmark) return { valid: false, reason: 'missing_landmark' };
  if (!PIN_PATTERN.test(cleanPin)) return { valid: false, reason: 'invalid_pin' };

  const cleanCity = cleanField(city, 100);
  const cleanExisting = cleanField(existingCity, 100);

  let resolvedCity = '';
  if (city !== undefined && !cleanCity) return {valid:false,reason:'city_missing'};
  if (cleanCity && cleanExisting && cleanCity.toLowerCase() !== cleanExisting.toLowerCase()) {
    return { valid: false, reason: 'city_contradiction' };
  }
  resolvedCity = cleanCity || cleanExisting;
  if (!resolvedCity) return { valid: false, reason: 'city_missing' };

  return {
    valid: true,
    localOnly: true,
    draft: {
      house: cleanHouse,
      addressLine: cleanLine,
      landmark: cleanLandmark,
      pin: cleanPin,
      city: resolvedCity,
    },
  };
}

export function validateServiceability({ pin, evidence } = {}) {
  if (!PIN_PATTERN.test(pin ?? '')) return { valid: false, reason: 'invalid_pin' };
  if (!evidence || evidence.pincode !== pin || evidence.valid !== true || evidence.serviceable !== true) {
    return { valid: false, reason: 'unserviceable_pin' };
  }
  return { valid: true };
}

export function normalizeAddressIntent({ draftResult, evidence, confirmed } = {}) {
  if (!draftResult?.valid) return { valid: false, reason: draftResult?.reason ?? 'invalid_draft' };
  const serv = validateServiceability({ pin: draftResult.draft.pin, evidence });
  if (!serv.valid) return serv;
  if (confirmed !== true) return { valid: false, reason: 'confirmation_required' };

  return {
    valid: true,
    intent: {
      action: 'UPDATE_ADDRESS',
      house: draftResult.draft.house,
      addressLine: draftResult.draft.addressLine,
      landmark: draftResult.draft.landmark,
      pincode: draftResult.draft.pin,
      city: draftResult.draft.city,
    },
  };
}
