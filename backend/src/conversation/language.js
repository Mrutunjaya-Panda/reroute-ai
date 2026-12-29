import { directText, matchingText, words } from '../policies/utterance.js';

export const SUPPORTED_LANGUAGES = Object.freeze(['en', 'hinglish', 'hi', 'ta']);

const ALIASES = new Map([
  ['en', 'en'],
  ['en-in', 'en'],
  ['en-us', 'en'],
  ['english', 'en'],
  ['hinglish', 'hinglish'],
  ['hi', 'hi'],
  ['hi-in', 'hi'],
  ['hindi', 'hi'],
  ['ta', 'ta'],
  ['ta-in', 'ta'],
  ['tamil', 'ta'],
]);

export function normalizePreferredLanguage(value) {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  if (!key) return null;
  return ALIASES.get(key) ?? null;
}

export function needsLanguageChoice(preferred) {
  return normalizePreferredLanguage(preferred) === null;
}

export function detectScript(text) {
  if (typeof text !== 'string' || !text.trim()) return 'none';
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const hasLatin = /[a-zA-Z]/.test(text);

  const count = (hasDevanagari ? 1 : 0) + (hasTamil ? 1 : 0) + (hasLatin ? 1 : 0);
  if (count === 0) return 'none';
  if (count > 1) return 'mixed';
  if (hasDevanagari) return 'hi';
  if (hasTamil) return 'ta';
  return 'latin';
}

export function detectLanguageHint(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const lower = matchingText(text);
  if (/\b(english|inglish)\b/.test(lower)) return 'en';
  if (/\bhinglish\b/.test(lower)) return 'hinglish';
  if (/\bhindi\b|हिंदी|हिन्दी/.test(lower)) return 'hi';
  if (/\b(?:tamil|tamizh)\b|தமிழ்|தமிழில்/.test(lower)) return 'ta';

  const hi = /\p{Script=Devanagari}/u.test(text);
  const ta = /\p{Script=Tamil}/u.test(text);
  if (hi !== ta) return hi ? 'hi' : 'ta';
  if (/\b(?:naalai|naalaiku|pannunga|anuppunga|vendam|thiruppi|vanakkam)\b/.test(lower)) return 'ta';
  if (/\b(?:kal|aaj|parso[n]?|subah|dopahar|shaam|karo|nahi|haan|bhejo|chahiye|mujhe|dijiye)\b/.test(lower)) return 'hinglish';
  return null;
}

const targets = [
  ['en', words('english|inglish|अंग्रेज़?ी|ஆங்கிலம்|ஆங்கிலத்தில்')],
  ['hinglish', words('hinglish|हिंग्लिश')],
  ['hi', words('hindi|हिंदी|हिन्दी|இந்தி|இந்தியில்')],
  ['ta', words('tamil|tamizh|तमिल|தமிழ்|தமிழில்')],
];
const before = /^(?:(?:can|could|would|will) you |क्या आप |आप )?(?:please |kindly |कृपया |தயவுசெய்து )?(?:(?:i (?:would )?prefer|i'd prefer|i want|use|switch to|change to|mujhe|मुझे|எனக்கு) |(?:speak|reply|respond|answer|chat|talk|continue|write)(?: to me)?(?: in)? |in )?$/u;
const after = /^(?: me| mein| में| la)?(?: bolo| boliye| (?:baat|reply|jawab) (?:karo|do|dijiye|kijiye|kar sakte ho)| बोलो| बोलिए| बोलें| (?:बात|जवाब|उत्तर) (?:करें|करो|कीजिए|दीजिए|दें|दो)| बोल सकते हैं| पसंद है| பேசுங்கள்| பேசுங்க| பேசவும்| பதில் (?:சொல்லுங்கள்|தாருங்கள்|கொடுங்கள்)| பேச முடியுமா| pesunga| chahiye)?(?: please| only| प्लीज)?$/u;
const boundaries = /([,;:.!।]+| (?:and|or|but|aur|lekin|और|लेकिन|ஆனால்|மற்றும்) )/iu;

// Keep the raw spans separately: matching and removing a language request
// must never lowercase or normalize an address value.
export function languageRequest(text = '') {
  const raw = typeof text === 'string' ? text : '';
  const view = directText(raw);
  const choices = new Set();
  const rejected = new Set();
  const parts = raw.split(boundaries);
  let remaining = '';
  // Don't extract a choice from inside a quote or attributed utterance.
  const reported = view.includes('quoted') || words('said|says|told|asked|bola|kaha|कहा|बोला|சொன்னார்').test(view);
  for (let i=0; i<parts.length; i+=2) {
    const phrase = matchingText(parts[i]).replace(/\?$/u, '');
    if (!phrase) continue;
    let recognized = false;
    if (!reported) for (const [language, name] of targets) {
      const match = name.exec(phrase);
      if (!match) continue;
      const left = phrase.slice(0, match.index);
      const right = phrase.slice(match.index + match[0].length);
      if (before.test(left) && after.test(right)) choices.add(language);
      else if ((/^(?:not|no|anything but) $/u.test(left) && !right) || (!left && /^ (?:nahi|nahin|नहीं|வேண்டாம்)$/u.test(right))) rejected.add(language);
      else continue;
      recognized = true;
    }
    if (!recognized) remaining += (remaining ? parts[i-1] : '') + parts[i];
  }
  const [choice] = choices;
  // Removing a switch must not turn one side of a disjunction into a command.
  const conflict = choices.size>1 || rejected.has(choice) ||
    (choices.size>0 && words('or|या|ya|அல்லது').test(view));
  const target = !conflict && choice || null;
  return {target, conflict, rejected, remaining:target ? remaining.trim() : raw,
    mentioned:targets.some(([, name])=>name.test(view)) || view.includes('quoted')};
}

export function languageSelection(text) {
  const {target,remaining}=languageRequest(text);
  return remaining ? null : target;
}

export function selectInitialLanguage({ preferred, text } = {}) {
  const request = languageRequest(text);
  if (request.target) return {language:request.target,requiresChoice:false};
  const norm = normalizePreferredLanguage(preferred);
  if (norm) return { language: norm, requiresChoice: false };

  const hint = !request.mentioned && detectLanguageHint(text);
  if (hint) return { language: hint, requiresChoice: false };

  return { language: 'en', requiresChoice: true };
}

export function switchLanguage({ current = 'en', text, explicit, request=languageRequest(text), allowHint=true } = {}) {
  const exp = normalizePreferredLanguage(explicit);
  if (exp) return exp;

  // A choice can accompany an edit. Keep the full turn for intent parsing.
  const view = directText(text);
  if (request.target) return request.target;
  // One acknowledgement or a language name inside an address is not a switch.
  if (!allowHint || request.mentioned ||
      /^(?:haan(?: ji)?|theek hai|ji|हाँ|हां|जी|ठीक है|ஆம்|சரி|ஆமாம்)[.!।?]*$/u.test(view)) {
    return normalizePreferredLanguage(current) ?? 'en';
  }
  const hint = detectLanguageHint(view.replace(/^(?:हाँ|हां|जी|ठीक है|ஆம்|சரி|ஆமாம்)\s*[,;:]\s*/u, ''));
  if (hint) return hint;

  return normalizePreferredLanguage(current) ?? 'en';
}
