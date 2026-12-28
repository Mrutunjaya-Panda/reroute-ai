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
const before = /^(?:(?:can|could|would) you |क्या आप |आप )?(?:please |कृपया )?(?:switch to |(?:speak|reply|respond|talk|continue)(?: in)? |in )?$/u;
const after = /^(?: me| mein| में| la)?(?: bolo| boliye| (?:baat|reply) (?:karo|kijiye|kar sakte ho)| बोलो| बोलिए| बात कर(?:ें|ो)| बोल सकते हैं| பேசுங்கள்| பேசுங்க| பேச முடியுமா| pesunga)?(?: please)?$/u;

function requestedLanguage(view, standalone) {
  const choices = new Set();
  const rejected = new Set();
  for (const part of view.split(/[,;:.!।]+| (?:but|lekin|लेकिन|ஆனால்) /u)) {
    const phrase = part.trim().replace(/\?$/u, '');
    if (!phrase) continue;
    let recognized = false;
    for (const [language, name] of targets) {
      const match = name.exec(phrase);
      if (!match) continue;
      const left = phrase.slice(0, match.index);
      const right = phrase.slice(match.index + match[0].length);
      if (before.test(left) && after.test(right)) choices.add(language);
      else if ((left === 'not ' && !right) || (!left && /^ (?:nahi|nahin|नहीं|வேண்டாம்)$/u.test(right))) rejected.add(language);
      else continue;
      recognized = true;
    }
    if (standalone && !recognized) return null;
  }
  const [choice] = choices;
  return choices.size === 1 && !rejected.has(choice) ? choice : null;
}

export function languageSelection(text) {
  return requestedLanguage(directText(text), true);
}

export function selectInitialLanguage({ preferred, text } = {}) {
  const norm = normalizePreferredLanguage(preferred);
  if (norm) return { language: norm, requiresChoice: false };

  const hint = detectLanguageHint(text);
  if (hint) return { language: hint, requiresChoice: false };

  return { language: 'en', requiresChoice: true };
}

export function switchLanguage({ current = 'en', text, explicit } = {}) {
  const exp = normalizePreferredLanguage(explicit);
  if (exp) return exp;

  // A choice can accompany an edit. Keep the full turn for intent parsing.
  const view = directText(text);
  const choice = requestedLanguage(view, false);
  if (choice) return choice;
  // One acknowledgement or a language name inside an address is not a switch.
  if (targets.some(([, name]) => name.test(view)) || view.includes('quoted') ||
      /^(?:haan(?: ji)?|theek hai|ji|हाँ|हां|जी|ठीक है|ஆம்|சரி|ஆமாம்)[.!।?]*$/u.test(view)) {
    return normalizePreferredLanguage(current) ?? 'en';
  }
  const hint = detectLanguageHint(view.replace(/^(?:हाँ|हां|जी|ठीक है|ஆம்|சரி|ஆமாம்)\s*[,;:]\s*/u, ''));
  if (hint) return hint;

  return normalizePreferredLanguage(current) ?? 'en';
}
