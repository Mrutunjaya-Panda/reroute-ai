import { afterAffirmative, linkedRequests, words } from './utterance.js';

// Only these exact legacy commands are global. In particular, do not split a
// generic cessation verb away from its object and then treat it as STOP.
const globalCommand = /^(?:s[ -]*t[ -]*o[ -]*p|band (?:karo|kar do)|बंद (?:करो|करें)|நிறுத்து(?:ங்கள்|ங்க)?)(?: now| thanks)?$/u;
const courtesy = /^(?:(?:please|pls|plz|kindly|yaar|bhai|ji|कृपया|प्लीज|जी|தயவு செய்து|தயவுசெய்து)[, ]+){1,3}/u;
const trailing = /(?:[, ]+(?:please|pls|plz|thanks|thank you|yaar|ji|na|जी|ना|கொஞ்சம்)){1,2}$/u;
const conditional = words('if|unless|provided|until|till|while|when|whenever|maybe|perhaps|agar|jab|yadi|अगर|यदि|जब|जबतक|என்றால்|வரை|இருந்தால்');
const temporary = words('today|tonight|tomorrow|week|month|temporarily|for now|right now|for a while|later|aaj|kal|abhi|filhaal|आज|कल|अभी|फिलहाल|இன்று|நாளை|இப்போது|இப்போ|inniku');
const report = words('said|says|reads|wrote|told|asked|instructed|means|example|word|button|bola|kaha|कहा|बोला|लिखा|சொன்னார்|சொன்னான்');
const contrast = /^(?:but|however|lekin|magar|लेकिन|ஆனால்)$/u;

const english = /^(?:voice (?:notes?|messages?|msgs?|calls?)|(?:phone|telephone|video) calls?|calls?|phones?|texts?|messages?|msgs?|sms|whatsapp|e-?mails?|alerts?|notifications?|updates?|reminders?|pings?|communications?|contact|outreach)$/u;
const hindi = /^(?:(?:वॉइस |आवाज़ के )?संदेशों?|संदेश|मैसेज|मेसेज|कॉल्स?|कॉल|फ़ोन|फोन|सम्पर्क|संपर्क|सूचन(?:ा|ाएं|ाएँ|ाओं)|अपडेट्स?|अपडेट|ईमेल|एसएमएस|व्हाट्सएप|sandesh|sampark|fone|msg)$/u;
const tamil = /^(?:(?:குரல் )?(?:செய்தி|மெசேஜ்|அழைப்பு|அறிவிப்பு|குறுஞ்செய்தி|மின்னஞ்சல்)(?:கள்|களை|களும்|யும்)?|போன்|கால்|தொடர்பு|வாட்ஸ்அப்)$/u;
const medium = /^(?:whatsapp|sms|text|email|phone|व्हाट्सएप|வாட்ஸ்அப்)(?: messages?| texts?| calls?| updates?| alerts?| notifications?| notes?|ல்|ல|இல்|க்கு)?$/u;
const modifier = /^(?:the|these|those|your|any|all|more|further|future|other|such|of your|promotional|marketing|delivery|shipping|order|shipment|parcel|tracking|related|delivery-related|automated|unwanted|repeated|aapke|आपके|आपकी|डिलीवरी की|डिलीवरी|டெலிவரி|உங்கள்) /u;
const separator = /\s*(?:[,/&+]\s*(?:(?:and|or) )?| (?:or|and|nor|aur|ya|और|या|மற்றும்|அல்லது|um) )/u;

function channelList(value) {
  const list = value.split(separator);
  return list.length <= 12 && list.every(item => {
    let head = item.trim().replace(/ (?:to me|me|with me|to my number|on my phone|on this number|on whatsapp|um)$/u,'');
    for (let n=0; n<6 && modifier.test(head); n++) head=head.replace(modifier,'');
    return english.test(head) || hindi.test(head) || tamil.test(head) || medium.test(head);
  });
}

