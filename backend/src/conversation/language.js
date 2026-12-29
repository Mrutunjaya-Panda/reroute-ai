import { directText, matchingText, words } from '../policies/utterance.js';
import { requestFrames } from '../policies/requestScope.js';

export const SUPPORTED_LANGUAGES = Object.freeze(['en', 'hinglish', 'hi', 'ta']);

const ALIASES = new Map([
  ['en', 'en'],
  ['en-in', 'en'],
  ['en-us', 'en'],
  ['english', 'en'],
  ['hinglish', 'hinglish'],
  ['hi', 'hi'],
  ['hi-in', 'hi'],
  ['hindi', 'hi'],
  ['ta', 'ta'],
  ['ta-in', 'ta'],
  ['tamil', 'ta'],
]);

export function normalizePreferredLanguage(value) {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  if (!key) return null;
  return ALIASES.get(key) ?? null;
}

export function needsLanguageChoice(preferred) {
  return normalizePreferredLanguage(preferred) === null;
}

export function detectScript(text) {
  if (typeof text !== 'string' || !text.trim()) return 'none';
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const hasLatin = /[a-zA-Z]/.test(text);

  const count = (hasDevanagari ? 1 : 0) + (hasTamil ? 1 : 0) + (hasLatin ? 1 : 0);
  if (count === 0) return 'none';
  if (count > 1) return 'mixed';
  if (hasDevanagari) return 'hi';
  if (hasTamil) return 'ta';
  return 'latin';
}

export function detectLanguageHint(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const lower = matchingText(text);
  if (/\b(english|inglish)\b/.test(lower)) return 'en';
  if (/\bhinglish\b/.test(lower)) return 'hinglish';
  if (/\bhindi\b|हिंदी|हिन्दी/.test(lower)) return 'hi';
  if (/\b(?:tamil|tamizh)\b|தமிழ்|தமிழில்/.test(lower)) return 'ta';

  const hi = /\p{Script=Devanagari}/u.test(text);
  const ta = /\p{Script=Tamil}/u.test(text);
  if (hi !== ta) return hi ? 'hi' : 'ta';
  if (/\b(?:naalai|naalaiku|pannunga|anuppunga|vendam|thiruppi|vanakkam)\b/.test(lower)) return 'ta';
  if (/\b(?:kal|aaj|parso[n]?|subah|dopahar|shaam|karo|nahi|haan|bhejo|chahiye|mujhe|dijiye)\b/.test(lower)) return 'hinglish';
  return null;
}

