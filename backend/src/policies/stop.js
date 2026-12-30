import { afterAffirmative, directText, words } from './utterance.js';
import { requestFrames } from './requestScope.js';

// Only these exact legacy commands are global. In particular, do not split a
// generic cessation verb away from its object and then treat it as STOP.
const globalCommand = /^(?:s[ -]*t[ -]*o[ -]*p|band (?:karo|kar do)|बंद (?:करो|करें)|நிறுத்து(?:ங்கள்|ங்க)?)(?: now| thanks)?$/u;
const courtesy = /^(?:(?:please|pls|plz|kindly|yaar|bhai|ji|कृपया|प्लीज|जी|தயவு செய்து|தயவுசெய்து)[, ]+){1,3}/u;
const trailing = /(?:[, ]+(?:please|pls|plz|thanks|thank you|yaar|ji|na|जी|ना|கொஞ்சம்)){1,2}$/u;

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

const removal = /^(?:remove|take|delete|drop) (?:me|my (?:phone |mobile )?number|my name|my email|this number) (?:from|off|out of) (?:all )?(?:(?:your|the) )?(?:(?:mailing|contact|calling|call|sms|whatsapp|email|distribution|marketing|notifications?|messaging|broadcast|text) )?lists?$/u;
const opt = /^(?:unsubscribe(?: me)?(?: from)?|(?:i (?:want to |wish to |would like to )?)?opt[ -]?out(?: of)?)(?: (.+))?$/u;
const revoke = /^i (?:hereby )?(?:withdraw|revoke|rescind) (?:my )?(?:consent|permission|authorization)(?: for you)? (?:to |for )?/u;
const desire = /^(?:i )?(?:don'?t|do not|no longer) (?:want|wish|consent)(?: you)? (?:to )?/u;
const imperative = /^(?:stop|cease|discontinue|quit|avoid|no more|never|do not|don'?t|not to|refrain from) /u;
const receive = /^(?:receive|receiving|get|getting) /u;
const send = /^(?:sending|send)(?: me)? /u;
const actor = /^(?:(?:ask|tell|instruct) (?:your |the )?(?:team|agents?|drivers?|couriers?|company|staff|delivery (?:agent|partner|boy)) to |have (?:your |the )?(?:team|agents?|drivers?|couriers?|staff) )/u;
const contactVerb = /^(?:call(?:ing)?|phon(?:e|ing)|messag(?:e|ing)|text(?:ing)?|contact(?:ing)?|email(?:ing)?|ping(?:ing)?|whatsapp(?:ing)?|reach(?:ing)? out to|get(?:ting)? in touch with|ring(?:ing)?)(?: me| us| this number| my number)?$/u;

function englishRequest(request) {
  let body = request.replace(actor,'').replace(courtesy,'')
    .replace(/^(do not|don'?t) ever /u,'$1 ');
  // Only first-person negative preferences. Keep any timing qualifier or
  // third-party recipient for the anchored contact checks below.
  body=body.replace(/^i(?: would|'d)? (?:prefer not to|rather not) /u,'i do not want to ');
  if (removal.test(body)) return true;
  // Passive refusal must name a contact action, not just a delivery or service.
  if (/^i (?:no longer|do not|don'?t) (?:wish|want) to be (?:contacted|called|texted|emailed)(?: by (?:phone|email|sms))?$/u.test(body)) return true;
  const match=opt.exec(body);
  if (match) return match[1] ? channelList(match[1]) : !/ (?:of|from)$/u.test(body);
  if (revoke.test(body) || desire.test(body)) body=body.replace(revoke,'').replace(desire,'').replace(receive,'');
  else if (imperative.test(body) && !body.startsWith('not to ')) body=body.replace(imperative,'');
  else return false;
  body=body.replace(send,'').replace(/ (?:from you|from your team|about (?:my |the |this )?(?:order|parcel|delivery|shipment)|on (?:my phone|this number|whatsapp)|by (?:phone|email|sms))$/u,'');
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
  // Only a first-person mobile recipient can be elided. The remainder
  // still needs both a contact object and a withdrawal predicate.
  const addressed=request.replace(/^(?:mere mobile (?:par|pe)|मेरे मोबाइल पर|என் மொபைலுக்கு) /u,'');
  const body = compact(addressed.replace(particles,' ')).replace(/^aur |^और /u,'');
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

// Canonicalize only licensed modifiers and complete inflections. Unrecognized
// subjects, objects and polarity markers must survive for the anchored parse.
const filler=words('please|pls|plz|kindly|yaar|bhai|ji|कृपया|प्लीज|प्लीज़|जी|தயவு செய்து|தயவுசெய்து|தயவுசெய்து|கொஞ்சம்|dayavu seithu|permanently|for good|altogether|completely|from now on|going forward|in future|hamesha ke liye|हमेशा के लिए|आइंदा|ainda|बिल्कुल|bilkul|बार बार|baar baar|இனிமே(?:லும்)?|இனியும்|இனி மேல்|மீண்டும்|மறுபடியும்|எப்போதும்|எந்த|ஒரு|கூட|எனக்குப்|எனக்கும்|inime+l?a?|ini|meendum|marubadiyum|enaku|enna');
const forms=[
  [filler,' '],
  // Resolve compound channels before their inflected heads become English.
  [words('(?:(?:குரல்|வாய்ஸ்|வாயிச்|தொலைபேசி|voice) ?)(?:அழைப்பு(?:க்கள்|கள்|க்களை|களை|களையும்|களும்|ம்)?|அழைப்பை|கால்(?:ஸ்)?|calls?)'),'calls'],
  [words('(?:குரல்|வாய்ஸ்|வாயிச்|voice) ?(?:செய்தி(?:கள்|களை|களையும்|களும்|யை|யும்)?|மெசேஜ்(?:கள்|களை)?|நோட்(?:ஸ்)?|notes?|messages?)'),'messages'],
  [words('அழைப்ப(?:ை|ுக்களையும்|ுகளையும்|ுகளும்|ுக்களை)|கால்களை|காலையும்'),'calls'],
  [words('அழைப்பதை|கூப்பிடுவதை|அழைக்கிறதை'),'calls'],
  [words('(?:அனுப்புவதையும்|அனுப்புவதை|பண்ணுவதை|போடுவதை|செய்வதை|அனுப்புறதை|பண்ணுறதை|செய்யறதை|கொள்வதை)? ?நிறுத்த(?:ுங்க(?:ள்)?|வும்|ு|ி விடுங்க(?:ள்)?|ிடுங்க(?:ள்)?)'),'நிறுத்துங்க'],
  [words('बन्द'),'बंद'],[words('दीजिये|दीजियेगा'),'दीजिए'],[words('कीजिये|कीजियेगा'),'कीजिए'],
  [words('भेजियेगा|भेजिएगा'),'भेजिए'],[words('करियेगा|करिएगा'),'करिए'],
  [words('bandh|bund'),'band'],[words('karein|kariye|kijiye|kijie|kro'),'karo'],
  [words('bhejein|bhejiye(?:ga)?|bhejna|bhejo'),'bhejna'],[words('nhi|nai'),'nahi'],
  [words('kijiyega|kariyega'),'karo'],[words('அழைக்காதே|கூப்பிடாதே'),'call வேண்டாம்'],
  [words('मुझको|मुझ को|mujhko|mujhey'),'mujhe'],[words('दुबारा|दोबारा|फिर|phir|fir|wapas'),'dobara'],
  [words('मैसेजेस|मैसेजों|मेसेजेस|सन्देश|संदेशें|एस एम एस|msgs|mes+s+ages?|mes+s+age|mes+ej|mes+age|smses'),'messages'],
  [words('कॉल्स|काल|कॉलें|कॉल्स्|kaal|kaals'),'calls'],
  [words('தகவல்(?:கள்|களை)?|மெசேஜ(?:ு|்கள்|்களை|்|ும்)|மெசேஜை|மெஸேஜ்|மெசேஜ்கள்|எஸ்எம்எஸ்|எஸ் எம் எஸ்|செய்திகளை|செய்திகளும்|குறுஞ்செய்திகளை|அறிவிப்புகளை|தகவல்களை|seithigal|seithi|msg(?:s)?um'),'messages'],
  [words('அழைப்புகள்|அழைப்புகளை|அழைப்பும்|அழைப்புக்கள்|கால்கள்|கால்ஸ்|அலைபேசி|தொலைபேசி|azhaippu|callum'),'calls'],
  [words('தொடர்பு கொள்ள|தொடர்பு கொள்|thodarbu kolla|thodarpu kolla|thodarbu|thodarpu'),'contact'],
  [words('தொடர்புகொள்ளாதீ(?:ர்கள்|ங்க)|தொடர்புகொள்ள வேண்டாம்|தொடர்புகொள்ள வேணாம்'),'contact வேண்டாம்'],
  [words('sms பண்ண|message பண்ண|msg பண்ண|text பண்ண'),'messages'],
  [words('செய்தியும்|செய்திகளையும்|செய்திகளைப்|செய்திகள்|செய்தியை|குறுஞ்செய்திகளையும்|குறுந்தகவல்கள்|மெசேஜ்களையும்|மெசேஜும்'),'messages'],
  [words('வாட்ஸ்அப்பில்|வாட்ஸப்பில்|whatsappல்|whatsappல|whatsappil'),'whatsapp'],
  [words('அழைக்காதீ(?:ங்க(?:ள்)?|ர்கள்)|கூப்பிடாதீ(?:ங்க(?:ள்)?|ர்கள்)|அழைக்க வேண்டாம்|கூப்பிட வேணாம்|koop+ida(?:th|dh)(?:ee|i)nga|azhaikka(?:th|dh)(?:ee|i)nga'),'call வேண்டாம்'],
  [words('(?:பண்ண|செய்ய|அனுப்ப|கொள்ள|போட|அனுப்பி விட)ாதீ(?:ங்க(?:ள்)?|ர்கள்)|(?:பண்ண|செய்ய|அனுப்ப|கொள்ள|போட)ாதே|(?:pan+na|anup+pa|pod+a|seyya|kolla)(?:th|dh)(?:ee|i|eei)ng+a(?:l)?'),'வேண்டாம்'],
  [words('(?:அனுப்ப|பண்ண|செய்ய|கொள்ள|வர|போட|செல்ல|pan+na|anup+pa|send pan+na) (?:வேண்டாம்|வேணாம்|ve+n[ad]+m|ve+nda+m)|ve+nda+m|ve+na+m'),'வேண்டாம்'],
  [words('(?:அனுப்புவதை|செய்வதை|பண்ணுவதை|அனுப்புறதை|வருவதை|கொள்வதை) நிறுத்த(?:ுங்க(?:ள்)?|வும்)|niruth+ung+a'),'நிறுத்துங்க'],
  [words('(?:calls?|msgs?|messages?|sms|whatsapp)(?:கள்|களை|களும்|ம்|உம்|um|கூட)'),m=>m.match(/^[a-z]+/u)[0].replace(/um$/u,'')],
];
const replacements=forms.map(([re,value])=>[new RegExp(re.source,'giu'),value]);
function normalizeRequest(text) {
  let value=text;
  for(const [re,replacement] of replacements) value=value.replace(re,replacement);
  return value.replace(/ +/gu,' ').replace(/^[ ,]+|[ ,]+$/gu,'').replace(/\s+,/gu,',')
    .replace(/^(?:please |kindly )?i'd (?:really )?like (?:you )?to /u,'')
    .replace(/^i (?:would )?(?:like|want|need) (?:all |these |the )?(.+) (?:stopped|to stop)$/u,'stop $1')
    .replace(/^i (?:do not|don'?t) want (?:any )?more /u,'no more ')
    .replace(/^(?:எனக்கு |enakku )?(?:எந்த விதமான |எந்தவிதமான )/u,'')
    .replace(/(?:^| )(?:செய்தி|messages) (?:அனுப்புறது|அனுப்புவது|அனுப்பறதை|அனுப்புவதை) /u,' messages ')
    .replace(/^(?:whatsapp|sms) (?:pe|par|पर|ல|ல்) (?:messages|msg|text|मैसेज|संदेश)/u,'messages')
    .replace(/ (?:send|सेंड) (?=(?:mat|मत|न|band|बंद) )/u,' ')
    .replace(/^i (?:want|need|would like|'d like) you to /u,'')
    .replace(/^(?:i (?:want|wish|would like) to |i'd like to )?(?:stop receiving|stop getting) /u,'stop ')
    .replace(/^no further /u,'no more ')
    .replace(/^no (?=(?:calls?|messages?|texts?|sms|emails?|alerts?|notifications?|contact|reminders?)\b)/u,'no more ')
    .replace(/^(?:could|would|can|will) you (?:mind )?not /u,'do not ')
    .replace(/(?:^| )(?:(?:बंद|band) (?:कर|kar) (?:दें|देना|dena|dein|dijiye)|बंद कीजिए)$/u,' बंद करो').trim();
}

function withdrawal(text, standalone) {
  let request=afterAffirmative(text).replace(courtesy,'');
  const modal=/^(?:would|could|can|will) you (?:mind )?/u;
  if (modal.test(request)) request=request.replace(modal,'').replace(courtesy,'').replace(/\?$/u,'');
  request=normalizeRequest(request.replace(trailing,''));
  if (modal.test(request)) request=request.replace(modal,'').replace(/\?$/u,'');
  if (!request || /^(?:do not|don'?t|never) (?:stop|cease|discontinue|quit|unsubscribe|opt out)/u.test(request)) return false;
  request=request.replace(trailing,'').replace(/^(?:from now on|going forward|in future)[, ]+/u,'')
    .replace(/(?: (?:ever again|again|anymore|any more|from now on|in future|now|forever)){1,2}$/u,'');
  if (globalCommand.test(request)) return standalone || /^stop$/u.test(request);
  const fronted=/^(.+?)[, ]+(?:stop|discontinue|band karo|बंद करो)$/u.exec(request);
  return englishRequest(request) || nativeRequest(request) || !!(fronted && channelList(fronted[1]));
}

const independent = words('deliver|reschedule|slot|address|payment|upi|pay|link|cancel|edit|change|missed|talk|busy|available|डिलीवरी|पार्सल|भेजो|डिलीवर|लिंक|यूपीआई|பார்சல்|டெலிவரி|லிங்க்');
export function isStopCommand(text = '') {
  if(typeof text!=='string') return false;
  const direct=directText(text);
  const frames=requestFrames(direct);
  const groups=new Map();
  for(const f of frames) {
    if(!groups.has(f.group)) groups.set(f.group,[]);
    groups.get(f.group).push(f);
  }
  for(const group of groups.values()) {
    const phrase=parts=>parts.map((p,i)=>(i?` ${p.before} `:'')+p.text+(p.question?'?':'')).join('').replace(/ +,/gu,',');
    if(withdrawal(phrase(group),true)) return true;
    if(group.length<2 || group.length>32) continue;
    for (const f of group) {
    if(f.speaker!=='customer' || f.conditional || (f.question && !f.directed)) continue;
    if(/^(?:or|या|ya|அல்லது)$/u.test(f.before)) continue;
    // An independent business request does not scope its time or polarity
    // over contact. Unattached qualifiers and fragmentary negations do.
    const related=group.filter(g=>{
      if(g===f || g.conditional || g.speaker!=='customer' || /^(?:or|या|ya|அல்லது)$/u.test(g.before)) return true;
      if(g.temporary && g.negative && group.some(h=>h.shipment && h.start>g.start && h.start<f.start)) return false;
      if(/^(?:only|except|unless|until|for|during|on|if|जब|अगर)(?: |$)/u.test(g.text)) return true;
      if(!g.contact && (g.shipment || independent.test(g.text))) return false;
      if(g.temporary) return true;
      // A closing courtesy can stand alone; don't discard an entire
      // interjection just because it ends in thanks.
      if(!afterAffirmative(g.text) || words('refund|discount|cashback|coupon').test(g.text) || /^(?:thanks|thank you|धन्यवाद|நன்றி)$/u.test(g.text)) return false;
      if(!g.negative && (g.contrast || (f.contrast && g.start<f.start) || g.before===';' || (f.before===';' && g.start<f.start))) return false;
      return true;
    });
    if(related.length===1 && f.text==='stop' && !group.some(g=>g.before===';') && group.some(g=>g.shipment)) continue;
    if(related.length<group.length && withdrawal(phrase(related),false)) return true;
    }
  }
  return false;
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
