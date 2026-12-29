import { afterAffirmative, directText, clauses } from './utterance.js';

const command = /^(?:s[ -]*t[ -]*o[ -]*p|unsubscribe(?: me)?|opt[ -]?out|band (?:karo|kar do)|बंद (?:करो|करें)|நிறுத்து(?:ங்கள்|ங்க)?)(?: now| please| thanks| me)*$/iu;
const message = '(?:(?:voice|sms|text|whatsapp) )?(?:messages?|msgs?|texts?)';
const contact = `(?:${message}|messaging|sms|texting|calls?|calling|contact(?:ing)?|notifications?|updates?|emails?|whatsapp)`;
const channel = `(?:(?:all|any) )?(?:(?:more|further|future|your) )?${contact}(?: (?:to )?me)?`;
const channels = `${channel}(?: or ${channel})*`;
const coordinated = new RegExp(`\\b(${contact}(?: me)?)(?:, ?(?:and |or )?| and )(?=${contact}\\b)`, 'giu');
const desire = new RegExp(`^(?:i )?(?:don'?t|do not|no longer) (?:want|wish) (?:to (?:receive|get) )?${channels}(?: from you)?(?: anymore| again| please)?$`, 'iu');
const optOut = new RegExp(`^(?:unsubscribe(?: me)? from |(?:i (?:want to |wish to )?)?opt[ -]?out of )${channels}(?: please)?$`, 'iu');
const removal = /^(?:remove|take) (?:me|my (?:phone )?number|my email) (?:from|off) (?:(?:your|the) )?(?:(?:mailing|contact|call|sms|distribution) )?list(?: please)?$/iu;
const phone = /^(?:never phone|do not phone|don't phone|stop phoning) me(?: ever again| again| anymore| please)?$/iu;

function english(request) {
  // A polite request may end in a question mark; a question about opting out is not consent.
  if (/^(?:would|could|can|will) you /iu.test(request)) {
    const instruction = request.replace(/^\w+ you (?:please )?/iu, '').replace(/\?$/, '');
    return removal.test(instruction) || (instruction.startsWith('unsubscribe me') &&
      (command.test(instruction) || optOut.test(instruction)));
  }
  return withdraw.test(request) || desire.test(request) || removal.test(request) ||
    optOut.test(request) || phone.test(request);
}
const objectFirst = /^(?:(?:ab|mujhe|मुझे|अब) ){0,3}(?:calls?|phone|messages?|notifications?|sms|sandesh|कॉल|फोन|फ़ोन|संदेश|मैसेज|सूचनाएं) (?:(?:karna|bhejna) mat|(?:करना|भेजना) मत|(?:nahi|nahin) chahiye|नहीं चाहिए)$/iu;
const prohibition = /^(?:(?:இனி|எனக்கு|என்னை) ){0,3}(?:அழைக்காதீ(?:ர்கள்|ங்க)|(?:அறிவிப்பு|செய்தி|அழைப்பு)(?:கள்|களை)? (?:அனுப்பாதீ(?:ர்கள்|ங்க)|வேண்டாம்|நிறுத்துங்கள்))$/u;
const withdraw = new RegExp(`^(?:stop (?:sending (?:me )?)?|no more |(?:do not|don'?t|never) (?:send (?:me )?)?)${channels}(?: ever again| again| anymore| any more| from now on| please| now| on whatsapp)*(?: about .{1,64})?$`, 'iu');
const hindi = /^(?:(?:ab|aage se|mujhe|mujhse|mere ko|aur|koi|bhi|अब|मुझे|मुझसे|और|कोई|भी|आगे से) )*(?:messages?|msgs?|sms|texts?|calls?|contact|whatsapp|sandesh|संदेश|मैसेज|मेसेज|कॉल|फोन|संपर्क) (?:mat (?:bhej(?:o|na|iye)?|kar(?:o|na|iye)?)|band (?:kar(?:o|na|iye)?|kar (?:do|dijiye))|(?:bhejna|karna) band karo|मत (?:भेज(?:ो|ना|िए|ें)?|कर(?:ो|ना|ें|िए)?)|(?:भेजना |करना )?बंद (?:करो|करें|कर दो|कर दीजिए)|न भेजें)$/iu;
const tamil = /^(?:(?:இனி|மேலும்|எனக்கு|என்னை|inime[ly]?|enakku) )*(?:செய்தி(?:களை|கள்)?|மெசேஜ்|அழைப்புகள்|அழைக்க|தொடர்பு|messages?|msgs?|sms|calls?|contact) (?:அனுப்ப வேண்டாம்|அனுப்பாதீ(?:ர்கள்|ங்க)|கொள்ள வேண்டாம்|வேண்டாம்|நிறுத்து(?:ங்கள்|ங்க)?|பண்ணாதீங்க|வேணாம்|(?:panna|anup+pa?|send panna) (?:ven[ad]+m|vendam)|pannathinga|anuppathinga|vendam|venam)$/iu;

// Allow recipient and time phrases around the object and verb, but never
// discard unknown words (third parties, temporary limits, or extra negation).
const hiContext = '(?:ab(?: se)?|aaj se|aage se|kabhi(?: bhi)?|mujhe|mujhse|mere ko|अब(?: से)?|आज से|आगे से|कभी(?: भी)?|मुझे|मुझसे)';
const hiObject = `(?:(?:aapke|आपके|आपकी) )?(?:${message}|sms|calls?|phone|contact|sandesh|(?:वॉइस |आवाज़ के )?संदेश|मैसेज|मेसेज|कॉल|फ़ोन|फोन|संपर्क|सूचनाएं)`;
const hiMedium = '(?:whatsapp|sms|व्हाट्सएप) (?:par|pe|पर)';
const hiAction = '(?:karna|bhejna|करना|भेजना)';
const hiBan = '(?:mat|मत) (?:bhej(?:o|na|iye)?|kar(?:o|na|iye)?|kijiye|भेज(?:ो|ना|िए|ें)?|कर(?:ो|ना|ें|िए)?|कीजिए)';
const hiStop = `(?:${hiAction} )?(?:band|बंद) (?:karo|kar do|kar dijiye|करो|करें|कर दो|कर दीजिए)`;
const hiRefusal = `(?:${hiBan}|${hiStop}|${hiAction} (?:mat|मत)|nahi[n]? chahiye|नहीं चाहिए|न भेजें)`;
const hiRequest = new RegExp(`^(?:yaar )?(?:${hiContext} ){0,4}(?:${hiObject}|${hiMedium} (?:${hiObject}|कुछ(?: भी)?|kuch(?: bhi)?)) (?:${hiContext} ){0,3}${hiRefusal}(?: ${hiContext}){0,4}$`, 'iu');
const hiOptOut = new RegExp(`^(?:mujhe|मुझे) ${hiObject} (?:se|से) opt[ -]?out (?:karna hai|करना है)$`, 'iu');
const hiList = '(?:(?:अपनी|आपकी) )?(?:संपर्क|कॉल|मेलिंग) सूची से';
const hiSelf = '(?:मुझे|मेरा (?:नंबर|नाम))';
const hiRemoval = new RegExp(`^(?:${hiList} ${hiSelf}|${hiSelf} ${hiList}) (?:हटाएं|हटाओ|हटा (?:दो|दीजिए))$`, 'u');

const taContext = '(?:இனி|இனிமேல்|மேலும்|எனக்கு|என்னை|(?:whatsapp|sms)(?:ல|ல்|இல்))';
const taObject = `(?:(?:குரல் )?(?:செய்தி(?:களை|கள்)?|மெசேஜ்)|அழைப்பு(?:கள்|களை)?|போன்|${message}|calls?|phone|sms)`;
const taRefusal = '(?:அனுப்பாதீ(?:ர்கள்|ங்க)|பண்ணாதீ(?:ர்கள்|ங்க)|(?:அனுப்ப |பண்ண )?(?:வேண்டாம்|வேணாம்)|நிறுத்து(?:ங்கள்|ங்க)?)';
const taRequest = new RegExp(`^(?:${taContext} ){0,4}${taObject} (?:${taContext} ){0,3}${taRefusal}(?: ${taContext}){0,3}$`, 'iu');
const taList = '(?:உங்கள் )?தொடர்பு பட்டியலி(?:ல் இருந்து|லிருந்து)';
const taSelf = '(?:என்னை|என் (?:எண்ணை|பெயரை))';
const taRemoval = new RegExp(`^(?:${taList} ${taSelf}|${taSelf} ${taList}) (?:நீக்குங்கள்|நீக்கவும்|அகற்றுங்கள்)$`, 'u');

export function isStopCommand(text = '') {
  const view = directText(text).replace(coordinated, '$1 or ');
  return clauses(view).some(part => {
    const request = afterAffirmative(part).replace(/^(?:please|pls|plz|kindly|कृपया|தயவு செய்து) /iu,'');
    return command.test(request) || english(request) || hindi.test(request) || objectFirst.test(request) ||
      hiRequest.test(request) || hiOptOut.test(request) || hiRemoval.test(request) ||
      tamil.test(request) || prohibition.test(request) || taRequest.test(request) || taRemoval.test(request);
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