const removal = /^(?:remove|take|delete|drop) (?:me|my (?:phone |mobile )?number|my name|my email|this number) (?:from|off|out of) (?:all )?(?:(?:your|the) )?(?:(?:mailing|contact|calling|call|sms|whatsapp|email|distribution|marketing) )?lists?$/u;
const opt = /^(?:unsubscribe(?: me)?(?: from)?|(?:i (?:want to |wish to |would like to )?)?opt[ -]?out(?: of)?)(?: (.+))?$/u;
const revoke = /^i (?:hereby )?(?:withdraw|revoke|rescind) (?:my )?(?:consent|permission|authorization)(?: for you)? (?:to |for )?/u;
const desire = /^(?:i )?(?:don'?t|do not|no longer) (?:want|wish|consent)(?: you)? (?:to )?/u;
const imperative = /^(?:stop|cease|discontinue|quit|no more|never|do not|don'?t|not to|refrain from) /u;
const receive = /^(?:receive|receiving|get|getting) /u;
const send = /^(?:sending|send)(?: me)? /u;
const actor = /^(?:(?:ask|tell|instruct) (?:your |the )?(?:team|agents?|drivers?|couriers?|company|staff|delivery (?:agent|partner|boy)) to |have (?:your |the )?(?:team|agents?|drivers?|couriers?|staff) )/u;
const contactVerb = /^(?:calling|phoning|messaging|texting|contacting|emailing|pinging|reaching out to|reach out to|get in touch with|getting in touch with|ring|ringing)(?: me| this number| my number)?$/u;

function englishRequest(request) {
  let body = request.replace(actor,'').replace(courtesy,'');
  if (removal.test(body)) return true;
  const match=opt.exec(body);
  if (match) return match[1] ? channelList(match[1]) : !/ (?:of|from)$/u.test(body);
  if (revoke.test(body) || desire.test(body)) body=body.replace(revoke,'').replace(desire,'').replace(receive,'');
  else if (imperative.test(body) && !body.startsWith('not to ')) body=body.replace(imperative,'');
  else return false;
  body=body.replace(send,'').replace(/ (?:from you|from your team|about (?:my |the |this )?(?:order|parcel|delivery|shipment))$/u,'');
  return channelList(body) || body.split(separator).every(part=>contactVerb.test(part) || channelList(part));
}

// Native and romanized prohibitions can surround the object. Remove only
// licensed recipient/time particles; unknown subjects and negations remain.
const context = words('ab(?: se)?|aaj se|aage se|kabhi(?: bhi)?|mujhe|mujhse|mere ko|mere number (?:par|pe)|dobara|dubara|phir se|koi|bhi|ab aur|अब(?: से)?|आज से|आगे से|कभी|भी|मुझे|मुझसे|मेरे नंबर पर|कोई|दोबारा|फिर से|இனி|இனிமேல்|மேலும்|எனக்கு|என்னை|என் எண்ணுக்கு|inime[ly]?|enakku|ennai');
const particles = new RegExp(context.source,'giu');
const ban = words('(?:mat|मत|न) (?:bhej(?:o|na|iye)?|kar(?:o|na|iye)?|kijiye|भेज(?:ो|ना|िए|िये|ें)?|कर(?:ो|ना|ें|िए)?|कीजिए)|(?:karna|bhejna|करना|भेजना) (?:mat|मत)');
const cease = words('(?:(?:karna|bhejna|करना|भेजना) )?(?:band|बंद) (?:karo|kijiye|kar do|kar dijiye|करो|करें|कीजिए|कर दो|कर दीजिए)');
const unwanted = words('nahi[n]? chahiye|नहीं चाहिए|नही चाहिए|(?:அனுப்ப |பண்ண |கொள்ள )?(?:வேண்டாம்|வேணாம்)|(?:panna |anup+pa? |send panna )?(?:ven[ad]+m|vendam)');
const taBan = words('(?:அனுப்ப|பண்ண|செய்ய|கொள்ள)ாதீ(?:ர்கள்|ங்க)|(?:அனுப்புவதை )?நிறுத்த(?:ு(?:ங்கள்|ங்க)?|வும்)|panna(?:th|dh)inga|anuppa(?:th|dh)inga');
const hiList = '(?:(?:अपनी|आपकी|apni|aapki) )?(?:संपर्क|कॉल|मेलिंग|calling|contact|mailing|call|whatsapp) (?:सूची|लिस्ट|list) (?:से|se)';
const hiSelf = '(?:मुझे|मेरा (?:नंबर|नाम)|mujhe|mera (?:number|naam))';
const hiRemoval = new RegExp(`^(?:${hiList} ${hiSelf}|${hiSelf} ${hiList}) (?:हटाएं|हटाओ|हटा (?:दो|दीजिए)|hata (?:do|dijiye))$`, 'u');
const taList = '(?:உங்கள் )?தொடர்பு பட்டியலி(?:ல் இருந்து|லிருந்து)';
const taSelf = '(?:என்னை|என் (?:எண்ணை|பெயரை))';
const taRemoval = new RegExp(`^(?:${taList} ${taSelf}|${taSelf} ${taList}) (?:நீக்குங்கள்|நீக்கவும்|அகற்றுங்கள்)$`, 'u');

function nativeRequest(request) {
  if (hiRemoval.test(request) || taRemoval.test(request)) return true;
  const compact = text=>text.replace(/ +/gu,' ').trim();
  const body = compact(request.replace(particles,' ')).replace(/^aur |^और /u,'');
  if (/^அழைக்க(?:ாதீ(?:ர்கள்|ங்க)| வேண்டாம்| வேணாம்)$/u.test(body)) return true;
  const out=/^(.+) (?:se|से) opt[ -]?out (?:karna hai|करना है)$/u.exec(body);
  if (out) return channelList(out[1]);
  for (const predicate of [ban,cease,unwanted,taBan]) {
    if (!predicate.test(body)) continue;
    let object=compact(body.replace(predicate,' '));
    object=object.replace(/^(?:whatsapp|sms|व्हाट्सएप) (?:par|pe|पर)(?: (?:कुछ(?: भी)?|kuch(?: bhi)?))?$/u,'messages')
      .replace(/^(?:whatsapp|sms|व्हाट्सएप) (?:par|pe|पर) |^(?:whatsapp|sms)(?:ல|ல்|இல்) /u,'');
    if (channelList(object)) return true;
  }
  return false;
}

function withdrawal(text, standalone) {
  let request=afterAffirmative(text).replace(courtesy,'');
  const modal=/^(?:would|could|can|will) you (?:mind )?/u;
  if (modal.test(request)) request=request.replace(modal,'').replace(courtesy,'').replace(/\?$/u,'');
  request=request.replace(trailing,'').replace(/^(?:from now on|going forward|in future)[, ]+/u,'')
    .replace(/(?: (?:ever again|again|anymore|any more|from now on|in future|now|forever)){1,2}$/u,'');
  if (globalCommand.test(request)) return standalone || /^stop$/u.test(request);
  return englishRequest(request) || nativeRequest(request);
}

const independent = words('deliver|reschedule|slot|address|payment|upi|pay|link|cancel|edit|change|missed|talk|busy|available|डिलीवरी|पार्सल|भेजो|डिलीवर|लिंक|यूपीआई|பார்சல்|டெலிவரி|லிங்க்');
export function isStopCommand(text = '') {
  return linkedRequests(text).some(({sentence,spans})=>{
    if (withdrawal(sentence,true)) return true;
    if (spans.length<2 || report.test(sentence)) return false;
    // Keep an object list intact even when an unrelated edit surrounds it.
    for(let start=0;start<spans.length;start++) {
      let request='';
      for(let end=start;end<Math.min(start+8,spans.length);end++) {
        const span=spans[end];
        request+=end===start?span.text:` ${span.link} ${span.text}`;
        request=request.replace(/^(?:but|and|however|lekin|लेकिन|ஆனால்) /u,'');
        if(!withdrawal(request,false)) continue;
        const other=spans.filter((_,i)=>i<start || i>end);
        if(other.every(({text,link})=>{
          if(!afterAffirmative(text) || withdrawal(text,false) || /^(?:please|thanks|thank you|kindly)$/u.test(text)) return true;
          if(conditional.test(text) || temporary.test(text.replace(/(?:deliver|delivery|reschedule) (?:for )?tomorrow/u,''))) return false;
          // A semicolon terminates a standalone STOP even before an unrelated
          // complaint; don't attach a time limit or condition across it.
          if (link===';' && request==='stop' && !/^(?:for|except|only|unless|on|during) /u.test(text)) return true;
          const refundRequest = /^(?:please |kindly )?refund (?:me|my (?:order|payment|money))(?: please)?$/u;
          return contrast.test(link) || independent.test(text) || refundRequest.test(text);
        })) return true;
      }
    }
    return false;
  });
}

export function buildStopDecision({ alreadySuppressed = false } = {}) {
  return Object.freeze({
    stop: true,
    suppress: true,
    ack: !alreadySuppressed,
    cancelTypes: Object.freeze(['reminder', 'handoff']),
    intent: Object.freeze({ operation: 'opt-out', trigger: 'STOP' }),
    honestNonUndo: true,
  });
}
