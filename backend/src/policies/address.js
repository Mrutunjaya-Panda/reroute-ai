const PIN_PATTERN = /^\d{6}$/;

const labels = {
  house: 'house(?: (?:number|no\\.?))?|flat(?: (?:number|no\\.?))?|plot(?: (?:number|no\\.?))?|door(?: (?:number|no\\.?))?|building(?: (?:number|no\\.?))?|ghar(?: (?:number|no\\.?))?|मकान(?: नंबर| नं\\.?| नम्बर)?|வீட்டு எண்|வீடு(?: எண்)?',
  addressLine: 'street|line ?1|address(?: ?line)?(?: ?1)?|gali|गली|पता|தெரு|முகவரி',
  landmark: 'landmark|near|behind|opposite|beside|next to|in front of|across from|close to|adjacent to|paas|ke paas|ke saamne|ke samne|ke peeche|लैंडमार्क|के पास|के सामने|के पीछे|पास|அடையாளம்|அருகில்|எதிரே|பின்னால்',
  city: 'city|shehar|शहर|நகரம்',
  pin: 'pin(?: ?code)?|पिन(?: कोड)?|பின்|அஞ்சல் குறியீடு',
};
const marker = new RegExp(`^(?:${Object.entries(labels).map(([k,v])=>`(?<${k}>${v})`).join('|')})(?:[.:#= -]+|$)`, 'iu');
const splitLabel = new RegExp(`\\s+(?=(?:${[labels.landmark,labels.pin].join('|')})(?:[.:#= -]+|$))`, 'iu');
const roadPattern = /(?<![\p{L}\p{M}])(?:road|rd|lane|ln|street|st|avenue|ave|marg|nagar|colony|enclave|residency|layout|block|sector|phase|extension|main|cross|bazaar|chowk|puram|path|gali|gully|gardens?|parkway|highway|expressway)(?![\p{L}\p{M}])|रोड|सड़क|मार्ग|गली|नगर|कॉलोनी|बाजार|மார்க்கம்|சாலை|தெரு|வீதி|நகர்|பகுதி/iu;

function stripAddressPreamble(text) {
  return text.trim()
    .replace(/^(?:please\s+|kindly\s+)?(?:(?:can|could|would)\s+you\s+)?(?:please\s+)?(?:update|change|correct|replace|set)\s+(?:my\s+|the\s+|our\s+|mera\s+|meri\s+|मेरा\s+|मेरी\s+|என்\s+)?(?:new\s+|naya\s+|नया\s+|புதிய\s+)?(?:delivery\s+|shipping\s+)?(?:address|pata|पता|முகவரி)\s*(?:to|is|as|:|=|-)?\s*/iu, '')
    .replace(/^(?:my\s+|mera\s+|meri\s+|मेरा\s+|मेरी\s+|என்\s+)(?:new\s+|naya\s+|नया\s+|புதிய\s+)?(?:delivery\s+|shipping\s+)?(?:address|pata|पता|முகவரி)\s*(?:है|हैं)?\s*(?:is|:|=|-)?\s*/iu, '')
    .replace(/^(?:(?:please|kindly)\s+)?(?:deliver|send)\s+(?:it\s+|this\s+|that\s+|the\s+(?:order|parcel|shipment|package)\s+)?(?:to|at)\s+/iu, '')
    .replace(/^(?:please\s+)?(?:address|पता|முகவரி)\s*(?:is|:|=|-)\s*/iu, '')
    .replace(/^(?:but|actually|new|lekin|लेकिन|ஆனால்)\s*[:,]?\s*/iu, '')
    .replace(/^(?:please\s+|kindly\s+)?(?:change|correct|update|set)\s+(?:the\s+|my\s+|this\s+)?(?=(?:flat|house|plot|door|building|ghar|address|street|line|gali|pin|pincode|landmark|city|near|मकान|पता|पिन|शहर|गली|मार्ग|வீடு|தெரு|முகவரி|பின்|நகரம்))/iu, '');
}

