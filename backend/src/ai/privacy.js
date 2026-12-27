const PIN_RE = /\b\d{6}\b/;
const PHONE_RE = /(?:\+?91[\s-]?)?[6-9]\d{9}|\b\d{8,}\b/;
const ID_RE = /\b(?:AWB|NDR|SYNTH)[-_]?\w+\b/i;
const ADDRESS_TERMS = 'house|flat|apt|apartment|floor|street|road|rd|lane|ln|sector|block|phase|nagar|colony|vihar|puram|marg|landmark|near|opp|opposite|behind|beside|pin|pincode|zip|city|bengaluru|bangalore|mumbai|delhi|chennai|hyderabad|pune|kolkata|ghar|gali|pata|shehar|makaan|makan|मकान|घर|फ्लैट|गली|पता|लैंडमार्क|पास|शहर|पिन|पिनकोड|नगर|कॉलोनी|வீடு|வீட்டு|ஃப்ளாட்|தெரு|முகவரி|அடையாளம்|அருகில்|நகரம்|பின்|அஞ்சல்|காலனி';
const ADDRESS_RE = new RegExp(`(?<![\\p{L}\\p{M}])(?:${ADDRESS_TERMS})(?![\\p{L}\\p{M}])`, 'iu');

export function classifySensitive(text = '', hints = {}) {
  const reasons = [];
  if (hints.isOfficial) reasons.push('official_mode');
  if (hints.rawTranscript || hints.gold) reasons.push('raw_pilot_data');
  if (hints.hasAddress || hints.hasPin || hints.hasPhone || hints.hasName) reasons.push('explicit_pii_hint');

  if (typeof text === 'string' && text.length > 0) {
    if (PIN_RE.test(text)) reasons.push('pin_detected');
    if (PHONE_RE.test(text)) reasons.push('phone_detected');
    if (ID_RE.test(text)) reasons.push('identifier_detected');
    if (ADDRESS_RE.test(text)) reasons.push('address_token_detected');
  }

  return {
    sensitive: reasons.length > 0,
    reasons: Object.freeze(reasons),
  };
}

export function redactText(text = '') {
  if (typeof text !== 'string') return '';
  return text
    .replace(new RegExp(PHONE_RE.source, 'g'), '[PHONE]')
    .replace(new RegExp(PIN_RE.source, 'g'), '[PIN]')
    .replace(new RegExp(ID_RE.source, 'gi'), '[ID]');
}

export function prepareInference({
  text = '',
  reason = null,
  language = 'en',
  mode = 'sandbox',
  allowedIntents = [],
  options = [],
  hints = {},
  currentDate = null,
  dateOptions = [],
} = {}) {
  if (mode === 'official' || hints.isOfficial) {
    return { allowed: false, payload: null, reason: 'official_mode' };
  }
  if (reason === 'ADDRESS_ISSUE') {
    return { allowed: false, payload: null, reason: 'address_intent' };
  }
  const check = classifySensitive(text, hints);
  if (check.sensitive) {
    return { allowed: false, payload: null, reason: 'sensitive_content' };
  }

  return {
    allowed: true,
    reason: 'safe',
    payload: Object.freeze({
      reason,
      language,
      utterance: redactText(text).slice(0, 300),
      currentDate: typeof currentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(currentDate) ? currentDate : null,
      timezone: 'Asia/Kolkata',
      dateOptions: dateOptions.filter(option => typeof option?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(option.date))
        .map(option => ({ date: option.date, relative: String(option.relative ?? ''), weekday: String(option.weekday ?? '') })),
      allowedIntents: [...allowedIntents],
      options: [...options],
    }),
  };
}