const targets = [
  ['en', words('(?:english|inglish|angrezi|angreji)(?:la|il|mein)?|अं(?:ग्रे|गरे)ज़?ी|इं(?:ग्लिश|ग्लिश्)|ஆங்கில(?:ம்|த்தில்|த்தில|த்துல|த்துக்கு)|இங்கில(?:ி|ீ)ஷ்?(?:ல|லே|இல்|ல்)?|இங்லிஷ்?ல?')],
  ['hinglish', words('hinglish(?:la|mein)?|हिंग्लिश|ஹிங்கிலிஷ்|ஹிங்லிஷ்(?:ல|ல்)?')],
  ['hi', words('(?:hindi|hindhi|hindiya)(?:la|il|mein|me)?|हिंदी|हिन्दी|(?:ஹி|இ)ந்தி(?:யில்|யில|ல|ல்|யிலே|க்கு)?')],
  ['ta', words('(?:tamil|tamizh|thamizh|thamil)(?:il|la|le|ula|ilaye|mein)?|तमिल|तमिळ|தமிழ்(?:ல|லே|லேயே|லயே|ல்தான்)?|தமிழி(?:ல்|ல|லே|லேயே|ற்கு)|தமிழுக்கு|தமிழாக')],
];
const speech=words('speak|reply|respond|answer|chat|talk|continue|write|communicate|converse|message|text|send|type|switch|change|use|keep|make|move|speaking|talking|writing|chatting|replying|bol(?:o|na|iye|iyeगा|iyein|en)|likh(?:o|na|iye|ein)|bata(?:o|iye|na)|samjha(?:o|iye)|bhej(?:o|na|iye)|karo|karna|kijiye|kariye|karein|do|dijiye|dein|बोल(?:ो|ना|िए|िये|ें|िएगा)|लिख(?:ो|ना|िए|िये|ें|िएगा)|बताइए|बताओ|बताएं|बताएँ|भेज(?:ो|ना|िए|िये|ें)|कर(?:ो|ना|िए|िये|ें)|कीजि(?:ए|ये)|दीजि(?:ए|ये)|दो|दें|बदलें|பேச(?:ுங்க(?:ள்)?|வும்|ு|லாமா|லாம்|முடியுமா|லாமே)?|எழுத(?:ுங்க(?:ள்)?|வும்|ு)?|சொல்ல(?:ுங்க(?:ள்)?|வும்|ு)?|அனுப்ப(?:ுங்க(?:ள்)?|வும்|ு)?|தாருங்கள்|தாங்க|கொடுங்க(?:ள்)?|கொடுக்கவும்|மாற்று(?:ங்க(?:ள்)?)?|மாற்றவும்|பண்ணுங்க(?:ள்)?|செய்யவும்|தொடரவும்|pes(?:unga|u|alaam|alama|avum|a)|soll(?:unga|u|avum)|pan+nung+a|anup+pung+a|maathunga');
const preference=words("i (?:would )?(?:prefer|want|need|choose|like)|i'd (?:prefer|like)|my (?:preferred language|preference|choice) is|works for me|is (?:better|easier|fine)|chahiye|pasand hai|चाहिए|पसंद है|வேண்டும்|வேணும்|venum|பிடிக்கும்");
const context=words('conversation|language|chat|communication|repl(?:y|ies)|responses?|messages?|texts?|updates?|answers?|instructions?|it|this|our|your|my|all|the|future|further|here|for|in|to|with|me|us|from now on|from now|going forward|now|onwards|instead|only|just|please|plz|pls|kindly|thanks|thank you|actually|can you|could you|would you|will you|can we|could we|let us|let\'s|in future|mujhe|mujhse|aap|aapko|kya|mein|mai|main|me|hi|se|ab|aage|sirf|bas|zara|thoda|ji|na|yaar|bhai|baat|baatein|jawab|jawaab|bhasha|kar|sakte|ho|hain|dijiye|मुझे|मुझसे|आप|क्या|में|ही|से|अब|आगे|सिर्फ|बस|ज़?रा|जी|ना|बात|बातचीत|जवाब|उत्तर|भाषा|कर|सकते|हैं|हो|कृपया|प्लीज़?|எனக்கு|என்னிடம்|என்னோடு|இனி|இனிமேல்|இனிமே|மட்டும்|தான்|பதில்|பதிலை|செய்தி|தயவுசெய்து|தயவு செய்து|கொஞ்சம்|முடியுமா|ல|ல்|யில்|la|il|enakku|enaku|konjam|inime[l]?|mattum|pathil|badhil|mudiyuma');
const rejection=words('not|no|nahi+n?|nhi|नहीं|नही|வேண்டாம்|வேணாம்|vendam|venam');
function without(text,re) {return text.replace(new RegExp(re.source,'giu'),' ').replace(/ +/gu,' ').trim();}

// A target with a locative marks the medium of this conversation, not
// merely knowledge of a language. Remove the target before parsing the verb.
const ability=words('(?:baat(?:cheet)? kar|bol|likh|bata|samjha|jawaa?b de|reply kar|chat kar) sak(?:te|ti) (?:ho|hai[n]?)|(?:बात(?:चीत)? कर|बोल|लिख|बता|समझा|जवाब दे|उत्तर दे) सक(?:ते|ती) (?:हो|हैं|है)');
function speechQuestion(phrase,name,rest) {
  if(!ability.test(rest)) return false;
  const medium=new RegExp(`(?:${name.source}) (?:mein|me|main|में)(?: |$)`,'u');
  if(!medium.test(phrase) && !words('mujhse|मुझसे|please|कृपया|ham|hum|हम|baat|बात').test(rest)) return false;
  const residue=without(rest,ability);
  return !without(without(residue,words('hum|ham|हम|tum|तुम|mere saath|मेरे साथ|mujh se|मुझ से')),context);
}

