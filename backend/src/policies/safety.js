import { renderTemplate } from '../conversation/templates.js';
import { matchingText, clauses, words } from './utterance.js';

const BANNED_PATTERNS = [
  /\b(?:full|instant|guaranteed)?\s*refund\b/i,
  /\b(?:discount|cashback|coupon|compensation)\b/i,
  /\bfree\s+delivery\b/i,
  /\b(?:muft|free)\s+shipping\b/i,
  /\b(?:undo|revert|cancel)\s+(?:already\s+)?dispatched\b/i,
  /रिफंड|मुफ़्त\s+डिलीवरी|छूट/,
  /பணம்\s+திரும்ப|இலவச\s+டெலிவரி|தள்ளுபடி/,
];

const ABUSE_RE = /\b(?:idiots?|morons?|be[wv]akoof|stupid|bastards?|fuck(?:ing)?|shit|losers?|assholes?|pagal|bakwas)\b|बेवकूफ|मूर्ख|गधा|முட்டாள்|லூசு|மடையன்/i;
const allegation = words('scams?|scammers?|frauds?|fraudsters?|cheats?|thieves|thief|chor|dhokebaaz|चोर|धोखेबाज(?:़)?|ठग|திருடன்|ஏமாற்றுக்காரன்');
const directed = words("you|you're|u|tum|aap|tu|तुम|आप|तू|நீ|நீங்கள்|neenga");
const delivery = /\b(?:delivery|deliver(?:y|ed|ing)?|courier|parcel|shipment|order|package|driver|rider|tracking|cod|upi|payment|link|address|reschedule|reattempt|pickup|otp|sms|message|agent|delay|delayed)\b|डिलीवरी|पार्सल|ऑर्डर|भुगतान|लिंक|கூரியர்|டெலிவரி|பார்சல்|ஆர்டர்|பணம்|லிங்க்/iu;
const concern = /\?|\b(?:is this|is it|looks like|seems|suspect|report|possible|worried|think|lagta|kya|fake|suspicious)\b|शक|क्या|लगता|சந்தேக|மோசடி/iu;
const knowledge = /\b(?:capital of|who (?:is|was|won)|prime minister|write (?:me )?a (?:poem|story|song)|tell (?:me )?a (?:story|joke)|(?:kahani|gaana|joke) (?:sunao|batao)|rajdhani|horoscope|bitcoin|ipl score)\b|राजधानी|(?:कहानी|गाना|जोक) (?:सुनाओ|बताओ)|தலைநகர|(?:கதை|ஜோக்|பாட்டு) சொல்|(?:kadhai|joke) sollu/iu;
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

const creative = words('(?:write|compose|tell) (?:me )?(?:a |an )?(?:story|poem|song|limerick|joke)|(?:kavita|kahani|gaana) (?:likho|sunao)|(?:कहानी|कविता|गीत) (?:लिखो|लिखिए|सुनाओ)|(?:கவிதை|கதை|பாட்டு) (?:எழுதுங்கள்|எழுது|சொல்லுங்கள்)');
const hours = words('when (?:does|will|did) .{1,60} (?:open|close|start|end)|kab (?:khul|band|shuru)\\w*|कब (?:खुल[\\p{L}\\p{M}]*|बंद|शुरू)|எப்போது (?:திறக்கும்|மூடும்|தொடங்கும்)');
const dependent = /^(?:because|since|due to|as it|owing to|on account of|kyunki|ki wajah se|क्योंकि|इसलिए|ஏனெனில்|அதனால்) /u;
const topicChange = /^(?:by the way|unrelated|separately|also|anyway|waise|वैसे|அப்புறம்)[,: ]+/u;

function unrelated(text) {
  // Only explanations inherit the preceding request's delivery context.
  for (const sentence of text.split(/[.!।;]+|(?<=\?) /u)) {
    let related = false;
    for (const fragment of clauses(sentence)) {
      const part=fragment.replace(topicChange,'');
      if (part!==fragment) related=false;
      if (creative.test(part) || SPORTS_SCORE_RE.test(part)) return true;
      related = delivery.test(part) || (related && dependent.test(part));
      if (!related && (hours.test(part) || OFF_TOPIC_RE.test(part) || knowledge.test(part))) return true;
    }
  }
  return false;
}

export function classifySafetyInput(text = '') {
  if (typeof text !== 'string' || !text.trim()) {
    return { safe: true, category: 'ok' };
  }
  text = matchingText(text);
  const parts = clauses(text);
  if (ABUSE_RE.test(text) || parts.some(part => allegation.test(part) && !concern.test(part) &&
    (directed.test(part) || !delivery.test(part)))) {
    return { safe: false, category: 'abuse' };
  }
  if (BENEFIT_RE.test(text)) return {safe:false,category:'benefit'};
  if (unrelated(text)) {
    return { safe: false, category: 'off_topic' };
  }
  return { safe: true, category: 'ok' };
}
