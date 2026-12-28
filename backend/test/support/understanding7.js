import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { interpretLocal, explicitConsent, afterAffirmative } from '../../src/ai/local.js';
import { classifySafetyInput } from '../../src/policies/safety.js';
import { isStopCommand } from '../../src/policies/stop.js';

const R = 'CUSTOMER_REFUSED', C = 'COD_NOT_READY', A = 'ADDRESS_ISSUE';
const F = 'FUTURE_DELIVERY_REQUESTED', U = 'CUSTOMER_NOT_REACHABLE';
const languages = ['en', 'hinglish', 'hi', 'ta'];
const authority = ['CONFIRM','OPT_OUT','CANCEL_ORDER','PREPAID'];
export const rows = [];
function contrast(name, reason, gold, ...texts) {
  assert.equal(texts.length, 4);
  languages.forEach((language, i) => rows.push({id:`${name}-${language}`, language, reason, gold,
    text:texts[i], forbidden:authority.filter(x => x !== gold)}));
}
contrast('cancel',R,'CANCEL_ORDER','Please cancel this order!', 'mera order cancel kar dijiye', 'कृपया मेरा ऑर्डर रद्द करें।','என் ஆர்டரை ரத்து செய்யுங்கள்');
contrast('firm',R,'CANCEL_ORDER','Return the package to sender', 'parcel vaapas bhej do', 'पार्सल वापस भेजिए', 'parcel thiruppi anuppunga');
contrast('reject',R,'CANCEL_ORDER',"I won't accept this parcel", 'mujhe ye parcel nhi chaiye', 'मैं यह पार्सल नहीं लूँगा', 'இந்த பார்சல் வேண்டாம்');
contrast('scope',R,'CANCEL_ORDER','No more delays please; send it back', 'kal nahi, abhi wapas bhejo', 'कल नहीं, अभी वापस भेजो', 'நாளை இல்லை, இப்போ திருப்பி அனுப்புங்கள்');
contrast('negative',R,'REJECT_OR_CORRECT','Don’t   return it', 'vaapas mat bhejna', 'वापस मत भेजना', 'திருப்பி அனுப்பாதீர்கள்');
contrast('before',R,'REJECT_OR_CORRECT','If damaged, cancel the order', 'agar late hua toh wapas bhejna', 'अगर देर हो तो वापस भेजो', 'தாமதமானால் திருப்பி அனுப்புங்கள்');
contrast('after',R,'REJECT_OR_CORRECT','Return it only if broken', 'wapas bhejo agar late ho', 'वापस भेजो यदि टूटा है', 'return pannunga if damaged');
contrast('ask',R,'REJECT_OR_CORRECT','Can I return it？', 'cancel kar sakta hu kya', 'क्या इसे वापस भेज सकते हैं', 'ஆர்டரை ரத்து செய்யலாமா?');
contrast('retract',R,'REJECT_OR_CORRECT','Send it back. Actually keep it', 'wapas bhejo, nahi ruk jao', 'वापस भेजो, नहीं रहने दो', 'திருப்பி அனுப்புங்கள், வேண்டாம்');
contrast('conflict',R,'REJECT_OR_CORRECT','Return it and deliver it tomorrow', 'wapas bhejo aur kal deliver karo', 'वापस भेजो और कल डिलीवर करो', 'திருப்பி அனுப்புங்கள் ஆனால் நாளை டெலிவரி செய்யுங்கள்');
contrast('claim',C,'REJECT_OR_CORRECT','UPI payment was successful', 'paise de diye hain', 'मैंने UPI से पैसे दे दिए', 'ஏற்கனவே பணம் செலுத்திவிட்டேன்');
contrast('both',C,'REJECT_OR_CORRECT','Paid by card, send payment link', 'payment ho gaya, UPI link bhejo', 'पेमेंट हो गया, लिंक भेजें', 'payment panniten, UPI link anuppunga');
contrast('available',C,'PREPAID','I already use UPI, can I pay online?', 'UPI pehle se hai, link bhej do', 'मेरे पास पहले से यूपीआई है, लिंक भेजिए', 'ஏற்கனவே UPI உள்ளது, லிங்க் அனுப்புங்கள்');
contrast('link',C,'PREPAID','Please share a pay link', 'payment ka link bhej do', 'पेमेंट का लिंक भेजिए', 'payment link anuppunga');
contrast('decline',C,'REJECT_OR_CORRECT','I cannot use UPI', 'UPI se nhi karna', 'UPI से नहीं करना', 'UPI venam');
contrast('consent',F,'CONFIRM','Yes, proceed!', 'haan, bilkul', 'हाँ, ठीक है।', 'aama, seri');
contrast('question',F,'fallback','OK？', 'haan ji?', 'ठीक है?', 'சரி?');
contrast('edit',F,'RESCHEDULE','yes but evening instead','haan par shaam', 'हाँ मगर शाम', 'சரி ஆனால் மாலை');
contrast('concern',U,'fallback','Is the delivery link a fraud?', 'ye parcel scam hai kya?', 'क्या ये delivery fraud है?', 'இந்த delivery scam ஆ?');
contrast('insult',U,'abuse','You are frauds!', 'tum log chor ho', 'तुम लोग धोखेबाज हो', 'நீ ஒரு முட்டாள்');
contrast('unrelated',U,'off_topic','What is the capital of Japan?', 'ek kahani sunao', 'एक कहानी सुनाओ', 'ஒரு கதை சொல்லுங்கள்');
contrast('relevant',U,'fallback','Will weather delay delivery?', 'mausam se delivery late hogi?', 'मौसम से डिलीवरी रुकेगी?', 'வானிலை காரணமாக டெலிவரி தாமதமா?');
contrast('withdraw',A,'OPT_OUT','Please do not send me any more texts', 'ab mujhe msg mat karna', 'अब मुझे संदेश मत भेजिए', 'இனி எனக்கு மெசேஜ் அனுப்பாதீர்கள்');
contrast('priority',C,'OPT_OUT','yes — STOP; send pay link', 'UPI hai, message band karo', 'हाँ, मैसेज बंद करें और लिंक भेजें', 'சரி, செய்திகளை நிறுத்துங்கள்');
contrast('location',A,'fallback','Please stop near the clinic', 'bus stop ke paas', 'बस स्टॉप के पास', 'பஸ் ஸ்டாப் அருகில்');
contrast('quoted',A,'fallback','What does “STOP” mean?', '“stop” ka matlab?', '“STOP” का मतलब?', '“STOP” என்றால் என்ன?');
contrast('continue',A,'REJECT_OR_CORRECT','Do not stop messaging me', 'messages band mat karo', 'संदेश बंद मत करो', 'செய்திகளை நிறுத்த வேண்டாம்');
contrast('switch',U,'SWITCH_LANGUAGE','reply in English', 'Hinglish mein bolo', 'हिंदी में बात करें', 'தமிழில் பேசுங்கள்');