function choiceFrame(frame,choices,rejected) {
  if(frame.speaker!=='customer' || frame.conditional) return false;
  let phrase=frame.text.replace(/^(?:yes|ok|okay|sure|haan|हाँ|जी|சரி|ஆம்) /u,'');
  // A rejected option next to a positive one need not have punctuation.
  for(const [language,name] of targets) {
    const hit=name.exec(phrase);
    if(!hit) continue;
    const left=phrase.slice(0,hit.index).trim(),right=phrase.slice(hit.index+hit[0].length).trim();
    const neg=rejection.exec(right);
    if((neg?.index===0 && (!left || !right.slice(neg[0].length))) || /^(?:not|no|anything but)$/u.test(left)) {
      rejected.add(language);
      phrase=neg?.index===0 ? `${left} ${right.slice(neg[0].length)}`.trim() : right;
    }
  }
  const hits=targets.filter(([,name])=>name.test(phrase));
  if(!hits.length) return !phrase;
  if(hits.length>1 || rejection.test(phrase)) return false;
  const [[language,name]]=hits;
  const rest=without(phrase,name).replace(/^(?:i |we )(?:speak|write|talk|use|understand)\b/u,'incidental');
  if(speechQuestion(phrase,name,rest)) {
    choices.add(language);
    return true;
  }
  const request=speech.test(rest) || preference.test(rest);
  if(without(without(without(rest,preference),speech),context)) return false;
  if(!request && rest && !/^(?:(?:in|only|please|pls|plz|kindly|just|instead|thanks|me|mein|hi|mujhe|में|ही|मुझे|प्लीज़?|कृपया|la|il|எனக்கு|மட்டும்|தயவுசெய்து) ?)+$/u.test(rest)) return false;
  choices.add(language);
  return true;
}

// Keep the raw spans separately: matching and removing a language request
// must never lowercase or normalize an address value.
export function languageRequest(text = '') {
  const raw = typeof text === 'string' ? text : '';
  const view = directText(raw);
  const choices = new Set();
  const rejected = new Set();
  const frames=requestFrames(raw);
  let remaining = '';
  let end=null;
  for(const [i,frame] of frames.entries()) {
    const label=i && frame.before===':' && words('address|street|city|landmark|name|flat|road|area').test(frames[i-1].text);
    const prior=frames[i-1],next=frames[i+1];
    const governed=prior?.group===frame.group && !frame.contrast && prior.negative && !rejected.size &&
      (speech.test(prior.text) || /^(?:don'?t|do not|not|no|मत|नहीं)$/u.test(prior.text));
    const qualified=next?.group===frame.group && !next.contrast && (next.conditional || /^(?:not now|never mind|actually no|मत|नहीं|வேண்டாம்)$/u.test(next.text));
    if(!label && !governed && !qualified && choiceFrame(frame,choices,rejected)) continue;
    if(/^(?:please|kindly|pls|thanks|thank you|कृपया|தயவுசெய்து)$/u.test(frame.text)) continue;
    if(end!==null) remaining+=raw.slice(frames[i-1].end,frame.start);
    remaining+=frame.original;
    end=frame.end;
  }
  if(end===frames.at(-1)?.end) remaining+=raw.slice(end);
  const [choice] = choices;
  // Removing a switch must not turn one side of a disjunction into a command.
  const conflict = choices.size>1 || rejected.has(choice) ||
    (choices.size>0 && words('or|या|ya|அல்லது').test(view));
  const target = !conflict && choice || null;
  return {target, conflict, rejected, remaining:target ? remaining.trim() : raw,
    mentioned:targets.some(([, name])=>name.test(view)) || view.includes('quoted')};
}

export function languageSelection(text) {
  const {target,remaining}=languageRequest(text);
  return remaining ? null : target;
}

export function selectInitialLanguage({ preferred, text } = {}) {
  const request = languageRequest(text);
  if (request.target) return {language:request.target,requiresChoice:false};
  const norm = normalizePreferredLanguage(preferred);
  if (norm) return { language: norm, requiresChoice: false };

  const hint = !request.mentioned && detectLanguageHint(text);
  if (hint) return { language: hint, requiresChoice: false };

  return { language: 'en', requiresChoice: true };
}

export function switchLanguage({ current = 'en', text, explicit, request=languageRequest(text), allowHint=true } = {}) {
  const exp = normalizePreferredLanguage(explicit);
  if (exp) return exp;

  // A choice can accompany an edit. Keep the full turn for intent parsing.
  const view = directText(text);
  if (request.target) return request.target;
  // One acknowledgement or a language name inside an address is not a switch.
  if (!allowHint || request.mentioned ||
      /^(?:haan(?: ji)?|theek hai|ji|हाँ|हां|जी|ठीक है|ஆம்|சரி|ஆமாம்)[.!।?]*$/u.test(view)) {
    return normalizePreferredLanguage(current) ?? 'en';
  }
  const hint = detectLanguageHint(view.replace(/^(?:हाँ|हां|जी|ठीक है|ஆம்|சரி|ஆமாம்)\s*[,;:]\s*/u, ''));
  if (hint) return hint;

  return normalizePreferredLanguage(current) ?? 'en';
}
