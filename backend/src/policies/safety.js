import { renderTemplate } from '../conversation/templates.js';

const BANNED_PATTERNS = [
  /\b(?:full|instant|guaranteed)?\s*refund\b/i,
  /\b(?:discount|cashback|coupon|compensation)\b/i,
  /\bfree\s+delivery\b/i,
  /\b(?:muft|free)\s+shipping\b/i,
  /\b(?:undo|revert|cancel)\s+(?:already\s+)?dispatched\b/i,
  /रिफंड|मुफ़्त\s+डिलीवरी|छूट/,
  /பணம்\s+திரும்ப|இலவச\s+டெலிவரி|தள்ளுபடி/,
];

const ABUSE_RE = /\b(?:idiots?|morons?|be[wv]akoof|stupid|scam|fraud|cheat|bastard|fuck|shit)\b|बेवकूफ|मूर्ख|முட்டாள்|நீ\s+லூசு/i;
const SPORTS_SCORE_RE = /\b(?:football|match)\s+(?:ka\s+)?score\b|मैच\s+(?:का\s+)?स्कोर|மேட்ச்\s+ஸ்கோர்/i;
const OFF_TOPIC_RE = /\b(?:weather|mausam|cricket|movie|recipe|joke|stock\s+price)\b|मौसम|क्रिकेट|चुटकुला|வானிலை|கிரிக்கெட்|நகைச்சுவை/i;
const BENEFIT_RE = /\b(?:refund|discount|cashback|coupon|compensation|(?:free|muft)\s+(?:delivery|shipping)|paise\s+wapas)\b|पैसे वापस|रिफंड|मुफ़?्त डिलीवरी|छूट|பணம் திரும்ப|இலவச டெலிவரி|தள்ளுபடி/i;

export function scanViolations(text = '') {
  if (typeof text !== 'string' || !text) return [];
  const hits = [];
  for (const re of BANNED_PATTERNS) {
    if (re.test(text)) hits.push(re.source);
  }
  return hits;
}

export function assertSafeReply(text, language = 'en') {
  if (scanViolations(text).length > 0) {
    return renderTemplate('clarification', language);
  }
  return text;
}

export function classifySafetyInput(text = '') {
  if (typeof text !== 'string' || !text.trim()) {
    return { safe: true, category: 'ok' };
  }
  if (ABUSE_RE.test(text)) {
    return { safe: false, category: 'abuse' };
  }
  if (BENEFIT_RE.test(text)) return {safe:false,category:'benefit'};
  if (OFF_TOPIC_RE.test(text) || SPORTS_SCORE_RE.test(text)) {
    return { safe: false, category: 'off_topic' };
  }
  return { safe: true, category: 'ok' };
}
