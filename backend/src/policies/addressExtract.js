// Local only. Preserve spelling and order; normalize digits, not place names.
const labels = {
  house: 'house|flat|plot|door|building|unit|apartment no|ghar|makaan|makan|मकान|घर|फ्लैट|வீட்டு|வீடு|கதவு|பிளாட்',
  addressLine: 'address line ?1?|line ?1|street|road|gali|address|pata|पता|गली|தெரு|முகவரி',
  landmark: 'land ?mark|near(?: to)?|opp\\.?|opposite|behind|beside|next to|in front of|across from|close to|adjacent to|paas|ke paas|ke saamne|ke samne|ke peeche|लैंडमार्क|लैंड मार्क|के पास|के सामने|के पीछे|पास|अगल|அடையாளம்|அருகில்|அருகே|எதிரே|பின்னால்',
  city: 'city|shehar|shahar|शहर|நகரம்|ஊர்',
  pin: 'pin(?: ?code)?|postal code|पिन(?: ?कोड)?|பின்(?: ?கோடு)?|பின்கோடு|அஞ்சல் குறியீடு|அஞ்சல் எண்',
};
const boundary='(?=[ .:#=–-]|$)';
const marker=new RegExp(`^(?:${Object.entries(labels).map(([key,label])=>`(?<${key}>${label})`).join('|')})${boundary}`, 'iu');
const inline=new RegExp(`(?<!address) +(?=(?:(?:${labels.pin}|${labels.landmark}|address line ?1|line ?1)${boundary}|(?:${labels.city}|${labels.addressLine}) *[:=]))`,'iu');
const suffix=/ +(?:(?:ke|के|க்கு) +)?(?:paas|pas|saamne|samne|peeche|पास|सामने|पीछे|அருகில்|அருகே|எதிரே|பின்னால்)$/iu;
const road=/(?<![\p{L}\p{M}])(?:road|rd|lane|ln|street|st|avenue|ave|marg|main|cross|path|gali|gully|parkway|highway|expressway)(?![\p{L}\p{M}])|रोड|सड़क|मार्ग|गली|மார்க்கம்|சாலை|தெரு|வீதி/iu;
const locality=/\b(?:nagar|colony|enclave|society|residency|layout|block|sector|phase|extension|bazaar|chowk|puram|gardens?|apartments?|towers|vihar|park|complex|market)\b|नगर|कॉलोनी|बाजार|सेक्टर|ब्लॉक|நகர்|பகுதி/iu;
const landmarkEnd=/(?:\b(?:hospital|school|bank|temple|mall|church|mosque|station|park|market|college|tower|gate|clinic|office|library|museum)|स्कूल|मंदिर|अस्पताल|बैंक|பள்ளி|கோவில்|மருத்துவமனை)$/iu;
const lineEnd=new RegExp(`(?:${road.source}|${locality.source})$`,'iu');
const pinChoice=new RegExp(`(?:^| )(?:(?:${labels.pin})[ :=-]+)?\\d{3}[ -]?\\d{3} (?:or|ya|या|அல்லது) (?:(?:${labels.pin})[ :=-]+)?\\d{3}[ -]?\\d{3}$`,'iu');
const pinBoundary=new RegExp(` +(?=(?:${labels.pin})${boundary})`,'iu');
const cityChoice=new RegExp(`^(?:${labels.city})[ :=-]+[\\p{L}\\p{M}]+ (?:or|ya|या|அல்லது) [\\p{L}\\p{M}]+$`,'iu');
const cityLabelEnd=new RegExp(`(?:^| )(?:${labels.city})[ :=-]*$`,'iu');
const unrelated=/\b(?:otp|order|phone|mobile|contact|amount|rupees|rs|inr|pay|payment|cod|awb|tracking|ref|password|verification|security|parcel|call|tel|cash|transaction|upi)\b|₹|ओटीपी|मोबाइल|फोन|ऑर्डर|रुपये|தொலைபேசி|மொபைல்|ஆர்டர்|ரூபாய்/iu;
const disputed=/\b(?:or|ya|wrong|incorrect|galat|nahi|nahin|not|either|maybe|instead|unsure|unknown|probably|perhaps|guess|think|possibly|shayad|if|unless)\b|(?:^| )(?:या|नहीं|गलत|ग़लत|शायद|அல்லது|தவறு|இல்லை|ஒருவேளை)(?: |$)|\?/iu;
const chatter=/^(?:no|yes|ok|okay|thanks?|please|dont|don't|never|cancel|stop|sorry|nahi|nahin|haan|नहीं|हाँ|இல்லை|ஆம்|i|we|you|can|could|will|why|help|confirm|correct|skip|refuse|forget|leave|nothing|same)(?: |$)/iu;
const number=/^((?:[a-z]{1,3}[-/]|[a-z] ?)?\d{1,5}[a-z]?(?:[-/](?:\d{1,5}[a-z]?|[a-z]))*)(?: +(.+))?$/iu;
const houseLabel=/^(?:(?:ka|का) +)?(?:number|no|num|नंबर|नं|नम्बर|எண்)[ .:#=-]+/iu;
const alternative=/(?:^|[ ,;])(?:or|ya|या|அல்லது)(?=[ ,;]|$)/iu;
const conversation=/\b(?:think|guess|thanks?|thank you|please|but|also|probably|tomorrow|yesterday|later|ignore|forget|wait|what|why|where|should|could|would|might|going|want|need|tell|sorry)\b|धन्यवाद|शायद|நன்றி/iu;
const digits=s=>s.replace(/[०-९௦-௯]/gu,c=>String(c.charCodeAt(0)-(c>='௦'?0xbe6:0x966)));
const clean=s=>s.trim().replace(/[.!।]+$/u,'').replace(/ (?:hai|है|हैं|please|होगा|தான்)$/iu,'').trim();

function fragments(input,existingCity) {
  const parts=[];
  const clauses=input.split(/[,;\n।|]+/u).flatMap(s=>s.split(pinBoundary)).map(clean).filter(Boolean);
  for(let [index,part] of clauses.entries()) {
    if(cityChoice.test(part)){parts.push('city');continue;}
    // Split a trailing bare PIN only behind address evidence, never arbitrary prose.
    const tail=/ +(?:- *)?(\d{3}[ -]?\d{3})$/.exec(part);
    const prefix=tail ? part.slice(0,tail.index) : part;
    const tag=marker.exec(part)?.groups;
    const end=existingCity?.trim();
    const endsCity=end && prefix?.toLowerCase().endsWith(' '+end.toLowerCase());
    const splitPin=tail && !unrelated.test(part) && !tag?.pin && !disputed.test(part) &&
        (road.test(prefix)||locality.test(prefix)||suffix.test(prefix)||tag?.landmark||tag?.city||
         prefix.toLowerCase()===existingCity?.toLowerCase() || endsCity && suffix.test(prefix.slice(0,-end.length).trim()));
    if(splitPin) part=prefix;
    // A trailing shipment city before a PIN is its own component, not
    // part of the preceding landmark or street.
    const beforePin=splitPin || marker.exec(clauses[index+1]??'')?.groups.pin || /^\d{6}$/.test(clauses[index+1]??'');
    const cityTail=beforePin && endsCity && !disputed.test(part) &&
      !marker.exec(part)?.groups.city && !cityLabelEnd.test(part.slice(0,-end.length));
    if(cityTail)part=part.slice(0,-end.length).trim();
    if(suffix.test(part)) {
      let stem=part.replace(suffix,'');
      // Postpositions bind to the landmark, not an adjacent road/locality.
      if(!tag?.landmark && (road.test(stem)||locality.test(stem)) && landmarkEnd.test(stem)){
        const words=stem.split(' ');
        const boundary=words.slice(0,-2).findLastIndex(word=>lineEnd.test(word));
        if(boundary>=0){parts.push(words.slice(0,boundary+1).join(' '));stem=words.slice(boundary+1).join(' ');}
      }
      part=tag?.landmark ? stem : 'near '+stem;
    }
    for(const field of part.split(inline)) {
      // A city label may follow a landmark value but cannot start its name.
      const lm=marker.exec(field);
      const city=lm?.groups.landmark && new RegExp(`^(.+?) +((?:${labels.city}) +.+)$`,'iu').exec(field.slice(lm[0].length).trim());
      if(city) parts.push(`${lm[0]} ${city[1]}`,city[2]);
      else if(lm?.groups.landmark && beforePin && !cityTail && !landmarkEnd.test(field) &&
        field.split(' ').some(word=>landmarkEnd.test(word))){
        // An unlabelled place trailing a complete landmark might be another city.
        parts.push('landmark','city');
      }else parts.push(field);
    }
    if(cityTail)parts.push(prefix.slice(-end.length));
    if(splitPin) parts.push(tail[1].replace(/\D/g,''));
  }
  return parts;
}

const reset=()=>({house:'',addressLine:'',landmark:'',pin:'',city:undefined});
// An absent key means retain; an empty value explicitly invalidates a field.
function parseEdit(text, previous={}, existingCity, prompt=null) {
  if(typeof text!=='string') return null;
  const raw=digits(text.normalize('NFC')).replace(/[^\S\n]+/gu,' ').trim();
  if(/\b(?:ignore|forget|discard|withdraw|cancel|scratch that|never mind|nevermind|undo|rehne do|mat badlo|do not use|don't use|do not change|don't change)\b|रहने दो|मत बदल|வேண்டாம்|மாற்றாத/iu.test(raw))
    return reset();
  const add=/^(?:please )?(?:add|append|also include|include) (.+)$/iu.exec(clean(raw));
  if(add){
    const part=add[1],line=previous.addressLine;
    if(!line||!locality.test(part)||disputed.test(part)||unrelated.test(part)||marker.test(part)||conversation.test(part)||
       !/^[\p{L}\p{M}\d -]{2,60}$/u.test(part)||/\b(?:and|but|to|thanks|please|also|then|now)\b|\d{6}/iu.test(part)) return {addressLine:''};
    const repeated=line.split(', ').some(s=>s.toLowerCase()===part.toLowerCase());
    const category=/^(block|sector|phase|ब्लॉक|सेक्टर|பகுதி) /iu.exec(part)?.[1];
    if(!repeated&&category&&line.toLowerCase().includes(category.toLowerCase()+' '))return {addressLine:''};
    return {addressLine:repeated?line:`${line}, ${part}`};
  }
  // A bare reply only fills the slot actually asked for. A named edit wins.
  const answer=clean(raw);
  if(/^no$/iu.test(answer))return null;
  if(prompt&&!marker.test(answer)&&!suffix.test(answer)&&!chatter.test(answer)&&!disputed.test(answer)&&!unrelated.test(answer)&&!conversation.test(answer)){
    if(prompt==='pin'&&/^\d{3}[ -]?\d{3}$/.test(answer))return {pin:answer.replace(/\D/g,'')};
    if(prompt==='house'&&number.exec(answer)?.[1]===answer)return {house:answer};
    if(prompt==='landmark'&&!road.test(answer)&&/^[\p{L}][\p{L}\p{M} .’-]{1,79}$/u.test(answer)&&
      landmarkEnd.test(answer))return {landmark:answer};
    if(prompt==='addressLine'&&(road.test(answer)||locality.test(answer))&&!/[,;:]/u.test(answer)&&!number.test(answer))return {addressLine:answer};
  }
  const replacement=/\b(?:new|replace|different|change|update|naya) (?:my |the )?(?:delivery )?(?:address(?! line)|pata)\b|नया पता|புதிய முகவரி/iu.test(raw);
  const input=raw
    .replace(/^(?:(?:no|actually|but|yes|sorry|please|kindly|lekin|नहीं|लेकिन|ஆனால்|இல்லை|correction)[,: ]+)+/iu,'')
    .replace(/^(?:(?:can|could|would) you )?(?:please |kindly )?(?:deliver|send) (?:it |this |the (?:order|parcel|shipment|package) )?(?:to|at) /iu,'')
    .replace(/^(?:(?:can|could|would) you )?(?:please )?(?:change|correct|update|replace|set) (?:the |my |this )?/iu,'')
    .replace(/^(?:my |mera |meri |मेरा |मेरी |என் )?(?:new |naya |नया |புதிய )?(?:delivery |shipping )?(?:address(?! line)|pata|पता|முகவரி)(?: (?:is|to|as|है))?[ :=-]+/iu,'')
    // Only a complete, isolated pair of postal alternatives disputes just PIN.
    .replace(pinChoice,', PIN');
  const disputedField=marker.exec(input.replace(/^(?:wrong|incorrect|galat|गलत|தவறு) /iu,''));
  if(disputedField && disputed.test(input) && !/[,;\n]/.test(input)) {
    return {[Object.keys(disputedField.groups).find(k=>disputedField.groups[k])]:''};
  }
  const edit={}, conflicts=new Set();
  let unexplained=false;
  const put=(key,value)=>{
    const bad=disputed.test(value)||chatter.test(value)||conversation.test(value)||unrelated.test(value)||/\d{6}/.test(value)&&key!=='pin';
    if((key in edit && edit[key]!==value) || disputed.test(value)) conflicts.add(key);
    edit[key]=bad || conflicts.has(key) ? '' : value;
  };
  const parts=fragments(input,existingCity);
  const noise=unrelated.test(raw);
  const evidence=parts.some(p=>road.test(p)||locality.test(p)||marker.test(p));
  const property=parts.some(p=>road.test(p)||locality.test(p)||marker.exec(p)?.groups.addressLine);
  const solicited=previous.house && previous.addressLine && previous.landmark;
  const barePinAllowed=property || !!solicited && (parts.length===1 || parts.some(p=>marker.exec(p)?.groups.pin));
  for(const [index,chunk] of parts.entries()) {
    const tag=marker.exec(chunk);
    const key=tag && Object.keys(tag.groups).find(k=>tag.groups[k]);
    let value=clean(chunk.slice(tag?.[0].length??0).replace(/^[ .:#=–-]+/u,'').replace(/^(?:is|to|as|hai|है) /iu,''));
    if(unrelated.test(chunk) || (!key && /^\d+$/.test(value) && unrelated.test(parts[index-1]??''))) {
      if(key) put(key,'');
      continue;
    }
    if(!key && noise) continue;
    if(key==='pin'||!key && barePinAllowed && (/^\d{5,}$/.test(value) || /^\d{4}$/.test(value) && (previous.pin||previous.landmark))) {
      put('pin',/^\d{3}[ -]?\d{3}$/.test(value)?value.replace(/\D/g,''):'');
      continue;
    }
    if(!key && /\d{6}/.test(chunk)) { if(evidence || solicited) { put('pin',''); conflicts.add('pin'); } continue; }
    if(key==='landmark'||key==='city') { put(key,/\p{L}/u.test(value)?value:''); continue; }
    if(!key && /^(?:india|भारत|இந்தியா|please|thanks|thank you)$/iu.test(value)) continue;
    if(!key && chatter.test(value)){unexplained=true;continue;}
    if(key==='house') value=value.replace(houseLabel,'').replace(/^(?:to|is) /iu,'');
    const pair=number.exec(value);
    if(!key && pair && locality.test(value) && /^(?:block|phase|sector) /iu.test(value)) { put('addressLine',value); continue; }
    if(pair && key!=='addressLine') {
      if(!key && !property) {
        if(previous.house) put('house','');
        continue;
      }
      if(disputed.test(value)||pair[2] && !/\p{L}/u.test(pair[2])) { put('house',''); continue; }
      put('house',pair[1]);
      if(pair[2]) put('addressLine',road.test(pair[2])||locality.test(pair[2]) ? pair[2] : '');
      continue;
    }
    if(key==='house') { put('house',''); continue; }
    if(key==='addressLine') {
      if(/^(?:street|road|gali|गली|தெரு) /iu.test(chunk) && !/^(?:is|to) /i.test(chunk.slice(tag[0].length).trim())) value=chunk;
      put(key,value);
      continue;
    }
    const line=edit.addressLine??previous.addressLine;
    if(value.toLowerCase()===existingCity?.toLowerCase() && (evidence||solicited||prompt==='city')) put('city',value);
    else if(road.test(value)) put('addressLine',solicited && !edit.house && !replacement ? '' : value);
    else if(locality.test(value)) {
      const numbered=/^(?:block|phase|sector|ब्लॉक|सेक्टर|பகுதி) [a-z]?\d{1,3}[a-z]?$/iu.test(value);
      const continuation=prompt==='landmark' && !previous.landmark && !edit.house && !replacement &&
        !edit.addressLine && road.test(line) && !locality.test(line) && lineEnd.test(value) && !landmarkEnd.test(value);
      const append=line && !conflicts.has('addressLine') && (continuation || edit.addressLine && (road.test(line)||numbered) ||
        numbered && road.test(line) && !replacement && !edit.house && !/(?:block|phase|sector|ब्लॉक|सेक्टर|பகுதி) /iu.test(line));
      if(append && !disputed.test(value) && !conversation.test(value)) edit.addressLine=line.split(', ').includes(value)?line:`${line}, ${value}`;
      else put('addressLine',solicited && !edit.house && !replacement ? '' : value);
    } else if(prompt==='city' && !existingCity && !previous.city && parts.length===1 && /^[\p{L}][\p{L}\p{M} .’-]{1,79}$/u.test(value)) {
      put('city',value);
    } else unexplained=true;
  }
  if(unexplained && (evidence || Object.keys(edit).length || Object.keys(previous).length)) {
    // A single unknown place adjacent to the PIN may contradict shipment
    // city. Never silently default it or drop an unassigned fragment.
    if(parts.length>1 && !('city' in edit) && !alternative.test(input))edit.city='';
    else return reset();
  }
  if(noise && Object.keys(edit).length) edit.pin='';
  if(parts.some(part=>alternative.test(part)) && (evidence||solicited)) {
    // A single disputed slot can be answered again. Multiple destinations
    // cannot donate even apparently complete fields to a later correction.
    const roles=Object.keys(edit);
    return roles.length===1 ? {[roles[0]]:''} : reset();
  }
  const targeted=/^(?:change|correct|update|set|replace) (?:the |my )?(?:house|flat|plot|door|unit|address line|street)\b/iu.test(raw.replace(/^(?:yes[,: ]+)?(?:please )?/iu,''));
  // Changing both values is a new property unless each slot was named.
  const namedPair=targeted && edit.house && edit.addressLine && !unexplained && !noise &&
    parts.some(p=>marker.exec(p)?.groups.house) && parts.some(p=>marker.exec(p)?.groups.addressLine);
  // Answering the house prompt after an isolated PIN supplies the first
  // property, not a replacement. Never carry over a prior property or dispute.
  const firstProperty=prompt==='house' && previous.pin && Object.keys(previous).length===1 &&
    edit.house && edit.addressLine && edit.landmark && !('pin' in edit) && !unexplained;
  if(Object.keys(previous).length && (replacement || (!firstProperty && 'house' in edit && 'addressLine' in edit &&
      (!targeted || !namedPair && edit.house!==previous.house && edit.addressLine!==previous.addressLine)))) {
    for(const key of ['house','addressLine','landmark','pin']) edit[key]??='';
    if(!('city' in edit)) edit.city=previous.city==='' || previous.city && previous.city.toLowerCase()!==existingCity?.toLowerCase() ? '' : undefined;
  }
  return Object.keys(edit).length?edit:null;
}

export function addressEdit(text,previous,city,prompt){
  return parseEdit(text,previous,city,prompt);
}

// Offsets are UTF-16 spans in the digit/space-normalized local turn. No
// duplicate raw text in provenance. Appends retain earlier component spans.
export function addressCandidates(text,state,turn){
  const raw=digits(text.normalize('NFC')).replace(/[^\S\n]+/gu,' ').trim();
  const edit=parseEdit(raw,state.captured,state.context.city,state.addressPrompt);
  if(!edit)return null;
  const destination=Object.hasOwn(edit,'house') && Object.hasOwn(edit,'addressLine') && Object.hasOwn(edit,'pin') && Object.hasOwn(edit,'landmark') || !state.destination
    ? turn : state.destination;
  const sources={}, used=[];
  // A repeated supplement requests review, not re-attribution of the whole
  // line to a turn containing only one component. Merge keeps its evidence.
  if(destination===state.destination && edit.addressLine && edit.addressLine===state.captured.addressLine &&
      Object.keys(edit).length===1) delete edit.addressLine;
  // Reserve compound spans before matching shorter repeated tokens (e.g.
  // a city also occurring inside a street and a school name).
  const entries=Object.entries(edit).filter(([,v])=>v).sort((a,b)=>b[1].length-a[1].length);
  for(const [role,value] of entries){
    if(!value)continue;
    const previous=state.captured[role];
    const append=role==='addressLine' && previous && value.startsWith(previous+', ') && destination===state.destination;
    const components=(append?value.slice(previous.length+2):value).split(', ');
    const spans=append?[...(state.addressSources?.[role]?.spans??[])]:[];
    let cursor=0;
    for(const component of components){
      const token=role==='pin'?raw.match(/\d{3}[ -]?\d{3}/gu)?.find(s=>s.replace(/\D/g,'')===value):component;
      let start=token?raw.indexOf(token,cursor):-1;
      while(start>=0){
        const end=start+token.length;
        const embedded=/[\p{L}\p{M}\d]/u.test(raw[start-1]??'')||/[\p{L}\p{M}\d]/u.test(raw[end]??'');
        if(!embedded&&!used.some(s=>s.start<end&&s.end>start))break;
        start=raw.indexOf(token,start+1);
      }
      if(start<0){edit[role]='';break;}
      cursor=start+token.length;
      const span={turn,start,end:cursor};
      used.push(span);
      spans.push(span);
    }
    if(edit[role])sources[role]={role,destination,spans};
  }
  return {edit,sources,destination};
}