// Require punctuation within a house/line pair: Street and Gali can start actual names.
const inlineLineLabel = new RegExp(`^(?:${labels.addressLine})\\s*[:=]\\s*`, 'iu');

// Absent components survive an edit. Ambiguous or empty replacements clear the field.
export function addressEdit(text, previous = {}) {
  const edit = {};
  const put = (key,value) => { edit[key] = key in edit ? '' : value.trim(); };
  let input = stripAddressPreamble(text)
    .replace(/([^,;\n]+?)\s+(?:ke\s+|के\s+|க்கு\s*)?(?:paas|samne|saamne|peeche|पास|सामने|पीछे|அருகில்|அருகே|எதிரே|பின்னால்)(?=\s*(?:[,;.\n]|$))/giu, (match, name) =>
      /^(?:near|behind|opposite|beside|paas|ke\s+paas)\b/i.test(name.trim()) || name.includes('அருக') ? match : `near ${name.trim()}`)
    .replace(/\s+(?=\d{5,}\s*$)/u, (space,index,s)=>/pin(?: ?code)?|पिन|பின்|அஞ்சல்/iu.test(s) ? space : ',');
  for (let chunk of input.split(/[,;\n]+/u).flatMap(part=>part.trim().split(splitLabel))) {
    chunk = chunk.trim();
    if (!chunk) continue;
    const match = marker.exec(chunk);
    const key = match && Object.keys(match.groups).find(k=>match.groups[k]);
    const value = (match ? chunk.slice(match[0].length).replace(/^(?:is|to)\s+/i,'') : chunk).trim().replace(/[.!।]+$/u, '');
    if (!key && /^\d{4,}$/.test(value)) { put('pin',value); continue; }
    if (!key && /^\d{6}\s+(?:or|ya|या|அல்லது)(?:\s|$)/iu.test(value)) { put('pin',''); continue; }
    if (key && !['house','addressLine'].includes(key)) {
      if (key === 'pin' && /^[\d\s-]+$/.test(value)) put(key,value.replace(/\D/g,''));
      else put(key,value);
      continue;
    }
    // A numbered locality is not a second house number. Keep adjacent road
    // components together, but never combine two explicitly labelled edits.
    if (!key && /^(?:sector|block|phase|सेक्टर|ब्लॉक|பகுதி)\s+\d/iu.test(value)) {
      edit.addressLine = edit.addressLine ? `${edit.addressLine}, ${value}` : value;
      continue;
    }
    const pair = /^(\d[\w/-]*|[a-z]-?\d[\w/-]*|[A-Za-z]+\s+\d+[A-Za-z/-]*)(?:\s+(.+))?$/iu.exec(value);
    if (pair && (key !== 'addressLine' || pair[2])) {
      put('house',pair[1]);
      if (pair[2]) put('addressLine',pair[2].replace(/^(?:to|is)\s+/i,'').replace(inlineLineLabel,''));
      continue;
    }
    if (key) { put(key,value); continue; }
    if (/^(?:india|भारत|இந்தியா)$/iu.test(value)) continue;
    if (roadPattern.test(value)) { put('addressLine',value); continue; }
    if ((edit.addressLine || previous.addressLine) && !edit.landmark) { put('landmark',value); continue; }
  }
  const pins = new Set(input.match(/(?<!\d)\d{6}(?!\d)/gu));
  if (pins.size > 1) edit.pin = '';
  else if (pins.size && !('pin' in edit)) put('pin', [...pins][0]);
  if (!Object.keys(edit).length) return null;
  if (edit.house && edit.addressLine && previous.addressLine && previous.addressLine !== edit.addressLine) {
    edit.landmark ??= '';
    edit.pin ??= '';
  }
  return edit;
}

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
  if (!cleanLine) return { valid: false, reason: 'missing_address_line' };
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
