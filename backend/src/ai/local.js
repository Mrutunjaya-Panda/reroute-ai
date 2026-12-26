import { languageSelection } from '../conversation/language.js';
import { isStopCommand } from '../policies/stop.js';

const affirmative = '(?:yes|y|confirm|ok|okay|haan|ha|theek hai|हाँ|हां|சரி|ஆம்)';
const YES_RE = new RegExp(`^${affirmative}[.!।]*$`, 'iu');
const prefix = new RegExp(`^${affirmative}[\\s,!.-]+`, 'iu');
export const explicitConsent = text => typeof text === 'string' && YES_RE.test(text.trim());
export const afterAffirmative = text => text.trim().replace(prefix,'');
const words = pattern => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${pattern})(?![\\p{L}\\p{M}\\p{N}])`, 'iu');
const negation = words("no|not|never|don't|don’t|do not|nahi[n]?|mat|नहीं|नही|मत|வேண்டாம்|இல்லை");
const correction = words('change|correct|badlo|बदलो|बदलें|மாற்று|மாற்றவும்');
const cancel = /^(?:please )?(?:cancel (?:my |the |this )?(?:order|delivery|it)|(?:order|ऑर्डर) (?:cancel|रद्द|कैंसिल) (?:kar do|karo|कर दो|करो|करें)|(?:ஆர்டர்|ஆர்டரை) ரத்து (?:செய்|செய்யவும்|செய்யுங்கள்|பண்ணுங்க))(?: please)?[.!।]*$/iu;
const prepaid = words('prepaid|pay online|online payment|payment link|online pay|ऑनलाइन भुगतान|प्रीपेड|पेमेंट लिंक|ஆன்லைன்|முன்பணம்');
const OPTION_RE = /^([1-9])$/;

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
  if (cancel.test(trimmed)) return local('CANCEL_ORDER');
  if (negation.test(trimmed) || /^(?:n|cancel)[.!]*$/i.test(trimmed)) {
    if (reason === 'CUSTOMER_REFUSED') return local('AMBIGUOUS_REFUSAL');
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

  const lower = trimmed.toLowerCase();
  const slot = words('morning|subah|सुबह|காலை').test(lower) ? 'morning'
    : words('afternoon|dopahar|दोपहर|மதியம்').test(lower) ? 'afternoon'
      : words('evening|shaam|शाम|மாலை').test(lower) ? 'evening'
        : undefined;
  const dateToken = words('today|aaj|आज|இன்று').test(lower) ? 'today'
    : words('tomorrow|kal|कल|நாளை').test(lower) ? 'tomorrow'
      : /\bday after tomorrow\b|\bparso\b/.test(lower) ? 'day after tomorrow'
        : undefined;

  if (dateToken || slot) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'RESCHEDULE', dateToken, slot },
    };
  }

  if (correction.test(trimmed)) return local('REJECT_OR_CORRECT');
  return { handled: false, route: 'local', decision: null };
}
