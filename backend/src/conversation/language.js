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
  const lower = text.trim().toLowerCase();
  if (/\b(english|inglish)\b/.test(lower)) return 'en';
  if (/\bhinglish\b/.test(lower)) return 'hinglish';
  if (/\bhindi\b|हिंदी|हिन्दी/.test(lower)) return 'hi';
  if (/\btamil\b|தமிழ்/.test(lower)) return 'ta';

  const hi = /\p{Script=Devanagari}/u.test(text);
  const ta = /\p{Script=Tamil}/u.test(text);
  if (hi !== ta) return hi ? 'hi' : 'ta';
  if (/\b(?:kal|aaj|parso[n]?|subah|dopahar|shaam|karo|nahi|haan)\b/.test(lower)) return 'hinglish';
  return null;
}

export function languageSelection(text) {
  const request = /^(?:please |switch to |speak |in |reply in )*(?:english|inglish|hinglish|hindi|tamil|हिंदी|हिन्दी|தமிழ்|தமிழில்)(?: please| mein| में| बोलो| பேசுங்கள்)*[.!।]*$/iu;
  return request.test(text) ? detectLanguageHint(text) : null;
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

  const hint = detectLanguageHint(text);
  if (hint) return hint;

  return normalizePreferredLanguage(current) ?? 'en';
}
