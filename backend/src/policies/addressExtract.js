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
const inline=new RegExp(` +(?=(?:(?:${labels.pin}|${labels.landmark}|address line ?1|line ?1)${boundary}|(?:${labels.city}|${labels.addressLine}) *[:=]))`,'iu');
const suffix=/ +(?:(?:ke|के|க்கு) +)?(?:paas|pas|saamne|samne|peeche|पास|सामने|पीछे|அருகில்|அருகே|எதிரே|பின்னால்)$/iu;
const road=/(?<![\p{L}\p{M}])(?:road|rd|lane|ln|street|st|avenue|ave|marg|main|cross|path|gali|gully|parkway|highway|expressway)(?![\p{L}\p{M}])|रोड|सड़क|मार्ग|गली|மார்க்கம்|சாலை|தெரு|வீதி/iu;
const locality=/\b(?:nagar|colony|enclave|society|residency|layout|block|sector|phase|extension|bazaar|chowk|puram|gardens?|apartments?|towers|vihar|park|complex|market)\b|नगर|कॉलोनी|बाजार|सेक्टर|ब्लॉक|நகர்|பகுதி/iu;
const unrelated=/\b(?:otp|order|phone|mobile|contact|amount|rupees|rs|inr|pay|payment|cod|awb|tracking|ref|password|verification|security|parcel|call|tel|cash|transaction|upi)\b|₹|ओटीपी|मोबाइल|फोन|ऑर्डर|रुपये|தொலைபேசி|மொபைல்|ஆர்டர்|ரூபாய்/iu;
const disputed=/\b(?:or|ya|wrong|incorrect|galat|nahi|nahin|not|either|maybe|instead|unsure|unknown)\b|(?:^| )(?:या|नहीं|गलत|ग़लत|அல்லது|தவறு|இல்லை)(?: |$)|\?/iu;
const chatter=/^(?:no|yes|ok|okay|thanks?|please|dont|don't|never|cancel|stop|sorry|nahi|nahin|haan|नहीं|हाँ|இல்லை|ஆம்|i|we|you|can|could|will|why|help|confirm|correct|skip|refuse|forget|leave|nothing|same)(?: |$)/iu;
const number=/^((?:[a-z]{1,3}[-/]|[a-z] ?)?\d{1,5}[a-z]?(?:[-/](?:\d{1,5}[a-z]?|[a-z]))*)(?: +(.+))?$/iu;
const houseLabel=/^(?:(?:ka|का) +)?(?:number|no|num|नंबर|नं|नम्बर|எண்)[ .:#=-]+/iu;
const alternative=/(?:^|[ ,;])(?:or|ya|या|அல்லது)(?=[ ,;]|$)/iu;
const digits=s=>s.replace(/[०-९௦-௯]/gu,c=>String(c.charCodeAt(0)-(c>='௦'?0xbe6:0x966)));
const clean=s=>s.trim().replace(/[.!।]+$/u,'').replace(/ (?:hai|है|हैं|please|होगा|தான்)$/iu,'').trim();

function fragments(input,existingCity) {
  const parts=[];
  for(let part of input.split(/[,;\n।|]+/u)) {
    part=clean(part);
    if(!part) continue;
    // Split a trailing bare PIN only behind address evidence, never arbitrary prose.
    const tail=/ +(?:- *)?(\d{6})$/.exec(part);
    const prefix=tail && part.slice(0,tail.index);
    const tag=marker.exec(part)?.groups;
    const splitPin=tail && !unrelated.test(part) && !tag?.pin && !disputed.test(part) &&
        (road.test(prefix)||locality.test(prefix)||suffix.test(prefix)||tag?.landmark||tag?.city||
         prefix.toLowerCase()===existingCity?.toLowerCase());
    if(splitPin) part=prefix;
    if(suffix.test(part)) {
      const stem=part.replace(suffix,'');
      part=tag?.landmark ? stem : 'near '+stem;
    }
    for(const field of part.split(inline)) {
      // A city label may follow a landmark value but cannot start its name.
      const lm=marker.exec(field);
      const city=lm?.groups.landmark && new RegExp(`^(.+?) +((?:${labels.city}) +.+)$`,'iu').exec(field.slice(lm[0].length).trim());
      if(city) parts.push(`${lm[0]} ${city[1]}`,city[2]);
      else parts.push(field);
    }
    if(splitPin) parts.push(tail[1]);
  }
  return parts;
}

// An absent key means retain; an empty value explicitly invalidates a field.
export function addressEdit(text, previous={}, existingCity) {
  if(typeof text!=='string') return null;
  const raw=digits(text.normalize('NFC')).replace(/[^\S\n]+/gu,' ').trim();
  const replacement=/\b(?:new|replace|different|change|update|naya) (?:my |the )?(?:delivery )?(?:address(?! line)|pata)\b|नया पता|புதிய முகவரி/iu.test(raw);
  const input=raw
    .replace(/^(?:(?:no|actually|but|yes|sorry|please|kindly|lekin|नहीं|लेकिन|ஆனால்|இல்லை|correction)[,: ]+)+/iu,'')
    .replace(/^(?:(?:can|could|would) you )?(?:please |kindly )?(?:deliver|send) (?:it |this |the (?:order|parcel|shipment|package) )?(?:to|at) /iu,'')
    .replace(/^(?:(?:can|could|would) you )?(?:please )?(?:change|correct|update|replace|set) (?:the |my |this )?/iu,'')
    .replace(/^(?:my |mera |meri |मेरा |मेरी |என் )?(?:new |naya |नया |புதிய )?(?:delivery |shipping )?(?:address(?! line)|pata|पता|முகவரி)(?: (?:is|to|as|है))?[ :=-]+/iu,'');
  const disputedField=marker.exec(input.replace(/^(?:wrong|incorrect|galat|गलत|தவறு) /iu,''));
  if(disputedField && disputed.test(input) && !/[,;\n]/.test(input)) {
    return {[Object.keys(disputedField.groups).find(k=>disputedField.groups[k])]:''};
  }
  const edit={}, conflicts=new Set();
  const put=(key,value)=>{
    const bad=disputed.test(value)||chatter.test(value)||unrelated.test(value)||/\d{6}/.test(value)&&key!=='pin';
    if(edit[key] && edit[key]!==value || disputed.test(value) && /\d|\bor\b|\bya\b|या|அல்லது/iu.test(value)) conflicts.add(key);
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
    if(!key && (chatter.test(value)||/^(?:india|भारत|இந்தியா)$/iu.test(value))) continue;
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
    if(value.toLowerCase()===existingCity?.toLowerCase() && (evidence||solicited)) put('city',value);
    else if(road.test(value)) put('addressLine',solicited && !edit.house && !replacement ? '' : value);
    else if(locality.test(value)) {
      const append=edit.addressLine && !conflicts.has('addressLine') && (road.test(line)||/^(?:block|phase|sector) /iu.test(value));
      if(append && !disputed.test(value)) edit.addressLine=`${line}, ${value}`;
      else put('addressLine',solicited && !edit.house && !replacement ? '' : value);
    } else if(solicited && previous.pin && !existingCity && !previous.city && parts.length===1 && /^[\p{L}][\p{L}\p{M} .’-]{1,79}$/u.test(value)) {
      put('city',value);
    } else if(edit.landmark || solicited) {
      // A plausible alternative without a field boundary cannot authorize the old draft.
      put('landmark','');
    }
  }
  if(noise && Object.keys(edit).length) edit.pin='';
  if(alternative.test(input) && !Object.values(edit).includes('') && (evidence||solicited)) edit.addressLine='';
  if(Object.keys(previous).length && (replacement || ('house' in edit && 'addressLine' in edit))) {
    for(const key of ['house','addressLine','landmark','pin']) edit[key]??='';
    if(!('city' in edit)) edit.city=undefined;
  }
  return Object.keys(edit).length?edit:null;
}
