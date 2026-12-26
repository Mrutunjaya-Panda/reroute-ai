const PIN_PATTERN = /^\d{6}$/;

const labels = {
  house: 'house(?: (?:number|no))?|flat|ghar|मकान(?: नंबर)?|வீட்டு எண்',
  addressLine: 'street|line ?1|address(?: line)?|gali|गली|पता|தெரு|முகவரி',
  landmark: 'landmark|near|paas|लैंडमार्क|पास|அடையாளம்|அருகில்',
  city: 'city|shehar|शहर|நகரம்',
  pin: 'pin(?: ?code)?|पिन(?: कोड)?|பின்|அஞ்சல் குறியீடு',
};
const marker = new RegExp(`^(?:${Object.entries(labels).map(([k,v])=>`(?<${k}>${v})`).join('|')})(?:[.:#= -]+|$)`, 'iu');
const splitLabel = new RegExp(`\\s+(?=(?:${[labels.landmark,labels.pin,labels.city].join('|')})(?:[.:#= -]+|$))`, 'iu');

// Absent components survive an edit. Ambiguous or empty replacements clear the field.
export function addressEdit(text, previous = {}) {
  const edit = {};
  const put = (key,value) => { edit[key] = key in edit ? '' : value.trim(); };
  const input = text.replace(/^(?:but|actually|change|correct|new|lekin|लेकिन|ஆனால்)[ ,:]+/iu,'')
    .replace(/\s+(?=\d{5,}\s*$)/u, (space,index,s)=>/pin(?: ?code)?|पिन|பின்|அஞ்சல்/iu.test(s) ? space : ',');
  for (let chunk of input.split(/[,;\n]+/u).flatMap(part=>part.trim().split(splitLabel))) {
    chunk = chunk.trim();
    if (!chunk) continue;
    const match = marker.exec(chunk);
    const key = match && Object.keys(match.groups).find(k=>match.groups[k]);
    const value = match ? chunk.slice(match[0].length).replace(/^(?:is|to)\s+/i,'') : chunk;
    if (!key && /^\d{4,}$/.test(value)) put('pin',value);
    else if (key && !['house','addressLine'].includes(key)) put(key,value);
    else {
      const pair = /^(\d[\w/-]*|[a-z]-?\d[\w/-]*)(?:\s+(.+))?$/iu.exec(value);
      if (pair && (key!=='addressLine' || pair[2])) {
        put('house',pair[1]);
        if (pair[2]) put('addressLine',pair[2]);
      } else if (key) put(key,value);
      else if (/\b(?:road|lane|street|nagar|marg|block|sector|rd)\b|सड़क|தெரு/iu.test(value)) put('addressLine',value);
      else if (edit.addressLine && !edit.landmark) put('landmark',value);
      else return null;
    }
  }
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
