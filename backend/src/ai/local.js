import { languageRequest } from '../conversation/language.js';
import { deliveryText, requestFrames } from '../policies/requestScope.js';
import { isStopCommand } from '../policies/stop.js';
import { clauses, matchingText, directText, words, afterAffirmative } from '../policies/utterance.js';
export { afterAffirmative };

// Explicit, context-free agreement turns only. Conditions, edits, questions,
// negation and stop commands are never consent.
const agreementStrong = new Set([
  'aama', 'aamam', 'seri pannunga', 'seri', 'சரிங்க', 'haanji', 'thik hai', 'aage badho',
  'कर दीजिए', 'कर दें', 'कर दो', 'करो', 'करें', 'आगे बढ़ें', 'आगे बढ़िए', 'தொடருங்கள்',
  'yes', 'yeah', 'yep', 'y', 'ok', 'okay', 'sure', 'fine', 'alright', 'all right',
  'right', 'correct', 'exactly', 'absolutely', 'definitely', 'certainly', 'of course',
  'sounds good', 'sounds fine', 'that works for me', 'that works',
  'works for me', 'that is fine', 'that is okay', 'that is good', 'that is great',
  'that sounds good', 'go ahead', 'go right ahead', 'right ahead', 'go for it',
  'proceed', 'do it', 'please do', 'please go ahead', 'please proceed', 'i confirm',
  'confirm it', 'confirm', 'confirmed',
  'haan ji', 'ji haan', 'haan', 'theek hai', 'theek', 'bilkul', 'sahi hai', 'sahi',
  'zaroor', 'chalo', 'chalega', 'kar do', 'kar dijiye', 'karo', 'kar dena',
  'हाँ', 'हां', 'जी हाँ', 'जी हां', 'ठीक है', 'ठीक', 'सही है', 'सही', 'बिल्कुल',
  'ज़रूर', 'जरूर', 'पुष्टि', 'कन्फर्म', 'कंफर्म', 'हो जाएगा',
  'ஆம்', 'ஆமாம்', 'சரி', 'நிச்சயமாக', 'கண்டிப்பாக', 'உறுதி',
  'உறுதி செய்யுங்கள்', 'உறுதிப்படுத்துங்கள்', 'அப்படியே செய்யுங்கள்',
  'அப்படியே', 'செய்யுங்கள்', 'செய்யவும்', 'செய்துவிடுங்கள்',
]);
const agreementForbidden = /[?¿]|\b(?:if|unless|only|except|but|however|although|though|maybe|perhaps|probably|might|may|later|before|after|tomorrow|today|yesterday|morning|afternoon|evening|night|change|edit|replace|update|instead|wait|hold|cancel|return|refund|stop|unsubscribe|not|no|never|don['’]?t|dont|can['’]?t|cannot|won['’]?t)\b|(?:लेकिन|पर|अगर|यदि|सिर्फ|केवल|शायद|बाद|पहले|कल|आज|सुबह|शाम|दोपहर|रात|बदल|नहीं|मत|रुको|रुकिए|वापस|रद्द|शिकायत)|(?:ஆனால்|மட்டும்|என்றால்|பிறகு|முன்|நாளை|இன்று|காலை|மாலை|மதியம்|இரவு|மாற்று|வேண்டாம்|இல்லை|நிறுத்து|ஒருவேளை)/iu;
const courtesy = ['please', 'thanks', 'thank you', 'ji', 'shukriya', 'जी', 'कृपया', 'धन्यवाद', 'தயவு செய்து', 'தயவுசெய்து', 'நன்றி'];
const agreementPieces = [...agreementStrong, ...courtesy].sort((a, b) => b.length - a.length);
const agreementRe = new RegExp(`^(?:${agreementPieces.join('|')})(?=$|[\\s,])`, 'u');

// Only consume agreement and politeness at the edges. Punctuation may
// separate those from the instruction, never join arbitrary fragments.
const assentEdge = 'yes|ok(?:ay)?|sure|absolutely|i confirm|confirmed|go ahead|haan|haanji|theek hai|bilkul|हा[ँं]|ठीक है|बिल्कुल|ஆம்|ஆமாம்|சரி|சரிங்க';
const politeEdge = [...courtesy,'kindly','dhanyavaad'];
const edge = `(?:(${assentEdge})|${politeEdge.join('|')})`;
const leadingEdge = new RegExp(`^${edge}[ ,;:!।.]+`,'u');
const trailingEdge = new RegExp(`[ ,;:!।.]+${edge}$`,'u');
const shipment = '(?:it|(?:the |this |my )?(?:parcel|order|package|shipment))';
const returnNoun = `(?:the |my |this )?(?:(?:order |parcel )?(?:return|rto|cancellation)|(?:return|cancellation) of ${shipment})`;
const complete = source => new RegExp(`^(?:${source})$`,'u');
const returnDeclaration = [
  complete(`(?:i (?:confirm|approve|authorize)|confirm) ${returnNoun}|${returnNoun} (?:confirmed|approved)`),
  /^(?:main )?(?:order |parcel )?(?:cancel(?:lation)?|return|rto|wapasi) confirm (?:karta|karti) (?:hu|hun|hoon)$/u,
  /^(?:मैं )?(?:अपने |इस )?(?:ऑर्डर |पार्सल )?(?:रद्द करने|वापस भेजने|वापसी|रद्दीकरण|रिटर्न) की पुष्टि (?:करता|करती) हू[ँं]$/u,
  /^(?:நான் )?(?:இந்த |என் )?(?:ஆர்டர் |ஆர்டரை |பார்சலை )?(?:ரத்தை|ரத்து செய்வதை|திருப்பி அனுப்புவதை|ரிட்டர்னை) (?:உறுதி செய்கிறேன்|உறுதிப்படுத்துகிறேன்)$/u,
];
const namedInstructions = [
  ['rto', complete(`(?:proceed with |go ahead with |confirm )?${returnNoun}`)],
  ['rto', complete(`(?:return ${shipment}|send ${shipment} back)(?: to (?:the )?sender)?|cancel ${shipment}`)],
  ['rto', /^(?:(?:mera |ye |is )?(?:order|parcel|package)(?: ko)? |ise )?(?:return kar|cancel kar|[wv]apa+s bhej|[wv]apa+s kar) (?:do|dena|dijiye|dijiyega)$/u],
  ['rto', /^(?:(?:order|parcel) )?(?:return|cancel) karo$/u],
  ['rto', /^(?:order )?(?:return|cancellation|rto) confirm (?:karo|kar do|kar dijiye)$/u],
  ['rto', /^(?:वापसी|रिटर्न|रद्दीकरण) की पुष्टि (?:करें|कर दें|कर दीजिए)$/u],
  ['rto', /^(?:ரிட்டர்னை|ஆர்டர் ரத்தை) உறுதி செய்ய(?:ுங்கள்|வும்)$/u],
  ['rto', /^(?:इसे |(?:मेरा |यह |इस )?(?:पार्सल|ऑर्डर)(?: को)? )?(?:वापस भेज|वापस कर|रद्द कर|कैंसल कर) (?:दें|दो|दीजिए|दीजिये)$/u],
  ['rto', /^(?:இதை |(?:இந்த |என் )?(?:ஆர்டரை|பார்சலை) )?(?:திருப்பி அனுப்ப(?:ுங்கள்|வும்)|ரத்து செய்ய(?:ுங்கள்|வும்))$/u],
  ['address', /^(?:update (?:the |my )?address|confirm (?:the )?address update)$/u],
  ['payment-mode', /^(?:switch to prepaid|confirm (?:the )?prepaid option|send (?:the )?payment link)$/u],
  ['reattempt', /^(?:(?:reschedule|reattempt) (?:it|delivery|the delivery)|confirm (?:the )?reattempt)$/u],
];

function namedApproval(text) {
  if (!text || text.length > 240) return null;
  let agreed = false;
  let action = text;
  for (let n=0; n<6; n++) {
    const match = leadingEdge.exec(action) ?? trailingEdge.exec(action);
    if (!match) break;
    agreed ||= !!match[1];
    action = match.index === 0 ? action.slice(match[0].length) : action.slice(0,match.index);
  }
  if (returnDeclaration.some(pattern=>pattern.test(action))) return 'rto';
  return agreed ? namedInstructions.find(([,pattern])=>pattern.test(action))?.[0] : null;
}

// The one-argument audit predicate checks explicit language, not permission.
// Routing always supplies a scope (null when no current review exists).
function isExplicitConsent(value, operation) {
  if (typeof value !== 'string') return false;
  let rest = matchingText(value).replace(/[.!।]+$/u, '').trim();
  const named = namedApproval(rest);
  if (named) return operation === undefined || named === operation;
  if (!rest || agreementForbidden.test(rest)) return false;
  let strong = false;
  for (let guard = 0; guard < 12; guard++) {
    rest = rest.replace(/^[\s,]+/u, '');
    if (!rest) break;
    const match = agreementRe.exec(rest);
    if (!match) return false;
    if (agreementStrong.has(match[0])) strong = true;
    rest = rest.slice(match[0].length);
  }
  return strong && rest === '';
}
export const explicitConsent = (text, scope) => isExplicitConsent(text, scope === true ? 'rto' : scope);
const negation = words("no|not|never|cannot|[a-z]+n't|dont|cant|wont|do not|nahi+n?|nhi+n?|mat|नहीं|नही|मत|வேண்டாம்|வேணாம்|இல்லை|ven[ad]+m|vendam|illa[i]?");
const correction = words('change|correct|badlo|बदलो|बदलें|மாற்று|மாற்றவும்');
const cancel = /^(?:please )?(?:cancel (?:my |the |this )?(?:order|delivery|it)|(?:order|ऑर्डर) (?:cancel|रद्द|कैंसिल) (?:kar do|karo|कर दो|करो|करें)|(?:ஆர்டர்|ஆர்டரை) ரத்து (?:செய்|செய்யவும்|செய்யுங்கள்|பண்ணுங்க))(?: please)?[.!।]*$/iu;
const refuseOrder = /^(?:i (?:refuse|do not want|don’t want|don't want) (?:this |the |my )?(?:order|delivery|parcel)|(?:mujhe )?order nahi chahiye|(?:मुझे )?ऑर्डर नहीं चाहिए|ஆர்டர் வேண்டாம்)[.!।]*$/iu;

const refusalUncertain = /\?|\b(?:maybe|perhaps|might|not sure|unsure|think|thinking|decide|later|would rather|rather|prefer|should i|shall i|do i|what if)\b|(?:शायद|सोचता|सोचती|पता नहीं|बाद में|क्या मैं)|(?:ஒருவேளை|தெரியவில்லை|யோசிக்கிறேன்|பிறகு|நான் என்ன)/iu;
// Negating delivery can be a refusal; negating a return is not.
const conditionalRefusal = /\b(?:if|unless|provided|only|until|agar|yadi|warna|jab|toh)\b|अगर|यदि|वरना|जब|तो\s|என்றால்|விட்டால்|இல்லையெனில்|மட்டும்|ஆனால்|இல்லாட்டி/iu;
const returnVerb = /\b(?:send|ship|give|bring|return|returning|refuse|decline|reject|wapas|wapis|vapas)\b|\btake\b[^.!?]{0,30}\bback\b|वापस|इनकार|मना|திருப்பி|திரும்ப/iu;
const negativeQualifier = /\b(?:not|no|never|\w+n['’]t|(?:do|does|did|wo|would|ca|could|should|must|is|are|was|were|has|have|had|ai)nt|mat|nahi+n?|nhi|na)\b|नहीं|नही|मत|(?:^|\s)न(?:\s|$)|வேண்டா|இல்லை|கூடாது|ா(?:தே|தீ|மல்)/iu;
// Only remove an explicit unwanted-item clause; keep every qualifier on the return.
const unwantedItemPrefix = new RegExp('^(?:' + [
  String.raw`i (?:do not|don['’]?t|dont) want (?:(?:this |the |my )?(?:order|parcel|shipment|package|delivery|item)|it|this)`,
  String.raw`(?:mujhe |humein? )?(?:yeh? |ise )?(?:(?:order|parcel|delivery|samaan|saaman) )?nahi+n? (?:chahiye|chaiye|lena)`,
  String.raw`(?:मुझे |हमें )?(?:यह |ये |इसे )?(?:(?:ऑर्डर|पार्सल|डिलीवरी|सामान) )?नहीं (?:चाहिए|लेना)`,
  String.raw`(?:எனக்கு |எங்களுக்கு )?(?:இந்த )?(?:பார்சல் |ஆர்டர் |இது |இதை |பொருள் )?வேண்டாம்`,
].join('|') + String.raw`)(?:\s*[,;.!।]\s*|\s+)`, 'iu');
const firmRefusal = new RegExp([
  String.raw`\b(?:send|take|ship|give|bring) (?:back|(?:(?:the|my|this|that) )?(?:it|this|that|parcel|package|order|shipment|item) back)\b`,
  String.raw`\b(?:cancel|return|refuse|decline|reject|refuse to (?:accept|take|receive)) (?:(?:this|that|the|my) )?(?:order|parcel|shipment|delivery|package|item|it|this|that)\b`,
  String.raw`\b(?:i )?(?:don['’]?t|do not|dont|no longer|won['’]?t|wont|will not|will never) (?:accept|take|want|receive|need) (?:(?:this|that|the|my) )?(?:order|parcel|shipment|delivery|package|item|it)\b`,
  String.raw`(?:रद्द|कैंसिल|कैंसल) कर (?:दें|दीजिये)(?=$|\s)`,
  String.raw`\breturn\s+to\s+sender\b`,
  String.raw`\b(?:wapas|wapis|vapas)\s+(?:bhej\s*(?:do|dena|den|na|o|dunga)?|bhejo|bhejna|karna|kar\s*(?:do|dena|o)|do|dena|chahiye)\b`,
  String.raw`\b(?:mujhe|hume|humein|ye|yeh|ise|parcel|order|delivery|shipment|saman|saaman) (?:bilkul )?(?:nahi+n?|nhi) (?:chahiye|chaiye|lunga|lungi|lena)\b`,
  String.raw`\breturn\s+(?:karna|kar\s+(?:do|dena|o|dunga)|karo)\b`,
  String.raw`(?:वापस\s*(?:भेज\s*(?:दें|दो|दीजिए|ना|ना है)?|भेजो|भेजें|भेजिए|कर\s*(?:दो|दें|दीजिए|ना|ना है)?|दें|दीजिए|चाहिए))`,
  String.raw`(?:ऑर्डर|पार्सल|डिलीवरी|सामान|यह|ये|इसे|मुझे|हमें) (?:बिल्कुल )?नहीं (?:चाहिए|लूंगा|लूँगा|लूँगी|लेना)`,
  String.raw`(?:स्वीकार नहीं करूँ?गा|लेने से इनकार|मना करता हूँ)`,
  String.raw`திருப்பி\s*(?:அனுப்ப(?:ுங்கள்|வும்|ு|ி)?|கொடு(?:ங்கள்)?|தா(?:ருங்கள்)?)`,
  String.raw`திரும்ப\s*(?:அனுப்ப(?:ுங்கள்|வும்|ு|ி)?|கொடு(?:ங்கள்)?|தா(?:ருங்கள்)?)`,
  String.raw`(?:ஆர்டர்|பார்சல்|டெலிவரி|பொருள்|இதை|இது|எனக்கு)\s*(?:வேண்டவே )?(?:வேண்டாம்|வேண்டாங்க|வேண்டியதில்லை)`,
  String.raw`(?:ஏற்க|ஒப்புக்கொள்ள|வாங்க)\s*(?:மாட்டேன்|மாட்டோம்)`,
].join('|'), 'iu');
const unpaid = /\b(?:maybe|perhaps|might|later)\b|(?:शायद|बाद में)|(?:ஒருவேளை|பிறகு)/iu;
const prepaidMention = new RegExp([
  String.raw`\b(?:link\s+to\s+pay|pay\s+karne\s+(?:ka|ke\s+liye)\s+link)\b`,
  String.raw`(?:भुगतान|पेमेंट)\s+(?:का\s+|के\s+लिए\s+)?लिंक`,
  String.raw`(?:பேமெண்ட்|பேமென்ட்|கட்டண)\s+(?:லிங்க்|இணைப்பு)`,
  String.raw`\bprepaid\b`, String.raw`\bpre[- ]?paid\b`,
  String.raw`\b(?:pay|paying)\s+(?:online|through\s+(?:the\s+)?app|via\s+(?:the\s+)?app|using\s+(?:the\s+)?upi|by\s+(?:the\s+)?upi|with\s+(?:the\s+)?upi)\b`,
  String.raw`\b(?:online|app)\s+(?:payment|pay)\b`, String.raw`\bpayment\s+(?:link|via\s+app|through\s+app|in\s+advance)\b`,
  String.raw`\b(?:upi|gpay|google\s+pay|phonepe|paytm)\b`,
  String.raw`\bpay\b[^.!?]{0,40}\bbefore\s+(?:the\s+)?delivery\b`,
  String.raw`\b(?:delivery\s+se\s+pehle|delivery\s+se\s+pahle)\b[^.!?]{0,40}\b(?:payment|paise|pay|bhugtan)\b`,
  String.raw`\b(?:online\s+payment|payment\s+online|advance\s+payment|prepaid\s+karna|payment\s+kar\s+(?:dunga|dena|dungi)|payment\s+karna\s+hai|pay\s+kar\s+(?:dunga|dena))\b`,
  String.raw`(?:ऑनलाइन(?:\s*(?:भुगतान|पेमेंट))?|प्रीपेड|पेमेंट\s+लिंक|ऑनलाइन\s+भुगतान|ऐप\s+से\s+(?:भुगतान|पेमेंट|पैसे)|अग्रिम\s+भुगतान|यूपीआई|जीपे|फोनपे|पेटीएम|डिलीवरी\s+से\s+पहले[^।.!?]{0,40}(?:भुगतान|पेमेंट|पैसे|यूपीआई|ऐप))`,
  String.raw`(?:ஆன்லைன்(?:இல்|ல்)?|ஆப்(?:\s+மூலம்)?|யுபிஐ|ஜிபே|போன்பே|பேட்மி|முன்பணம்|முன்\s+பணம்|ஆன்லைனில்|பணம்\s+செலுத்த|கட்டணம்\s+செலுத்த|டெலிவரிக்கு\s+முன்[^.!?]{0,40}(?:பணம்|செலுத்த|கட்டணம்))`,
].join('|'), 'iu');
const OPTION_RE = /^[1-9]$/;

// Scope a refusal to the requested operation. The negation in "don't want
// this parcel" expresses the refusal; "don't want to return" does not.
const refusalTopic = /\b(?:cancel(?:lation)?|return|refuse|reject|decline|wapas|wapis|vapas|vaapas|vaapis|thiruppi|tiruppi|back|rto)\b|वापस|रद्द|कैंसिल|कैंसल|திருப்பி|திரும்ப|ரத்து/iu;
const requestReturn = /\b(?:cancel (?:my |the |this )?(?:order|parcel|delivery|it)|(?:cancel|return) (?:kar ?(?:do|dena|dijiye|dijie|o)|pannu(?:nga|ngal)|pannidu(?:nga)?)|(?:wa+pa?s|va+pas|vapis|wapis) (?:bhej ?(?:do|o|dena|dijiye)|kar ?(?:do|o|dena))|(?:th?irup+pi|th?irumba) anup+pu(?:nga|ngal)|send (?:it |the parcel )?to sender)\b|(?:cancel|return|रद्द|कैंसिल|कैंसल) (?:करो|कर दो|करें|कर दीजिए|कर देना|कीजिए)|(?:cancel|return|ரத்து) (?:செய்யுங்கள்|செய்யவும்|செய்|பண்ணுங்க)/iu;
const unwanted = /\b(?:order|delivery|parcel|package|it|shipment) (?:(?:nhi|nahi+n?) (?:chahiye|chaiye|lena|lunga|lungi)|venam|vendam)$/iu;
const condition = /\b(?:in case|otherwise|as long as|assuming|suppose|agar|agr|toh|nahi to|illana|na mattum)\b|तो$|नहीं तो|னால்|ட்டால்|ந்தால்|த்தால்|றால்|ன்னா|எனில்/iu;
const uncertain = /\b(?:can i|can you|could|would|how|why|whether|what|possible|policy|kya|sakta|sakti|shayad|mudiyuma|pannalama|venuma|supposed|asked|said|requested|status)\b|क्या|कैसे|सकते|शायद|லாமா|முடியுமா|[“”"]/iu;
const competing = /\b(?:wait|hold on|actually|changed my mind|instead|keep it|deliver|redeliver|reschedule|ruk|ruko|rehne do|chahiye ab|keep the|ignore|disregard|bring it|i want it|i will accept|hold it|or|ya|illai na)\b|रुको|रहने दो|डिलीवर(?!ी)|चाहिए मुझे|या फिर|டெலிவரி செய்|நிறுத்து|அல்லது/iu;
const otherObject = words('money|refund|amount|payment|paise|paisa|cash|link|otp|call|message|email|number|address|पैसे|रकम|भुगतान|பணம்');
const actionNegated = /\b(?:cannot|cant|avoid|without|stop|prevent|reconsider|undo|withdraw|revoke|vendam|venam|pannathinga|anuppathinga)\b|மாட்ட|ா(?:தே|தீ|மல்)|வேணாம்|வேண்டாம்|கூடாது/iu;

const reportedInstruction = /\b(?:told|instructed|advised|directed|ordered|reminded|urged|asked) (?:me |us )?to\b|\b(?:says|reads|states|instructs|advises|tells me)\b/iu;
const temporaryWindow = /\b(?:now|at present|currently|abhi|filhal|temporarily|until|till|(?:this|next) (?:weekend|week|month|year)|for (?:\w+ ){0,3}(?:hours?|days?|weeks?|months?))\b|अभी|இப்போது/iu;

// Only a standalone positive preference is eligible for inference, never consent.
const returnPreference = /^i (?:would rather|(?:would )?prefer to) send (?:it|(?:this|the|my) (?:parcel|package|order)) back[.!]*$/iu;

const attributed = words('quoted|said|asked|wrote|instructed|told|mentioned|reported|suggested|bola|kaha|कहा|बोला|बताया|சொன்னார்|சொன்னாங்க');
const hypothetical = words('if|unless|provided|depending|otherwise|agar|yadi|warna|अगर|यदि|वरना|என்றால்|illana');
const negatedAlternative = /^(?:please )?(?:do not|don't|dont|no|never) (?:reschedule|redeliver|deliver|retry)(?: (?:this|it|the parcel))?$/u;
const thirdParty = words('he|she|they|the courier|the driver|usne|उसने|उन्होंने|அவர்|அவர்கள்|(?:my|our|the) (?:sister|brother|friend|mother|father|wife|husband|partner|customer|seller|agent|recipient) (?:wants?|needs?|would like|prefers?|plans?|will|can|is|has|asked|said|told|requested)');
const directTransport = /^(?:please )?(?:return (?:it|the (?:parcel|package|order))|send (?:it|the (?:parcel|package|order)) back) (?:to|with) the (?:driver|courier)(?: please)?[.!]*$/u;

const disputedOrder = /\b(?:not mine|not my|wrong (?:order|parcel|person)|never ordered|did(?: not|n't) order|mera nahi|maine nahi|not for me)\b|मेरा नहीं|मैंने नहीं|என்னுடையது இல்லை|என் ஆர்டர் இல்லை/iu;
const unrelatedChoice = /\b(?:slot|window|appointment|time|date|attempt|reattempt|retry|pickup|rescheduling|during|while|tonight|for now|at the moment)\b|समय|स्लॉट|இன்று|நேரம்/iu;
const conflictingDelivery = /\b(?:try again|send again|i (?:still )?want (?:the|my|this) (?:parcel|order|delivery)|phir se|dobara)\b|दोबारा|फिर से|மீண்டும்/iu;

function refusalIntent(text) {
  if (/\b(?:their|his|her|your|our) (?:choice|preference|wish|decision)\b|\b(?:scratch that|never mind|nevermind|withdraw|changed my mind|rehne do)\b|रहने दो|வேண்டாம் என்று/iu.test(text))return 'REJECT_OR_CORRECT';
  const parts = clauses(text).filter(part=>!negatedAlternative.test(part));
  const scoped = parts.join(', ');
  if (disputedOrder.test(text) || conflictingDelivery.test(scoped) || unrelatedChoice.test(scoped) ||
      /\b(?:did you|will you|should we|can we|do you|was told|according to|suggests|wants me to)\b|कहते|बोली|சொன்ன|என்று/iu.test(text)) return 'REJECT_OR_CORRECT';
  const requests = new Set(parts.filter(p => firmRefusal.test(p) || requestReturn.test(p) || unwanted.test(p)));
  if (!requests.size && !refusalTopic.test(text)) return null;
  if (!requests.size || attributed.test(directText(text)) || (thirdParty.test(text) && !directTransport.test(text)) || reportedInstruction.test(text) || conditionalRefusal.test(text) || condition.test(text) || competing.test(scoped) ||
      refusalUncertain.test(text) || uncertain.test(text) || /\b(?:aana|naal|irundha|vandha|varalana|illatti|appo|agar|to hi|shayad|assuming|depending)\b/iu.test(text)) return 'REJECT_OR_CORRECT';
  for (const part of parts) {
    const action = part.replace(unwantedItemPrefix, '');
    if (requests.has(part) && otherObject.test(part)) return 'REJECT_OR_CORRECT';
    if (refusalTopic.test(action) || returnVerb.test(action)) {
      if (negativeQualifier.test(action) || actionNegated.test(action) || negation.test(action)) return 'REJECT_OR_CORRECT';
    } else if (requests.has(part)) {
      // Temporary unavailability is not a refusal of the order itself.
      if (scheduleFields(text) || temporaryWindow.test(text) || /\b(?:cannot|unable|can['’]?t|cant|sakta|paunga)\b|सकता|सकती|முடிய/iu.test(part)) return 'REJECT_OR_CORRECT';
    } else if ((negation.test(part) || negativeQualifier.test(part)) && !scheduleFields(part) &&
        !/^no (?:more |further )?(?:delays?|attempts?|waiting)\b/iu.test(part)) {
      return 'REJECT_OR_CORRECT';
    }
  }
  return 'CANCEL_ORDER';
}

const paymentSubject = /\b(?:payment|money|paise|paisa|amount|upi|pay|bhugtan|transaction|bill)\b|पेमेंट|भुगतान|पैसे|रकम|பணம்|கட்டணம்|பேமெண்ட்/iu;
const completed = /\b(?:done|complete[d]?|successful|succeeded|sent|debited|transferred|kar (?:diya|di|chuka|chuki)|ho (?:gaya|gya|gyi|gayi)|de (?:diye|diya)|pannit+en|kattiten)\b|कर (?:दिया|दी|चुका|चुकी)|हो (?:गया|गई)|दे दि(?:ये|ए)|भेज दिए|सफल|செலுத்தி(?:விட்டேன்|யாச்சு)|கட்டிவிட்டேன்|செய்துவிட்டேன்/iu;
const paid = /(?<!pre[ -])\b(?:paid|settled|payed)\b|செலுத்திவிட்டேன்|கட்டிவிட்டேன்/iu;
const unpaidOrNoCash = /\b(?:no cash|(?:do not|don't|dont) have (?:any )?cash|cash (?:nahi+n?|nhi|illa[i]?)|(?:not|haven't|havent) paid(?: yet)?)\b|(?:कैश|नकद) नहीं|(?:பணம்|காசு) இல்லை/iu;
const link = /\b(?:pay(?:ment)?|bhugtan|upi)(?: ka| ki)? link\b|\b(?:share|send|bhejo) (?:me )?(?:a |the )?(?:pay(?:ment)? )?link\b|\blink (?:bhej|chahiye|anupp)|लिंक (?:भेज|चाहिए)|லிங்க் அனுப்ப/iu;
const digitalMethod=words('upi|gpay|google pay|phonepe|paytm|pre[- ]?paid|online|advance payment|payment in advance|यूपीआई|जीपे|प्रीपेड|ऑनलाइन|यுபிஐ|ஆன்லைனில்|ஆன்லைன்|முன்பணம்');
const linkObject=words('link|लिंक|லிங்க்|இணைப்பு|இணைப்பை');
const sendLink=words('send|share|resend|give|provide|forward|issue|generate|text|email|bhej(?:o|na|iye|ein)?|chahiye|anuppunga|anupunga|भेजें|भेजिए|भेजिये|भेज|भेजो|चाहिए|அனுப்புங்கள்|அனுப்பவும்|அனுப்புங்க|வேண்டும்|வேணும்');
const convert=words('convert|change|switch|make|set|move|कर दो|कर दीजिए|बदल दें|बदल दो|kar do|kar dijiye|badal do|மாற்றுங்கள்|மாற்றுங்க|மாற்றவும்|maathunga');
const selectMethod=words("i(?:'d| would| will|'ll)? (?:rather |like to |want to |prefer to )?(?:select|opt for|choose|prefer|want|need|take|use|go with|go for|pay|prepay|make|like)|my (?:preference|choice) is|works for me|is fine|kar(?:ung[ai]| dung[ai]|na hai)|chahiye|chun(?:ta|ti) hu+n?|चुन(?:ता|ती|ूँगा|ूंगा|ूँगी|ूंगी)|कर(?:ू[ंँ]ग[ाी]| दू[ंँ]ग[ाी]|ना है)|चाहिए|पसंद है|वेण्डुम|வேண்டும்|வேணும்|செலுத்த(?:ுகிறேன்|ுவேன்)|கட்டுவேன்|தேர்வு செய்கிறேன்|pan+nuven|kattuven|venum");
const uncertainPayment=words('available|availability|possible|allowed|valid|expires?|expiry|expired|pending|failure|unsuccessful|failed|did|can i|could i|should i|may i|might|consider|thinking|wondering|already|used|received|balance|limit|fees?|charges?|cost|problems?|trouble|unable|unable to|instead of|rather than|cancel|cancelled|keep cod|revert|still|unsure|maybe|pata nahi|sakta hu|sakti hu|हो गया|हो गई|मिला|समाप्त|असफल|हो सकता|முடியாது|முடிந்தது|தோல்வி|கிடைக்குமா');
const paymentOption = /^(?:pre[- ]?paid|online payment|payment link|upi link|[ऑआ]नलाइन (?:भुगतान|पेमेंट)|प्रीपेड|ஆன்லைன்(?: பணம்)?)[.!।]*$/u;
const method = '(?:upi|gpay|google pay|phonepe|paytm|pre[- ]?paid|online payment)';
const explicitChoice = new RegExp(`^(?:(?:yes[, ]+|please |i(?: will|'ll) use )${method}|${method}(?: only| please| is fine| works for me))[.!]*$`,'u');
const paymentCommitment = words('(?:payment|pay|bhugtan) kar (?:dunga|dungi)|(?:भुगतान|पेमेंट) कर (?:सकता|सकती) (?:हूँ|हूं)');
const informational = words('what|why|when|where|which|how|meaning|status|received|expired|says|क्या है|कब|என்ன|எப்போது|kya hai');
const alternatives = words('or|either|ya|या|அல்லது');
const reversal = /^(?:(?:actually|sorry|wait) )?(?:no(?: wait| thanks)?|wait|never ?mind|not sure|hold on|forget it|changed my mind|i changed my mind|maybe|nahi+n?|नहीं|வேண்டாம்)[.!।]*$/iu;
// Capability is interest only when the customer is the payer and the
// method is the complement of the payment verb, not a service inquiry.
const advanceTarget = 'before (?:the |my )?(?:delivery|(?:order|parcel|package) arrives)';
const payTarget = `(?:online|in advance|${advanceTarget}|(?:by|with|via|through|using) (?:the )?(?:${method}|app))`;
// A purchase complement can intervene before the method. Keep it closed:
// paying for another person or an unrelated service isn't a COD choice.
const purchase = 'for (?:this|it|(?:this|the|my) (?:order|parcel|shipment|delivery))';
const payAct = `(?:pay(?: (?:${purchase}|(?:the |my )?(?:full )?(?:amount|balance|bill)))?|make (?:a |the )?payment)`;
const payPredicate = new RegExp(`^(?:${payAct} (?:now )?${payTarget}|prepay|make an online payment)(?: now| please| instead| ${advanceTarget})?[?.!]*$`,'u');
const payerModal = /^(?:(?:can|could|may) i|i can) (?:please )?/u;
const willing = /^(?:(?:yes|ok|okay|please|sure) )?(?:(?:i |i'm )?(?:will|can|want to|would like to|prefer to|ready to|happy to|going to)|i'll|i'd like to|let me) /u;
const acceptance = new RegExp(`^${method} (?:would be |is )?(?:fine|ok|okay|good|great)(?: for me)?[.!]*$`,'u');
const payerQuestions = [
  /^(?:kya )?(?:main |mai )?(?:online|upi|gpay)(?: se)? (?:abhi )?(?:(?:pay|payment|bhugtan) )?kar sakt[ai] hu+n?(?: kya)?[?.!]*$/u,
  /^(?:क्या )?(?:मैं )?(?:ऑनलाइन|यूपीआई|जीपे)(?: से)? (?:अभी )?(?:(?:पेमेंट|भुगतान) )?कर सकत[ाी] हू[ँं]?(?: क्या)?[?.!।]*$/u,
  /^(?:நான் )?(?:ஆன்லைனில்|ஆன்லைன்|யுபிஐ மூலம்) (?:இப்போது )?(?:(?:பணம்|கட்டணம்) )?(?:செலுத்த|கட்ட)(?:லாமா| முடியுமா)[?.!]*$/u,
];
const payerQuestion = p => (payerModal.test(p) && payPredicate.test(p.replace(payerModal,''))) || payerQuestions.some(re=>re.test(p));
// Possession is neither a payment claim nor evidence of a request. Only
// another clause can supply that evidence; keep all other uncertainty.
const methodAccess = /^(?:i (?:already )?(?:use|have) (?:upi|gpay|phonepe|paytm)|(?:already )?(?:upi|gpay|phonepe|paytm) (?:already )?hai)[.!]*$/u;
const localChoice = [
  /^(?:yes |please |ok )?(?:i )?(?:want|need|prefer|choose|opt for|select|would like|go with|will take) (?:the )?(?:prepaid|online payment|upi|gpay)(?: option| method| mode| please)?[.!]*$/u,
  /^(?:naan )?(?:online|upi|gpay)(?: la| la dhaan| moolama)? (?:pay |payment |panam )?(?:pan+u?ren|pan+iduren|pan+uven|katturen|kattuven|venum|pannunga)[.!]*$/u,
  /^(?:(?:yes|ok|okay|sure|please|haan|han|ji) )?(?:prepaid|upi|online payment|gpay)(?: (?:is )?(?:ok|okay|fine|good|works|works for me|please|pls|only|chalega|theek hai|kar do|kardo|kar dena))[.!]*$/u,
  /^(?:main |mai )?(?:(?:payment|pay|paise) )?(?:online|upi|gpay)(?: se)? (?:hi )?(?:abhi )?(?:(?:payment|pay|paise) )?(?:kar|de) ?(?:det[ai] hu+n?|d[eu]ng[ai]|lung[ai]|na chaht[ai] hu+n?)[.!]*$/u,
  /^(?:मैं )?(?:(?:पैसे|भुगतान|पेमेंट) )?(?:ऑनलाइन|यूपीआई|जीपे)(?: से)? (?:ही )?(?:अभी )?(?:(?:पैसे|भुगतान|पेमेंट) )?(?:कर|दे) ?(?:देत[ाी] हू[ँं]?|द[ेू][ंँ]?ग[ाी]|लू[ँं]ग[ाी]|ना चाहत[ाी] हू[ँं]?)[.!।]*$/u,
  /^(?:நான் |எனக்கு )?(?:பணம் )?(?:ஆன்லைனில்|ஆன்லைன்|யுபிஐ|முன்பணம்)(?: மூலம்| தான்)? (?:பணம் )?(?:கட்டுறேன்|கட்டுகிறேன்|செலுத்துகிறேன்|செலுத்துவேன்|செலுத்த விரும்புகிறேன்|செலுத்த வேண்டும்|செய்கிறேன்|பண்ணுகிறேன்|பண்றேன்|சரி|வேண்டும்|வேணும்)[.!]*$/u,
  /^(?:main |mai |mujhe )?(?:abhi )?(?:online|upi|gpay|prepaid)(?: se| hi)? (?:abhi )?(?:(?:pay|payment|bhugtan) )?(?:kar(?:ung[ai]| d[eu]ng[ai]|na hai| do| dijiye)|chahiye|theek hai)(?: please| ji)?[.!]*$/u,
  /^(?:मैं |मुझे )?(?:अभी )?(?:ऑनलाइन|यूपीआई|जीपे|प्रीपेड)(?: से| ही)? (?:अभी )?(?:(?:भुगतान|पेमेंट) )?(?:कर(?:ू[ंँ]ग[ाी]| द[ेू][ंँ]?ग[ाी]|ना है| दीजिए)|चाहिए|ठीक है)[.!।]*$/u,
  /^(?:நான் |எனக்கு )?(?:இப்போது )?(?:ஆன்லைனில்|ஆன்லைன்|யுபிஐ|முன்பணம்)(?: மூலம்| தான்)? (?:இப்போது )?(?:(?:பணம்|கட்டணம்) )?(?:செலுத்த|கட்ட|செய்)(?:ுவேன்|வேன்|ு?கிறேன்| வேண்டும்|ணும்)[.!]*$/u,
];
const particles = words('aaj|abhi|hi|ji|आज|अभी|ही|जी|இன்றே|இப்போ|இப்போது|தான்');
const connectors = words('main|mai|se|kar|मैं|से|कर|நான்|மூலம்');
const chooseTarget = new RegExp(`^(?:do|use|go with|switch to) (?:the )?${method}(?: option)?(?: now| please)?[.!]*$`,'u');
const fusedFuture = words('kar ?(?:d[eu]ng[ai]|ung[ai])|कर ?(?:द[ेू][ँं]?ग[ाी]|ू[ँं]ग[ाी])|கட்டுறேன்|கட்டுவேன்|செலுத்துவேன்');
function boundChoice(p) {
  if (payerQuestion(p) || acceptance.test(p) || explicitChoice.test(p)) return true;
  if (willing.test(p)) {
    const predicate = p.replace(willing,'');
    if (payPredicate.test(predicate) || chooseTarget.test(predicate)) return true;
  }
  const core = p.split(' ').filter(token=>!particles.test(token)).join(' ');
  if (digitalMethod.test(core) && fusedFuture.test(core) && paymentSubject.test(core) &&
      core.split(' ').every(token=>digitalMethod.test(token) || paymentSubject.test(token) || fusedFuture.test(token) ||
        connectors.test(token))) return true;
  return localChoice.some(re=>re.test(core));
}
const mixedLinkRequest = words('bhej ?do|bhej ?dena|भेज ?दो|भेज ?दीजिए|அனுப்புங்க');
const paymentLink = words('(?:pay(?:ment)?|upi|bhugtan|भुगतान|पेमेंट|यूपीआई|பணம்)(?: ka| ki| का| की)? (?:link|लिंक|லிங்க்|இணைப்பு)');
const otherTarget = words('pay (?:in )?cash|when (?:it|the parcel|the order) arrives|at delivery|on delivery|after delivery|at the door');
function paymentEvidence(p) {
  const frame=requestFrames(p)[0];
  if(!frame || frame.speaker!=='customer' || frame.conditional || frame.negative || methodAccess.test(p)) return false;
  const question=frame.question || words('kya|क्या').test(p);
  const directed=frame.directed || words('can you|could you|would you|will you|aap|आप|bhejoge|भेजेंगे|அனுப்ப முடியுமா|அனுப்புவீர்களா|அனுப்புங்க|भेज दीजिए|भेज सकते हैं|bhej sakte ho').test(p);
  if(boundChoice(p)) return true;
  if(question && !directed) return false;
  // Online modifying an unrelated object is not the payment complement.
  if (/\bonline (?!pay(?:ment)?\b|please\b|now\b|instead\b|before\b|link\b)[a-z]+/u.test(p) &&
      /\b(?:i |i'll |i'd |change |switch |convert )/u.test(p)) return false;
  if(words('tracking|track|location|map|discount|coupon|refund|invoice|receipt|proof|address|website|account|details|number|history|support|help|problem|issue|cash back|at delivery|on delivery|after delivery|on receipt|delivery time|upon delivery|at the door|to cod|to cash|over upi|over prepaid|over online').test(p)) return false;
  if(linkObject.test(p)) {
    if(paymentLink.test(p) && mixedLinkRequest.test(p)) return true;
    if(!paymentSubject.test(p) && !digitalMethod.test(p) && !prepaidMention.test(p) &&
       !/^(?:please |pls |can you |could you )?(?:(?:send|share|give|resend|provide|forward) (?:me )?(?:a |the )?(?:new |fresh )?link|(?:link|लिंक|லிங்க்) .+?)(?: please| pls)?\??$/u.test(p)) return false;
    return sendLink.test(p) || words('bhejoge|bhejdo|bhejiye|भेजेंगे|भेजना|அனுப்ப|அனுப்புவீர்களா').test(p) || (!question && (paymentOption.test(p) || words('want|need|would like|please|pls|வேண்டும்').test(p)));
  }
  if(question) return convert.test(p) && digitalMethod.test(p);
  if(paymentOption.test(p) || paymentCommitment.test(p)) return true;
  if(!digitalMethod.test(p) && !prepaidMention.test(p)) return false;
  if(convert.test(p) || selectMethod.test(p)) return true;
  if(/^(?:please |pls |kindly )?(?:prefer|choose|select|opt for|go with|use) (?:the )?(?:upi|prepaid|gpay|online payment)(?: option| method| please)?$/u.test(p)) return true;
  return /^(?:please |pls |yes )?(?:pay (?:online|via upi|in advance)|prepay|online payment|payment online|prepaid|upi|gpay)(?: please| pls| only| now| karna| pannunga)?$/u.test(p) && !/^(upi|gpay)$/u.test(p);
}
function codIntent(text) {
  if (/^(?:my (?:preference|choice) is|i choose) (?:the )?(?:online|prepaid) (?:option|method)[.!]*$/iu.test(text))return 'PREPAID';
  if (/\b(?:scratch that|never mind|nevermind|withdraw|rehne do|paid already|money went through|payment went through|payment has gone through)\b|रहने दो|வேண்டாம்/iu.test(text))return 'REJECT_OR_CORRECT';
  if(/\b(?:made|submitted|processed|finished) (?:my |the |a )?(?:online |upi )?payment\b/iu.test(text))return 'REJECT_OR_CORRECT';
  // Lack of cash or an unpaid balance doesn't negate a separate link request.
  // Bridge only time adjuncts bounded on both sides, never arbitrary clauses.
  const scoped = text.replace(/\s*[(,]\s*(?:after (?:lunch|work|breakfast|dinner)|once i'm back (?:at (?:my )?(?:desk|work|office)|home))\s*[),]\s*/gu,' ');
  // Keep an anchored assent + method together; a bare method is not assent.
  const parts = (explicitChoice.test(scoped) ? [scoped] : clauses(scoped))
    .map(part => part.replace(unpaidOrNoCash, '').trim());
  // A completed payment takes precedence over even an explicit link request.
  if (parts.some(p => paid.test(p) || (paymentSubject.test(p) && (completed.test(p) || /भेज दिया/u.test(p))))) return 'REJECT_OR_CORRECT';
  const requests = parts.filter(p => boundChoice(p) || prepaidMention.test(p) || link.test(p) || paymentLink.test(p) || paymentOption.test(p) || digitalMethod.test(p) || (linkObject.test(p) && sendLink.test(p)) || /आनलाइन (?:भुगतान|पेमेंट)/u.test(p));
  if (!requests.length) return null;
  // A generic link or online reference needn't be about payment at all.
  if (requests.every(p=>!boundChoice(p) && !prepaidMention.test(p) && !link.test(p) && !paymentLink.test(p) &&
      !paymentSubject.test(p) && !paymentOption.test(p) && !convert.test(p) &&
      !/^(?:please |pls )?(?:send|share|give|provide|forward|resend) (?:me )?(?:the |a )?link[.!?]*$/u.test(p))) return null;
  if (otherTarget.test(text) || attributed.test(directText(text)) || thirdParty.test(text) || reportedInstruction.test(text) || hypothetical.test(text) ||
      alternatives.test(text) || informational.test(text) || unpaid.test(text) ||
      parts.some(p=>uncertainPayment.test(p) && !payerQuestion(p) && !methodAccess.test(p)) ||
      requestFrames(text).some(f=>f.conditional || f.speaker!=='customer')) return 'REJECT_OR_CORRECT';
  if (parts.some(p=>reversal.test(p)) || requests.some(p=>negation.test(p) || /முடியாது|மாட்டேன்|அனுப்பாதீ|न भेज/iu.test(p)) ||
      parts.some(p=>words('ignore that|forget that|changed my mind|keep cash|stick with cash|stick with cod|cash instead|cod instead|i prefer cash|i choose cash|i want cash|i want cod|not sure|on second thought|not anymore|no longer|not yet').test(p)) ||
      parts.some(p=>words('cash only|prefer cash|failed|declined|unable|not now|cod only|cash on delivery only|mat bhej|anuppathinga').test(p))) return 'REJECT_OR_CORRECT';
  if (!requests.some(paymentEvidence)) return 'REJECT_OR_CORRECT';
  return 'PREPAID';
}

const MONTH_NAMES = [
  [1, ['january', 'jan', 'janvari', 'janawari', 'जनवरी', 'ஜனவரி']],
  [2, ['february', 'feb', 'farwari', 'फरवरी', 'फ़रवरी', 'பிப்ரவரி']],
  [3, ['march', 'mar', 'मार्च', 'மார்ச்']],
  [4, ['april', 'apr', 'अप्रैल', 'ஏப்ரல்']],
  [5, ['may', 'मई', 'மே']],
  [6, ['june', 'jun', 'जून', 'ஜூன்']],
  [7, ['july', 'jul', 'जुलाई', 'ஜூலை']],
  [8, ['august', 'aug', 'अगस्त', 'ஆகஸ்ட்']],
  [9, ['september', 'sept', 'sep', 'सितंबर', 'सितम्बर', 'செப்டம்பர்']],
  [10, ['october', 'oct', 'अक्टूबर', 'अक्तूबर', 'அக்டோபர்']],
  [11, ['november', 'nov', 'नवंबर', 'नवम्बर', 'நவம்பர்']],
  [12, ['december', 'dec', 'दिसंबर', 'दिसम्बर', 'டிசம்பர்']],
].map(([month, names]) => [month, new RegExp(`(?<![\\p{L}\\p{M}])(?:${names.join('|')})(?![\\p{L}\\p{M}])`, 'iu')]);
const ENGLISH_DAY_WORDS = {
  one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5,
  six: 6, sixth: 6, seven: 7, seventh: 7, eight: 8, eighth: 8, nine: 9, ninth: 9, ten: 10, tenth: 10,
  eleven: 11, eleventh: 11, twelve: 12, twelfth: 12, thirteen: 13, thirteenth: 13, fourteen: 14, fourteenth: 14,
  fifteen: 15, fifteenth: 15, sixteen: 16, sixteenth: 16, seventeen: 17, seventeenth: 17, eighteen: 18, eighteenth: 18,
  nineteen: 19, nineteenth: 19, twenty: 20, twentieth: 20, 'twenty one': 21, 'twenty first': 21,
  'twenty two': 22, 'twenty second': 22, 'twenty three': 23, 'twenty third': 23, 'twenty four': 24, 'twenty fourth': 24,
  'twenty five': 25, 'twenty fifth': 25, 'twenty six': 26, 'twenty sixth': 26, 'twenty seven': 27, 'twenty seventh': 27,
  'twenty eight': 28, 'twenty eighth': 28, 'twenty nine': 29, 'twenty ninth': 29, thirty: 30, thirtieth: 30,
  'thirty one': 31, 'thirty first': 31,
};
const HINDI_DAY_WORDS = {
  'एक': 1, 'पहली': 1, 'पहला': 1, 'दो': 2, 'दूसरी': 2, 'तीन': 3, 'तीसरी': 3, 'चार': 4, 'चौथी': 4,
  'पांच': 5, 'पाँच': 5, 'पांचवीं': 5, 'पांचवी': 5, 'छह': 6, 'छः': 6, 'छठी': 6, 'सात': 7, 'सातवीं': 7,
  'आठ': 8, 'आठवीं': 8, 'नौ': 9, 'नौवीं': 9, 'दस': 10, 'दसवीं': 10, 'ग्यारह': 11, 'ग्यारहवीं': 11,
  'बारह': 12, 'बारहवीं': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16, 'सत्रह': 17, 'अठारह': 18,
  'उन्नीस': 19, 'बीस': 20, 'इक्कीस': 21, 'बाईस': 22, 'तेईस': 23, 'चौबीस': 24, 'पच्चीस': 25,
  'छब्बीस': 26, 'सत्ताईस': 27, 'अट्ठाईस': 28, 'उनतीस': 29, 'तीस': 30, 'इकतीस': 31,
};
const TAMIL_DAY_WORDS = {
  'ஒன்று': 1, 'முதல்': 1, 'இரண்டு': 2, 'இரண்டாம்': 2, 'மூன்று': 3, 'மூன்றாம்': 3, 'நான்கு': 4, 'நான்காம்': 4,
  'ஐந்து': 5, 'ஐந்தாம்': 5, 'ஆறு': 6, 'ஆறாம்': 6, 'ஏழு': 7, 'ஏழாம்': 7, 'எட்டு': 8, 'எட்டாம்': 8,
  'ஒன்பது': 9, 'ஒன்பதாம்': 9, 'பத்து': 10, 'பத்தாம்': 10, 'பதினொன்று': 11, 'பன்னிரண்டு': 12,
  'பதின்மூன்று': 13, 'பதினான்கு': 14, 'பதினைந்து': 15, 'பதினாறு': 16, 'பதினேழு': 17, 'பதினெட்டு': 18,
  'பத்தொன்பது': 19, 'இருபது': 20, 'இருபத்தொன்று': 21, 'இருபத்திரண்டு': 22, 'இருபத்துமூன்று': 23,
  'இருபத்துநான்கு': 24, 'இருபத்தைந்து': 25, 'இருபத்தாறு': 26, 'இருபத்தேழு': 27, 'இருபத்தெட்டு': 28,
  'இருபத்தொன்பது': 29, 'முப்பது': 30, 'முப்பத்தொன்று': 31,
};
function dayNumber(token = '') {
  const raw = token.toLowerCase();
  const numeric = /^(\d{1,2})(?:st|nd|rd|th)?$/i.exec(raw);
  if (numeric) {
    const value = Number(numeric[1]);
    return value >= 1 && value <= 31 ? value : null;
  }
  const tamilStem = raw.replace(/(?:ஆம்|ஆவது|வது)$/u, '');
  return TAMIL_DAY_WORDS[raw] ?? TAMIL_DAY_WORDS[tamilStem] ?? TAMIL_DAY_WORDS[`${raw}ஆம்`] ??
    HINDI_DAY_WORDS[raw] ?? ENGLISH_DAY_WORDS[raw] ?? null;
}
const dayFillers = new Set(['on', 'the', 'of', 'ko', 'tareekh', 'tarikh', 'date', 'din', 'को', 'तारीख', 'दिन', 'தேதி', 'அன்று', 'of']);
function dayFromSide(side, fromEnd) {
  const tokens = side.match(/[\p{L}\p{M}\d]+/gu) ?? [];
  const picks = fromEnd ? tokens.slice().reverse() : tokens;
  for (const token of picks) {
    if (dayFillers.has(token.toLowerCase())) continue;
    return dayNumber(token);
  }
  return null;
}
function relativeDateTokens(text) {
  let work = text;
  const values = [];
  const consume = (re, token) => {
    const next = work.replace(re, match => {
      values.push(typeof token === 'function' ? token(match) : token);
      return ' ';
    });
    work = next;
  };
  // Consume past expressions before their ambiguous short forms (kal / parso).
  consume(/बीता\s+(?:कल|परसों)|\bbeeta\s+(?:kal|parso)\b|\bday\s+before\s+yesterday\b/giu, null);
  consume(/\b(?:day\s+after\s+tomorrow|day\s+after\s+tmrw|in\s+two\s+days|overmorrow)\b|(?<![\p{L}\p{M}])(?:parso|parson|परसों|परसो|நாளை\s*மறுநாள்|நாளைக்கு\s*மறுநாள்)(?![\p{L}\p{M}])/giu, 'day after tomorrow');
  consume(/\bin\s+(?:three|four|five|\d{1,2})\s+days?\b|\b(?:three|four|five|six|seven|\d{1,2})\s+days?\s+(?:later|after)\b|\b(?:three|four|five|six|seven|\d{1,2}|\b(?:ek|do|teen|char|panch|chhe|saat))\s+din\s+(?:baad|later|after)\b|\b(?:ek|do|teen|char|panch|chhe|saat)\s+din\s+(?:baad|later|after)\b|(?:एक|दो|तीन|चार|पांच|पाँच|छह|सात|\d{1,2})\s*दिन\s*(?:बाद|में)|(?:ஒன்று|இரண்டு|மூன்று|நான்கு|ஐந்து|ஆறு|ஏழு|\d{1,2})\s*நாட்கள(?:ில்|ுக்கு|்)\s*(?:கழித்து|பிறகு)?/giu, match => {
    const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ek: 1, do: 2, teen: 3, char: 4, panch: 5, chhe: 6, saat: 7, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, ஒன்று: 1, இரண்டு: 2, மூன்று: 3, நான்கு: 4, ஐந்து: 5, ஆறு: 6, ஏழு: 7 };
    const digits = match.match(/\d{1,2}/u);
    const n = digits ? Number(digits[0]) : words[match.match(new RegExp(Object.keys(words).join('|'), 'iu'))?.[0]?.toLowerCase()];
    return `days:${n}`;
  });
  consume(/\b(?:tomorrow|tmrw|tomorow|tommorow)\b|(?<![\p{L}\p{M}])(?:kal|कल|நாளைக்கு|நாளை)(?![\p{L}\p{M}])/giu, 'tomorrow');
  consume(/\b(?:today)\b|(?<![\p{L}\p{M}])(?:aaj|आज|இன்று|இன்றைக்கு)(?![\p{L}\p{M}])/giu, 'today');
  consume(/\b(?:yesterday|next\s+week)\b|(?<![\p{L}\p{M}])(?:बीता\s+कल|நேற்று|ஞாயிறு|sunday)(?![\p{L}\p{M}])|\b\d+\s+days?\b/giu, null);
  return { values, work };
}
const WEEKDAYS = [
  [0, 'sunday', ['sunday', 'ravivar', 'रविवार', 'ஞாயிறு']],
  [1, 'monday', ['monday', 'somvar', 'सोमवार', 'திங்கள்']],
  [2, 'tuesday', ['tuesday', 'mangalvar', 'मंगलवार', 'செவ்வாய்']],
  [3, 'wednesday', ['wednesday', 'budhvar', 'बुधवार', 'புதன்']],
  [4, 'thursday', ['thursday', 'guruvar', 'गुरुवार', 'வியாழன்']],
  [5, 'friday', ['friday', 'shukravar', 'शुक्रवार', 'வெள்ளி']],
  [6, 'saturday', ['saturday', 'shanivar', 'शनिवार', 'சனி']],
].map(([index, name, aliases]) => [index, name, new RegExp(`(?<![\\p{L}\\p{M}])(?:${aliases.join('|')})(?![\\p{L}\\p{M}])`, 'iu')]);

function dateTokenFor(text) {
  const values = [];
  // An unrecognised date edit must clear the old day, even when a slot is clear.
  for (const [raw] of text.matchAll(/\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?)\b/g)) {
    const iso = /^(\d{4})([-/])(\d{1,2})\2(\d{1,2})$/.exec(raw);
    values.push(iso ? `${iso[1]}-${iso[3].padStart(2,'0')}-${iso[4].padStart(2,'0')}` : null);
  }
  for (const [month, re] of MONTH_NAMES) {
    for (const match of text.matchAll(new RegExp(re.source, 'giu'))) {
      const start = match.index, end = start + match[0].length;
      const left = text.slice(Math.max(0, start - 32), start).replace(/[\s,]+$/u, '');
      const right = text.slice(end, Math.min(text.length, end + 32));
      const day = dayFromSide(left, true) ?? dayFromSide(right, false);
      if (day) values.push(`md:${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    }
  }
  const relative = relativeDateTokens(text);
  values.push(...relative.values);
  for (const [index, name, re] of WEEKDAYS) {
    if (re.test(relative.work)) values.push(`weekday:${name}`);
  }
  const aliases = new Map([['days:0','today'],['days:1','tomorrow'],['days:2','day after tomorrow']]);
  const unique = new Set(values.map(value => aliases.get(value) ?? value));
  if (!unique.size) return undefined;
  if (unique.has(null) || unique.size > 1) return null;
  return unique.values().next().value;
}
const MORNING_RE = /\b(?:morning|forenoon|morn|daybreak|sunrise|dawn)\b|\b(?:before|prior\s+to)\s+(?:lunch|lunchtime|noon|midday)\b|\b(?:start|beginning|early\s+part)\s+of\s+(?:the\s+)?day\b|\bday\s*start\b|\b(?:subah|savera)(?:\s+ke\s+samay)?\b|(?<![\p{L}\p{M}])(?:सुबह|सवेरा|प्रातः|तड़के|दिन\s+की\s+शुरुआत|दिन\s+के\s+शुरू\s+में|காலை(?:யில்|யின்|க்கு|க்குள்|யிலிருந்து)?|விடியற்காலை(?:யில்)?|அதிகாலை(?:யில்)?)(?![\p{L}\p{M}])|\b(?:din\s+(?:shuru|start)|subah\s+ke\s+samay)\b/iu;
const AFTERNOON_RE = /\b(?:afternoon|post[- ]?lunch|after[- ]+lunch|mid[- ]?day|midday)\b|\bafter\s+(?:noon|lunch|lunchtime)\b|(?<![\p{L}\p{M}])(?:dopahar|dupehar|dopehar|dophar|दोपहर|मध्याह्न|दिन\s+के\s+मध्य|भोजन\s+के\s+बाद|लंच\s+के\s+बाद|மதிய(?:ம்|த்தில்|த்திற்கு|த்தின்)?|பிற்பகல்(?:இல்|ில்)?|மத்தியானம்|உணவுக்குப்\s+பிறகு)(?![\p{L}\p{M}])/iu;
const EVENING_RE = /\b(?:evening|dusk|twilight|sundown|sunset|nightfall)\b|\bafter\s+(?:sunset|sundown)\b|(?<![\p{L}\p{M}])(?:shaam|sham|suraj\s+doobne|suraj\s+dubne|sooraj\s+doobne|(?:suraj|sooraj)\s+(?:doobne|dubne)(?:\s+ke\s+baad)?|शाम|संध्या|गोधूलि|सूरज\s+डूबने(?:\s+के\s+बाद)?|सूर्यास्त(?:\s+के\s+बाद)?|सूरज\s+ढलने(?:\s+के\s+बाद)?|दिन\s+ढलने(?:\s+के\s+बाद)?|மாலை(?:யில்|க்கு|யின்)?|அந்தி(?:யில்|க்கு|யின்)?|சூரியன்\s+மறையும்|சூரியன்\s+மறைவுக்குப்\s+பிறகு|மாலை\s+நேரம்)(?![\p{L}\p{M}])/iu;
const INVALID_SLOT_RE = /\b(?:night|midnight|late\s+night)\b|(?<!after\s)(?<!before\s)\bnoon\b|(?<![\p{L}\p{M}])(?:raat|रात|मध्यरात्रि|இரவு(?:யில்|க்கு)?)(?![\p{L}\p{M}])/iu;

function slotFor(text) {
  const hits = new Set();
  if (MORNING_RE.test(text)) hits.add('morning');
  if (AFTERNOON_RE.test(text)) hits.add('afternoon');
  if (EVENING_RE.test(text)) hits.add('evening');
  if (INVALID_SLOT_RE.test(text)) hits.add(null);
  if (!hits.size) return undefined;
  return hits.size === 1 ? hits.values().next().value : null;
}
function scheduleFields(text) {
  const dateToken = dateTokenFor(text);
  const slot = slotFor(text);
  if (dateToken === undefined && slot === undefined) return null;
  return { dateToken, slot };
}

// A null token alone also represents malformed or competing dates.
export function excludesScheduleDate(text) {
  const parts = clauses(matchingText(text));
  let excluded = false;
  for (const part of parts) {
    const date = dateTokenFor(part);
    if (date === undefined) continue;
    if (date === null || !negation.test(part)) return false;
    excluded = true;
  }
  return excluded;
}

function scopedSchedule(text) {
  // null explicitly clears evidence; undefined would inherit the disputed field.
  if (words('wait|hold on|wrong|incorrect|not right').test(text)) {
    const fields = scheduleFields(text);
    const date = fields?.dateToken !== undefined || words('date|day').test(text);
    const slot = fields?.slot !== undefined || words('slot|time').test(text);
    if (date && !slot) return {dateToken:null};
    if (slot && !date) return {slot:null};
    return {dateToken:null,slot:null};
  }
  text=deliveryText(text);
  // A relative edit has a different anchor from a fresh day choice. Strip
  // only the recognized phrase, leaving competing dates visible to the parser.
  const shift=/\b(?:one|two|three|[1-3]) days? (?:later|earlier)\b/iu.exec(text);
  if(shift){
    const rest=text.replace(shift[0],'');
    if(dateTokenFor(rest)!==undefined || alternatives.test(text) || negation.test(text) || unpaid.test(rest) || hypothetical.test(text) || attributed.test(text) || text.includes('?'))
      return {dateToken:null,slot:null};
    const [amount]=shift[0].split(' ');
    const days=({one:1,two:2,three:3})[amount]??Number(amount);
    return {draftDays:shift[0].endsWith('earlier')?-days:days,slot:slotFor(rest)};
  }
  text=text.replace(/\bin (?:one|a) day\b/giu,'tomorrow');
  const all=scheduleFields(text);
  if (!all) return null;
  if(words('maybe|perhaps|not sure|unsure|probably|shayad|शायद|ஒருவேளை').test(text)||hypothetical.test(text)||attributed.test(text))
    return {dateToken:null,slot:null};
  const parts=clauses(text);
  const first=parts.findIndex(part=>scheduleFields(part));
  if (parts.slice(first+1).some(part=>reversal.test(part)) ||
      /\b(?:no wait|not sure|maybe|never ?mind|wait|actually no)[.!]*$/iu.test(text)) {
    return {dateToken:null,slot:null};
  }
  if (alternatives.test(text)) {
    // Only inherit context when every branch disputes the same single field.
    const choices = text.split(words('or|ya|या|அல்லது'));
    const competing = paymentSubject.test(text) || attributed.test(text) ||
      words('cancel|return|refund|refuse|send back|address|रद्द|वापस|ரத்து|திரும்ப').test(text);
    if (!competing && choices.length > 1 && choices.every(choice => scheduleFields(choice))) {
      if (all.slot === undefined) return {dateToken:null, slot:undefined};
      if (all.dateToken === undefined) return {dateToken:undefined, slot:null};
    }
    return {dateToken:null,slot:null};
  }
  if (!negation.test(text)) return all;
  for (const key of ['dateToken','slot']) {
    const positive=new Set(), negative=new Set();
    for (const part of parts) {
      const value=scheduleFields(part)?.[key];
      if (value!==undefined) (negation.test(part)?negative:positive).add(value);
    }
    if (!negative.size) continue;
    const [value]=positive;
    all[key]=positive.size===1 && !negative.has(value) ? value : null;
  }
  return all;
}

// Only a complete first-person preference in the scoped request can
// corroborate these ambiguous provider classifications. Return no fields.
const onlinePreference = /^i (?:would like|prefer|want|(?:would )?favou?r|would go for|would lean towards?) (?:the )?online (?:option|method)(?: instead)?[.!]*$/iu;
export function corroboratePreference(reason, remaining, candidate) {
  const text = matchingText(remaining);
  if (reason === 'CUSTOMER_REFUSED' && candidate === 'CANCEL_ORDER' && returnPreference.test(text))
    return {intent:'CANCEL_ORDER'};
  if (reason === 'COD_NOT_READY' && candidate === 'PREPAID' && onlinePreference.test(text))
    return {intent:'PREPAID'};
  return {intent:'CLARIFY'};
}

export function interpretLocal({ text = '', reason, pendingRto = false, pendingOperation = null } = {}) {
  let trimmed = matchingText(text);
  if (!trimmed) return { handled: false, route: 'local', decision: null };

  if (isStopCommand(trimmed)) {
    return { handled: true, route: 'local', decision: { intent: 'OPT_OUT' } };
  }
  const scope = reason === 'CUSTOMER_REFUSED' && pendingRto ? 'rto' : pendingOperation;
  if (isExplicitConsent(trimmed, scope)) {
    return { handled: true, route: 'local', decision: { intent: 'CONFIRM', confirmation: true } };
  }
  const local = intent => ({handled:true, route:'local', decision:{intent}});
  const language=languageRequest(text);
  if (language.conflict) return {handled:true,route:'local',decision:null};
  if (language.target && !language.remaining) {
    return {handled:true,route:'local',decision:{intent:'SWITCH_LANGUAGE',language:language.target}};
  }
  trimmed=matchingText(language.remaining);
  if(['CUSTOMER_NOT_REACHABLE','FUTURE_DELIVERY_REQUESTED'].includes(reason)){
    // An explicit withdrawal revokes partial evidence too. A subsequent
    // isolated slot must not resurrect the date of the revoked request.
    if(/\b(?:scratch that|never ?mind|forget it|withdraw|disregard|ignore that|changed my mind|cancel (?:the |my )?(?:request|reschedule|reattempt)|rehne do|chhod do|mat bhej(?:na|o)|don't deliver|do not deliver)\b|रहने दो|छोड़ दो|मत भेज|मत करना|வேண்டாம்|வேணாம்|அனுப்பாத|ரத்து/iu.test(trimmed))
      return {handled:true,route:'local',decision:{intent:'RESCHEDULE',withdrawn:true}};
    trimmed=trimmed.replace(/\b(?:naalai|nalai|naalaikku)\b/gu,'tomorrow')
      .replace(/\b(?:kaalai|kaalaila)\b/gu,'morning').replace(/\b(?:maalai|saayankaalam)\b/gu,'evening');
  }
  if(['CUSTOMER_NOT_REACHABLE','FUTURE_DELIVERY_REQUESTED'].includes(reason)&&
     /^(?:please )?(?:forget|discard|withdraw|ignore|cancel) (?:(?:that|this|my|the) (?:schedule|slot|date|request|reschedule|reattempt)|that|this|it)(?: please)?[.!]*$/iu.test(afterAffirmative(trimmed)))
    return {handled:true,route:'local',decision:{intent:'RESCHEDULE',dateToken:null,slot:null}};
  if (reason === 'CUSTOMER_REFUSED') {
    if (returnPreference.test(trimmed)) return {handled:false, route:'local', decision:null};
    const intent = refusalIntent(trimmed);
    if (intent) return local(intent);
  }
  if (cancel.test(trimmed) || refuseOrder.test(trimmed)) return local('CANCEL_ORDER');
  if (reason === 'COD_NOT_READY') {
    if(onlinePreference.test(trimmed))return {handled:false,route:'local',decision:null};
    const intent = codIntent(trimmed);
    if (intent) return local(intent);
  }
  const fields = scopedSchedule(trimmed);
  if (negation.test(trimmed) || /^(?:n|cancel)[.!]*$/i.test(trimmed)) {
    if (reason === 'CUSTOMER_REFUSED') return local('AMBIGUOUS_REFUSAL');
    if (fields) {
      return {handled:true,route:'local',decision:{intent:'RESCHEDULE',...fields}};
    }
    return { handled: true, route: 'local', decision: { intent: 'REJECT_OR_CORRECT', confirmation: false } };
  }

  const optMatch = OPTION_RE.exec(trimmed);
  if (optMatch) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'SELECT_OPTION', selectedOption: Number(optMatch[1]) },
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
