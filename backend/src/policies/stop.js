import { afterAffirmative, directText, clauses } from './utterance.js';

const command = /^(?:s[ -]*t[ -]*o[ -]*p|unsubscribe(?: me)?|opt[ -]?out|band (?:karo|kar do)|बंद (?:करो|करें)|நிறுத்து(?:ங்கள்|ங்க)?)(?: now| please| thanks| me)*$/iu;
const contact = '(?:messages?|messaging|msgs?|sms|texts?|texting|calls?|calling|contact(?:ing)?|notifications?|updates?|emails?|whatsapp)';
const channel = `(?:all |any (?:more )?|more )?${contact}(?: (?:to )?me)?`;
const channels = `${channel}(?: or ${channel})*`;
const coordinated = new RegExp(`\\b(${contact}(?: me)?)(?:, ?(?:and |or )?| and )(?=${contact}\\b)`, 'giu');
const desire = new RegExp(`^(?:i )?(?:don'?t|do not|no longer) (?:want|wish) (?:to (?:receive|get) )?${channels}(?: anymore| again| please)?$`, 'iu');
const removal = /^(?:remove|take) me (?:from|off) (?:(?:your|the) )?(?:(?:mailing|contact|call) )?list(?: please)?$/iu;
const objectFirst = /^(?:(?:ab|mujhe|मुझे|अब) ){0,3}(?:calls?|phone|messages?|notifications?|sms|sandesh|कॉल|फोन|फ़ोन|संदेश|मैसेज|सूचनाएं) (?:(?:karna|bhejna) mat|(?:करना|भेजना) मत|(?:nahi|nahin) chahiye|नहीं चाहिए)$/iu;
const prohibition = /^(?:(?:இனி|எனக்கு|என்னை) ){0,3}(?:அழைக்காதீ(?:ர்கள்|ங்க)|(?:அறிவிப்பு|செய்தி|அழைப்பு)(?:கள்|களை)? (?:அனுப்பாதீ(?:ர்கள்|ங்க)|வேண்டாம்|நிறுத்துங்கள்))$/u;
const withdraw = new RegExp(`^(?:stop (?:sending (?:me )?)?|no more |(?:do not|don'?t|never) (?:send (?:me )?)?)${channels}(?: ever again| again| anymore| any more| from now on| please| now| on whatsapp)*(?: about .{1,64})?$`, 'iu');
const hindi = /^(?:(?:ab|aage se|mujhe|mujhse|mere ko|aur|koi|bhi|अब|मुझे|मुझसे|और|कोई|भी|आगे से) )*(?:messages?|msgs?|sms|texts?|calls?|contact|whatsapp|sandesh|संदेश|मैसेज|मेसेज|कॉल|फोन|संपर्क) (?:mat (?:bhej(?:o|na|iye)?|kar(?:o|na|iye)?)|band (?:kar(?:o|na|iye)?|kar (?:do|dijiye))|(?:bhejna|karna) band karo|मत (?:भेज(?:ो|ना|िए|ें)?|कर(?:ो|ना|ें|िए)?)|(?:भेजना |करना )?बंद (?:करो|करें|कर दो|कर दीजिए)|न भेजें)$/iu;
const tamil = /^(?:(?:இனி|மேலும்|எனக்கு|என்னை|inime[ly]?|enakku) )*(?:செய்தி(?:களை|கள்)?|மெசேஜ்|அழைப்புகள்|அழைக்க|தொடர்பு|messages?|msgs?|sms|calls?|contact) (?:அனுப்ப வேண்டாம்|அனுப்பாதீ(?:ர்கள்|ங்க)|கொள்ள வேண்டாம்|வேண்டாம்|நிறுத்து(?:ங்கள்|ங்க)?|பண்ணாதீங்க|வேணாம்|(?:panna|anup+pa?|send panna) (?:ven[ad]+m|vendam)|pannathinga|anuppathinga|vendam|venam)$/iu;

export function isStopCommand(text = '') {
  const view = directText(text).replace(coordinated, '$1 or ');
  return clauses(view).some(part => {
    const request = afterAffirmative(part).replace(/^(?:please|pls|plz|kindly|कृपया|தயவு செய்து) /iu,'');
    return command.test(request) || withdraw.test(request) || desire.test(request) || removal.test(request) ||
      hindi.test(request) || objectFirst.test(request) || tamil.test(request) || prohibition.test(request);
  });
}

export function buildStopDecision({ alreadySuppressed = false } = {}) {
  return Object.freeze({
    stop: true,
    suppress: true,
    ack: !alreadySuppressed,
    cancelTypes: Object.freeze(['reminder', 'handoff']),
    intent: Object.freeze({
      operation: 'opt-out',
      trigger: 'STOP',
    }),
    honestNonUndo: true,
  });
}
