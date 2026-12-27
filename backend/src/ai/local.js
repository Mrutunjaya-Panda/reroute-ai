import { languageSelection } from '../conversation/language.js';
import { isStopCommand } from '../policies/stop.js';

const affirmative = '(?:yes|y|confirm|ok|okay|haan|ha|theek hai|हाँ|हां|சரி|ஆம்)';
// Accept a complete polite affirmation, never a prefix before an edit or condition.
const confirmations = [
  affirmative,
  '(?:yes|ok|okay),? +please',
  '(?:(?:yes|ok|okay),? +)?(?:i confirm|confirmed|(?:please )?(?:go ahead|proceed|confirm(?: it)?|do it))',
  '(?:haan|ha|ji haan|theek hai)(?:,? +(?:ji|(?:please )?(?:confirm )?(?:kar do|karo|kar dijiye)))?',
  '(?:हाँ|हां|जी हाँ|जी हां|ठीक है)(?:,? +(?:जी|(?:कृपया )?(?:पुष्टि|कन्फर्म|कंफर्म) (?:करें|कर दो|कर दें|कर दीजिए)))?',
  '(?:ஆம்|ஆமாம்|சரி)(?:,? +(?:தயவு செய்து )?(?:உறுதி செய்யுங்கள்|உறுதிப்படுத்துங்கள்|செய்யுங்கள்|செய்யவும்))?',
];
const YES_RE = new RegExp(`^(?:${confirmations.join('|')})[.!।]*$`, 'iu');
const prefix = new RegExp(`^${affirmative}[\\s,!.-]+`, 'iu');
export const explicitConsent = text => typeof text === 'string' && YES_RE.test(text.trim());
export const afterAffirmative = text => text.trim().replace(prefix,'');
const words = pattern => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${pattern})(?![\\p{L}\\p{M}\\p{N}])`, 'iu');
const negation = words("no|not|never|don't|don’t|do not|nahi[n]?|mat|नहीं|नही|मत|வேண்டாம்|இல்லை");
const correction = words('change|correct|badlo|बदलो|बदलें|மாற்று|மாற்றவும்');
const cancel = /^(?:please )?(?:cancel (?:my |the |this )?(?:order|delivery|it)|(?:order|ऑर्डर) (?:cancel|रद्द|कैंसिल) (?:kar do|karo|कर दो|करो|करें)|(?:ஆர்டர்|ஆர்டரை) ரத்து (?:செய்|செய்யவும்|செய்யுங்கள்|பண்ணுங்க))(?: please)?[.!।]*$/iu;
const prepaid = words('prepaid|pay online|online payment|payment link|online pay|ऑनलाइन भुगतान|प्रीपेड|पेमेंट लिंक|ஆன்லைன்|முன்பணம்');
const paymentClaim = words('paid|already|payment done|kar diya|भुगतान कर दिया|कर दिया|செலுத்திவிட்டேன்|ஏற்கனவே');
const refuseOrder = /^(?:i (?:refuse|do not want|don’t want|don\x27t want) (?:this |the |my )?(?:order|delivery|parcel)|(?:mujhe )?order nahi chahiye|(?:मुझे )?ऑर्डर नहीं चाहिए|ஆர்டர் வேண்டாம்)[.!।]*$/iu;
const OPTION_RE = /^([1-9])$/;

const days = [
  [words('day[ -]+after[ -]+tomorrow|in two days|parson?|परसों|परसो|நாளை\\s*மறுநாள்'), 'day after tomorrow'],
  [words('yesterday|next week|sunday|बीता कल|நேற்று|ஞாயிறு|\\d+ days?'), null],
  [words('today|aaj|आज|இன்று|இன்றைக்கு'), 'today'],
  [words('tomorrow|tmrw|kal|कल|நாளை|நாளைக்கு'), 'tomorrow'],
];
const slots = [
  [words('morning|subah|सुबह|காலை|காலையில்'), 'morning'],
  [words('afternoon|dopahar|dupehar|दोपहर|மதியம்|மதியத்தில்'), 'afternoon'],
  [words('evening|shaam|sham|शाम|மாலை|மாலையில்'), 'evening'],
  [words('night|midnight|noon|raat|रात|இரவு|\\d+(:\\d+)?\\s*(am|pm)'), null],
];

// Undefined means absent (keep a compatible draft); null explicitly clears it.
function component(text, patterns, values = new Set()) {
  for (const [pattern,value] of patterns) {
    if (pattern.test(text)) {
      values.add(value);
      text = text.replace(new RegExp(pattern,'giu'),' ');
    }
  }
  return values.size > 1 ? null : values.values().next().value;
}

function scheduleFields(text) {
  const dates = new Set(text.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? []);
  const dateToken = component(text,days,dates);
  const slot = component(text,slots);
  if (dateToken === undefined && slot === undefined) return null;
  return {dateToken,slot};
}

export function interpretLocal({ text = '', reason } = {}) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) return { handled: false, route: 'local', decision: null };

  if (isStopCommand(afterAffirmative(trimmed))) {
    return { handled: true, route: 'local', decision: { intent: 'OPT_OUT' } };
  }
  if (YES_RE.test(trimmed)) {
    return { handled: true, route: 'local', decision: { intent: 'CONFIRM', confirmation: true } };
  }
  const local = intent => ({handled:true, route:'local', decision:{intent}});
  if (cancel.test(trimmed) || refuseOrder.test(trimmed)) return local('CANCEL_ORDER');
  if (reason === 'COD_NOT_READY' && paymentClaim.test(trimmed)) return local('REJECT_OR_CORRECT');
  const fields = scheduleFields(trimmed);
  if (negation.test(trimmed) || /^(?:n|cancel)[.!]*$/i.test(trimmed)) {
    if (reason === 'CUSTOMER_REFUSED') return local('AMBIGUOUS_REFUSAL');
    if (fields) {
      for (const key of Object.keys(fields)) if (fields[key] !== undefined) fields[key] = null;
      return {handled:true,route:'local',decision:{intent:'RESCHEDULE',...fields}};
    }
    return { handled: true, route: 'local', decision: { intent: 'REJECT_OR_CORRECT', confirmation: false } };
  }
  if (reason === 'COD_NOT_READY' && prepaid.test(trimmed)) return local('PREPAID');

  const optMatch = OPTION_RE.exec(trimmed);
  if (optMatch) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'SELECT_OPTION', selectedOption: Number(optMatch[1]) },
    };
  }

  const langHint = languageSelection(trimmed);
  if (langHint) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'SWITCH_LANGUAGE', language: langHint },
    };
  }

  if (fields) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'RESCHEDULE', ...fields },
    };
  }

  if (correction.test(trimmed)) return local('REJECT_OR_CORRECT');
  return { handled: false, route: 'local', decision: null };
}
