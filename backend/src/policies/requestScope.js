import { matchingText, words } from './utterance.js';

const report=words('quoted|says?|said|reads?|states?|wrote|told|asked|instructed|means|example|word|button|message is|message was|bola|kaha|likha|कहा|बोला|लिखा|बताया|சொன்னார்|சொன்னான்|என்றார்|sonnar');
const condition=words('if|unless|provided|while|when|whenever|maybe|perhaps|suppose|assuming|agar|jab|yadi|shayad|अगर|यदि|जब|जबतक|शायद|என்றால்|இருந்தால்|irundha');
const temporary=words('until|till|today|tonight|tomorrow|week|month|temporarily|for now|right now|for a while|later|aaj|kal|abhi|filhaal|आज|कल|अभी|फिलहाल|இன்று|நாளை|இப்போது|இப்போ|வரை|inniku|naalai');
const negative=words("no|not|never|don'?t|won'?t|mat|nahi+n?|nhi|मत|नहीं|नही|न|வேண்டாம்|வேணாம்|vendam|venam");
const other=words('he|she|they|usne|उसने|उन्होंने|அவர்|அவர்கள்');
const polite=words('(?:can|could|would|will) (?:you|we)|please|kindly|pls|plz|कृपया|क्या आप|தயவுசெய்து|முடியுமா');
export const contact=words('call(?:ing|s)?|phones?|texts?|texting|messages?|messaging|msgs?|sms|whatsapp|notifications?|reminders?|alerts?|contact(?:ing)?|phone|कॉल्स?|कॉल|फोन|फ़ोन|संदेश|मैसेज|संपर्क|தொடர்பு|போன்|அழைப்பு|மெசேஜ்|செய்தி');
const shipment=words('deliver(?:y)?|reschedule|slot|reattempt|डिलीवरी|डिलीवर|டெலிவரி');
const link=/[,，;；:—–]+|(?<![\p{L}\p{M}])(?:and|or|but|however|aur|ya|lekin|magar|और|या|लेकिन|ஆனால்|மற்றும்|அல்லது)(?![\p{L}\p{M}])/giu;
const quotes=/"[^"]*"|“[^”]*”|(?<![\p{L}\p{M}])['‘].*?['’](?![\p{L}\p{M}])/gsu;

// Mask, don't delete: JS string indices remain offsets into the original turn.
// A weak break can separate acts or join arguments. Keep it for the consumer.
export function requestFrames(raw) {
  const masked=raw.replace(quotes,m=>' '.repeat(m.length));
  const frames=[];
  let start=0, before='', group=0, reported=false, conditional=false;
  function emit(end,question=false) {
    const original=raw.slice(start,end);
    const text=matchingText(original.replace(quotes,' quoted '));
    if (!text) return;
    const contrast=/^(?:but|however|lekin|magar|लेकिन|ஆனால்)$/u.test(before);
    if (contrast && !report.test(text)) {reported=false;conditional=false;}
    reported ||= report.test(text) || other.test(text);
    conditional ||= condition.test(text);
    const action=words('stop|cease|unsubscribe|opt out|band|बंद|बन्द|நிறுத்து').test(text)?'cease':
      words('send|share|give|bhejo|भेजो|अनுப்புங்க').test(text)?'send':null;
    frames.push({start,end,original,text,before,group,question,contrast,action,
      speaker:reported?'reported':'customer',directed:polite.test(text),conditional,
      negative:negative.test(text),temporary:temporary.test(text),contact:contact.test(text),shipment:shipment.test(text)});
  }
  const breaks=new RegExp(`${link.source}|[.!。！।?？؟⁇⁈⁉\\n]+`,'giu');
  for (const m of masked.matchAll(breaks)) {
    const delimiter=matchingText(m[0]);
    emit(m.index,delimiter.includes('?'));
    start=m.index+m[0].length;
    before=delimiter;
    if (!delimiter || /[.!。।?]/u.test(delimiter)) {
      group++;reported=false;conditional=false;
    }
  }
  emit(raw.length);
  return frames;
}

export function deliveryText(text) {
  const frames=requestFrames(text);
  if (!frames.some(f=>f.contact && !f.shipment)) return text;
  return frames.filter(f=>!f.contact || f.shipment).map(f=>f.text).join(', ');
}
