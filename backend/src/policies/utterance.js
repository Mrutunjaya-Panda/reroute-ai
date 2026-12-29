// Matching view only: never write normalized text into customer data.
export function matchingText(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').toLowerCase().replace(/[Ａ-Ｚａ-ｚ！？。，；]/gu,
    c => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[’‘]/gu, "'").replace(/[؟⁇⁈⁉]/gu, '?')
    .replace(/[\u200b\ufeff]/gu, ' ').replace(/[\u200c\u200d]/gu, '')
    .replace(/[—–]/gu, ';').replace(/\s+/gu, ' ').trim();
}

// A punctuation break introducing reported speech is not a new instruction.
export function bindReports(text) {
  return text.replace(/(?<![\p{L}\p{M}])(says?|said|reads?|states?|wrote|asks?|told me|(?:message|sms|text|email|word|instruction) (?:is|was)|bola|kaha|कहा|बोला|சொன்னார்|சொன்னான்)\s*[:,;.!।]+\s*/gu, '$1 ');
}

// Protect contractions inside as well as outside single-quoted speech.
export function directText(value) {
  return bindReports(matchingText(value)
    .replace(/(?<=[\p{L}\p{M}])'(?=[\p{L}\p{M}])/gu, '’')
    .replace(/"[^"]*"|“[^”]*”|'[^']*'/gu, ' quoted ')
    .replace(/’/gu, "'").trim());
}

export const words = pattern => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${pattern})(?![\\p{L}\\p{M}\\p{N}])`, 'iu');

// Preserve weak links until the caller has resolved lists, modifiers and speech.
// A question mark belongs to its own request, not the following sentence.
export function linkedRequests(text) {
  return directText(text).split(/[.!।]+|(?<=\?) +/u).map(sentence => {
    const parts = sentence.trim().split(/(\s*[,;:]+\s*| (?:and|but|however|aur|lekin|magar|और|लेकिन|ஆனால்|மற்றும்) )/u);
    const spans = [];
    for (let i=0; i<parts.length; i+=2) {
      if (parts[i].trim()) spans.push({text:parts[i].trim(), link:parts[i-1]?.trim()});
    }
    return {sentence:sentence.trim(), spans};
  }).filter(group=>group.spans.length);
}

// Keep questions attached. Conditions can span these boundaries; callers must
// check those on the full turn before inferring authority from one clause.
export function clauses(text) {
  return text.split(/[,;.!।:]+|(?<=\?) | (?:and|but|however|aur|lekin|magar|और|लेकिन|ஆனால்|மற்றும்|aana) /iu)
    .map(part => part.trim()).filter(Boolean);
}

const prefix = /^(?:yes|yeah|yep|y|okay|ok|sure|fine|alright|all right|haan ji|ji haan|haan|ha|theek hai|theek|bilkul|हाँ|हां|जी हाँ|जी हां|ठीक है|ठीक|बिल्कुल|ஆமாம்|ஆம்|சரி|நிச்சயமாக|கண்டிப்பாக|aama|seri)(?:[\s,;:!।.\-]+|$)/iu;
// This is also used before address capture. Preserve original casing and marks.
export const afterAffirmative = text => text.trim().replace(prefix,'');