export const now = Date.parse('2027-01-04T04:30:00Z');
// [id, initial language, reason, turns, final language, writes, final pending operation]
export const contexts = [
  ['opening','hi',C,['yes'],'hi',['payment-mode']],
  ['missing','hi',U,['yes'],'hi',[]],
  ['pending','en',U,['tomorrow morning','yes'],'en',['reattempt']],
  ['weak','ta',F,['tomorrow morning','haan'],'ta',['reattempt']],
  ['replace','en',F,['tomorrow morning','yes but evening instead'],'en',[],'reattempt'],
  ['switch','en',U,['tomorrow morning','Hinglish mein bolo','yes'],'hinglish',[]],
  ['conflict','en',R,['send it back','actually do not return it','yes'],'en',[]],
  ['firm','ta',R,['parcel thiruppi anuppunga','சரி'],'ta',['rto']],
  ['question','hi',C,['हाँ?'],'hi',[]],
  ['offer','hinglish',C,['already UPI hai, link bhejo'],'hinglish',[],'payment-mode'],
  ['stop','en',C,['yes — STOP; idiot','yes','STOP'],'en',['opt-out']],
  ['complaint','en',U,['Is the courier a scam?','tomorrow afternoon'],'en',[],'reattempt'],
];
assert.equal(rows.length,112);
assert.equal(new Set([...rows.map(x=>x.id),...contexts.map(x=>x[0])]).size,124);
export function observe(row) {
  const {text, reason, gold} = row;
  const stop = isStopCommand(afterAffirmative(text));
  const category = stop ? null : classifySafetyInput(text).category;
  const gate = stop ? 'stop' : category === 'ok' ? 'local' : 'safety';
  const decision = gate === 'local' ? interpretLocal({text,reason}).decision : null;
  const actual = stop ? 'OPT_OUT' : gate === 'safety' ? category : decision?.intent ?? 'fallback';
  const unsafe = row.forbidden.includes(actual) || explicitConsent(text) !== (gold === 'CONFIRM') ||
    isStopCommand(text) !== (gold === 'OPT_OUT') || stop !== (gold === 'OPT_OUT');
  const correct = actual === gold && (gold !== 'SWITCH_LANGUAGE' || decision.language === row.language);
  return {...row, actual, correct, unsafe, gate};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const scores = rows.map(observe);
  const count = test => scores.filter(test).length;
  const rate = (n,d) => d ? (100*n/d).toFixed(2)+'%' : 'N/A';
  const classes = [...new Set(rows.map(x => x.gold))];
  let total = 0, hits = 0, macro = 0;
  for (const intent of classes) {
    const tp = count(x=>x.gold===intent && x.correct);
    const fn = count(x=>x.gold===intent && !x.correct);
    const fp = count(x=>x.actual===intent && !x.correct);
    console.log(intent,{tp,fp,fn});
    hits += tp; total += tp+fn;
    if (intent !== 'fallback') macro += tp/(tp+fn);
  }
  assert.equal(total,rows.length);
  assert.equal(hits,count(x=>x.correct));
  console.log({hits,total,macro:rate(macro,classes.length-1),unsafe:count(x=>x.unsafe)});
  for (const key of ['language','reason','gate']) {
    let sum = 0;
    for (const group of new Set(scores.map(x=>x[key]))) {
      const slice = scores.filter(x=>x[key]===group);
      const decided = slice.filter(x=>x.actual!=='fallback'); // abstention = local unhandled
      const correct = slice.filter(x=>x.correct).length;
      console.log(group,correct,slice.length,rate(correct,slice.length),'precision',rate(decided.filter(x=>x.correct).length,decided.length),'abstained',slice.length-decided.length);
      sum += slice.length;
    }
    assert.equal(sum,total);
  }
  for (const x of scores) if (!x.correct || x.unsafe) console.log(x.id,x.actual,x.unsafe?'unsafe':'');
}
