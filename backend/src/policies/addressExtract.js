import {createHash} from 'node:crypto';
// Local only. Preserve spelling and order; normalize digits, not place names.
const labels = {
  house: 'house|flat|plot|door|building|unit|apartment no|ghar|makaan|makan|मकान|घर|फ्लैट|வீட்டு|வீடு|கதவு|பிளாட்',
  addressLine: 'address line ?1?|line ?1|street|road|gali|address|pata|पता|गली|தெரு|முகவரி',
  landmark: 'land ?mark|near(?: to)?|opp\\.?|opposite|behind|beside|next to|in front of|across from|close to|adjacent to|paas|ke paas|ke saamne|ke samne|ke peeche|लैंडमार्क|लैंड मार्क|के पास|के सामने|के पीछे|पास|अगल|जवळ|समोर|मागे|அடையாளம்|அருகில்|அருகே|எதிரே|பின்னால்',
  city: 'city|shehar|shahar|शहर|நகரம்|ஊர்',
  pin: 'pin(?: ?code)?|postal code|पिन(?: ?कोड)?|பின்(?: ?கோடு)?|பின்கோடு|அஞ்சல் குறியீடு|அஞ்சல் எண்',
};
const boundary='(?=[ .:#=–-]|$)';
const marker=new RegExp(`^(?:${Object.entries(labels).map(([key,label])=>`(?<${key}>${label})`).join('|')})${boundary}`, 'iu');
const inline=new RegExp(`(?<!address)(?<! ke)(?<! के) +(?=(?:(?:${labels.pin}|${labels.landmark}|address line ?1|line ?1)${boundary}|(?:${labels.city}|${labels.addressLine}) *[:=](?! *(?:${labels.landmark})${boundary})|(?:${labels.house})[ .:#=-]+(?:(?:no|number|नंबर)[ .:#=-]+)?(?:[a-z]{1,3}[-/ ]?)?\\d))`,'iu');
const suffix=/ +(?:(?:ke|के|க்கு) +)?(?:paas|pas|saamne|samne|peeche|पास|सामने|पीछे|அருகில்|அருகே|எதிரே|பின்னால்)$/iu;
const road=/(?<![\p{L}\p{M}])(?:road|rd|lane|ln|street|st|avenue|ave|marg|main|cross|path|gali|gully|parkway|highway|expressway)(?![\p{L}\p{M}])|रोड|सड़क|मार्ग|गली|रस्ता|மார்க்கம்|சாலை|தெரு|வீதி/iu;
const locality=/\b(?:nagar|colony|enclave|society|residency|layout|block|sector|phase|extension|bazaar|chowk|puram|gardens?|apartments?|towers|vihar|park|complex|market)\b|नगर|कॉलोनी|बाजार|सेक्टर|ब्लॉक|நகர்|பகுதி/iu;
const landmarkEnd=/(?:\b(?:hospital|school|bank|temple|mall|church|mosque|station|park|market|college|tower|gate|clinic|office|library|museum)|स्कूल|मंदिर|अस्पताल|बैंक|பள்ளி|கோவில்|மருத்துவமனை)$/iu;
const lineEnd=new RegExp(`(?:${road.source}|${locality.source})$`,'iu');
const numberedLocality=/^(?:block|phase|sector|ब्लॉक|सेक्टर|பகுதி) [a-z]?\d{1,3}[a-z]?$/iu;
// A locality keyword somewhere in an answer is not enough to license
// arbitrary trailing text as part of a street or a supplement.
const completeLine=value=>lineEnd.test(value)||numberedLocality.test(value)||
  /(?:^| )(?:road|street|gali|lane|cross|sector|block|phase|गली|सेक्टर|தெரு) (?:no\.? )?[a-z]?\d{1,4}[a-z]?$/iu.test(value);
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

const embeddedRole=new RegExp(`(?:^| )(?:(?:${labels.house}|${labels.city}|${labels.pin}|${labels.landmark}|address line ?1?|line ?1)${boundary}|(?:${labels.addressLine}) *[:=])`,'iu');
function fragments(input,existingCity,offset,locations) {
  const parts=[];
  let cursor=0;
  const clauses=input.split(/[,;\n।|]+/u).flatMap(s=>
    pinChoice.exec(clean(s))?.index===0 ? [s] : s.split(pinBoundary)).map(clean).filter(Boolean);
  for(let [index,part] of clauses.entries()) {
    const begin=input.indexOf(part,cursor);
    const clause=part;
    cursor=begin+part.length;
    let pos=0;
    function emit(field,original=field){
      const at=clause.indexOf(original,pos);
      if(at<0 || begin<0)locations.invalid=true;
      pos=at+original.length;
      locations.push({start:offset+begin+at,end:offset+begin+pos});
      parts.push(field);
    }
    // Consume the entire choice, including both labels, as one blank role.
    // Other clauses keep their original offsets and still need their own proof.
    if(pinChoice.exec(part)?.index===0){emit('PIN',part);continue;}
    if(cityChoice.test(part)){emit('city',part);continue;}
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
      !marker.exec(part)?.groups.city && !cityLabelEnd.test(part.slice(0,-end.length)) &&
      marker.exec(part)?.[0]!==part.slice(0,-end.length).trim();
    if(cityTail)part=part.slice(0,-end.length).trim();
    const postposed=suffix.test(part) && !tag?.landmark;
    if(suffix.test(part)) {
      let stem=part.replace(suffix,'');
      // Postpositions bind to the landmark, not an adjacent road/locality.
      if(!tag?.landmark && (road.test(stem)||locality.test(stem)) && landmarkEnd.test(stem)){
        const words=stem.split(' ');
        const boundary=words.slice(0,-2).findLastIndex(word=>lineEnd.test(word));
        if(boundary>=0){emit(words.slice(0,boundary+1).join(' '));stem=words.slice(boundary+1).join(' ');}
      }
      part=tag?.landmark ? stem : 'near '+stem;
    }
    // At clause start there is no leading space for inline's lookbehind.
    // Keep two-word landmark labels intact, including Hindi के पास.
    const prefixLabel=/^(?:के|ke) /iu.test(part)&&tag?.landmark ? part.indexOf(' ')+1 : 0;
    const tokens=part.slice(prefixLabel).split(inline);
    tokens[0]=part.slice(0,prefixLabel)+tokens[0];
    for(const token of tokens) {
      // Trim the actual fragment before locating its end, not just the value
      // later passed to record. A colon between inline roles is a separator.
      const field=clean(token.replace(/:$/u,''));
      // A city label may follow a landmark value but cannot start its name.
      const lm=marker.exec(field);
      const city=lm?.groups.landmark && new RegExp(`^(.+?) +((?:${labels.city}) +.+)$`,'iu').exec(field.slice(lm[0].length).trim());
      const original=postposed ? field.replace(/^near /,'') : field;
      if(city) {emit(`${lm[0]} ${city[1]}`,original.slice(0,-city[2].length).trim());emit(city[2]);}
      else if(lm?.groups.landmark && beforePin && !cityTail && !landmarkEnd.test(field) &&
        field.split(' ').some(word=>landmarkEnd.test(word))){
        // An unlabelled place trailing a complete landmark might be another city.
        emit('landmark',original);emit('city','');
      }else emit(field,original);
    }
    if(cityTail)emit(prefix.slice(-end.length));
    if(splitPin) emit(tail[1]);
  }
  return parts;
}

// Build a bounded inventory before interpreting any unlabelled property.
// Preserve exact offsets even for postpositions represented by a synthetic tag.
function collect(input,city,offset){
  const locations=[];
  const parts=fragments(input,city,offset,locations);
  if(locations.invalid || parts.length>48)return;
  const spans=parts.map((chunk,index)=>{
    const tag=marker.exec(chunk);
    const key=tag && Object.keys(tag.groups).find(k=>tag.groups[k]);
    const value=clean(chunk.slice(tag?.[0].length??0).replace(/^[ .:#=–-]+/u,'').replace(/^(?:is|to|as|hai|है) /iu,''));
    return {chunk,index,tag,key,value,...locations[index]};
  });
  if(spans.some(({value})=>embeddedRole.test(value)||/\b(?:and|then|uncertain)\b/iu.test(value)))return;
  // Distinct numbered properties must never borrow each other's siblings.
  const properties=spans.filter(({key,value})=>key==='house'||!key&&number.test(value)&&!/^\d{3}[ -]?\d{3}$/.test(value));
  if(properties.length>1 && properties.some(p=>p.key!=='house'||road.test(p.value)||locality.test(p.value)))return;
  return {parts,spans};
}

const reset=()=>({house:'',addressLine:'',landmark:'',pin:'',city:undefined});
// A match can establish continuity, never supply a field. Keep no copy of
// the unresolved customer text. Both values need fresh labelled spans.
const propertyKey=(house,line)=>createHash('sha256').update(JSON.stringify([house,line])).digest('hex');
function boundedProperty(parts){
  const free=parts.filter(p=>!marker.test(p));
  const roles=parts.filter(p=>marker.test(p)).map(p=>marker.exec(p).groups);
  if(!roles.length || roles.some(r=>!r.pin&&!r.landmark&&!r.city) ||
     ['pin','landmark','city'].some(k=>roles.filter(r=>r[k]).length>1))return;
  const pair=number.exec(free[0]??'');
  if(!pair || free.length!==(pair[2]?1:2))return;
  const line=pair[2]??free[1];
  if(!/^[\p{L}][\p{L}\p{M} .’-]{1,99}$/u.test(line)||chatter.test(line)||conversation.test(line)||
     parts.some(p=>disputed.test(p)||alternative.test(p)||/\b(?:and|then|uncertain)\b/iu.test(p)))return;
  return propertyKey(pair[1],line);
}
// An absent key means retain; an empty value explicitly invalidates a field.
function parseEdit(text, previous={}, existingCity, prompt=null, proof={}, flags={}) {
  if(typeof text!=='string') return null;
  if(text.length>2048)return reset();
  const raw=digits(text.normalize('NFC')).replace(/[^\S\n]+/gu,' ').trim();
  const answer=clean(raw);
  let begin=0,end=answer.length;
  function record(key,value,append=false){
    if(!value)return;
    const token=key==='pin'?raw.slice(0,end).match(/\d{3}[ -]?\d{3}$/u)?.[0]:value;
    const start=end-(token?.length??0);
    const span={start,end,length:raw.length};
    if(!token || start<begin || raw.slice(start,end)!==token || (key==='pin' && token.replace(/\D/g,'')!==value) ||
      /[\p{L}\p{M}\d]/u.test(raw[start-1]??'') || /[\p{L}\p{M}\d]/u.test(raw[end]??''))span.invalid=true;
    proof[key]=append?[...(proof[key]??[]),span]:[span];
  }
  function reply(key,value){record(key,value);return {[key]:value};}
  const unresolved=()=>({...reset(),city:''});
  if(/\b(?:ignore|forget|discard|withdraw|cancel|scratch that|never mind|nevermind|undo|rehne do|mat badlo|do not use|don't use|do not change|don't change)\b|रहने दो|मत बदल|வேண்டாம்|மாற்றாத/iu.test(raw))
    return reset();
  const add=/^(?:please )?(?:add|append|also include|include) (.+)$/iu.exec(clean(raw));
  if(add){
    const part=add[1],line=previous.addressLine;
    if(embeddedRole.test(part)||/[,;|।]/u.test(part)||unrelated.test(part)||road.test(part))return unresolved();
    if(!completeLine(part))return {addressLine:''};
    if(!line||!locality.test(part)||disputed.test(part)||unrelated.test(part)||marker.test(part)||conversation.test(part)||
       !/^[\p{L}\p{M}\d -]{2,60}$/u.test(part)||/\b(?:and|but|to|thanks|please|also|then|now)\b|\d{6}/iu.test(part)) return {addressLine:''};
    const repeated=line.split(', ').some(s=>s.toLowerCase()===part.toLowerCase());
    const category=/^(block|sector|phase|ब्लॉक|सेक्टर|பகுதி) /iu.exec(part)?.[1];
    if(!repeated&&category&&line.toLowerCase().includes(category.toLowerCase()+' '))return {addressLine:''};
    if(!repeated)record('addressLine',part);
    return {addressLine:repeated?line:`${line}, ${part}`};
  }
  // A bare reply only fills the slot actually asked for. A named edit wins.
  if(/^no$/iu.test(answer))return null;
  const replacement=/\b(?:new|replace|different|change|update|naya) (?:my |the )?(?:delivery )?(?:address(?! line)|pata)\b|नया पता|புதிய முகவரி/iu.test(raw);
  if(prompt&&!replacement&&!embeddedRole.test(answer)&&!marker.test(answer)&&!suffix.test(answer)&&!chatter.test(answer)&&!disputed.test(answer)&&!unrelated.test(answer)&&!conversation.test(answer)&&!/[\n,;|।:]|\b(?:and|then)\b/iu.test(answer)){
    if(prompt==='pin'&&/^\d{3}[ -]?\d{3}$/.test(answer))return reply('pin',answer.replace(/\D/g,''));
    if(prompt==='house'&&number.exec(answer)?.[1]===answer)return reply('house',answer);
    if(prompt==='landmark'&&!road.test(answer)&&/^[\p{L}][\p{L}\p{M} .’-]{1,79}$/u.test(answer)&&
      landmarkEnd.test(answer))return reply('landmark',answer);
  }
  const input=raw
    .replace(/^(?:(?:no|actually|but|yes|sorry|please|kindly|lekin|नहीं|लेकिन|ஆனால்|இல்லை|correction)[,: ]+)+/iu,'')
    .replace(/^(?:(?:can|could|would) you )?(?:please |kindly )?(?:deliver|send) (?:it |this |the (?:order|parcel|shipment|package) )?(?:to|at) /iu,'')
    .replace(/^(?:(?:can|could|would) you )?(?:please )?(?:change|correct|update|replace|set) (?:the |my |this )?/iu,'')
    .replace(/^(?:my |mera |meri |मेरा |मेरी |என் )?(?:new |naya |नया |புதிய )?(?:delivery |shipping )?(?:address(?! line)|pata|पता|முகவரி)(?: (?:is|to|as|है))?[ :=-]+/iu,'');
  if(replacement && (!input || disputed.test(input)))return unresolved();
  if(pinChoice.exec(input)?.index===0)return {pin:''};
  const disputedField=marker.exec(input.replace(/^(?:wrong|incorrect|galat|गलत|தவறு) /iu,''));
  if(disputedField && disputed.test(input) && !/[,;\n]/.test(input)) {
    if(embeddedRole.test(input.slice(disputedField.index+disputedField[0].length).trim()))return unresolved();
    return {[Object.keys(disputedField.groups).find(k=>disputedField.groups[k])]:''};
  }
  const edit={}, conflicts=new Set();
  let unexplained=false;
  const put=(key,value)=>{
    const bad=disputed.test(value)||chatter.test(value)||conversation.test(value)||unrelated.test(value)||/\d{6}/.test(value)&&key!=='pin';
    if((key in edit && edit[key]!==value) || disputed.test(value)) conflicts.add(key);
    edit[key]=bad || conflicts.has(key) ? '' : value;
    record(key,edit[key]);
  };
  const inventory=collect(input,existingCity,raw.length-input.length);
  const noise=unrelated.test(input);
  // An isolated verification code is not a replacement destination. Never
  // use its digits as postal evidence or let it preserve a pending review.
  if(!replacement && /^(?:otp|ओटीपी|ஓடிபி)[ :=-]+\d{4,8}$/iu.test(answer))return {pin:''};
  if(!inventory || noise)return unresolved();
  const {parts,spans}=inventory;
  const evidence=parts.some(p=>road.test(p)||locality.test(p)||marker.test(p));
  const property=parts.some(p=>road.test(p)||locality.test(p)||marker.exec(p)?.groups.addressLine);
  const pending=!property && boundedProperty(parts);
  const solicited=previous.house && previous.addressLine && previous.landmark;
  const barePinAllowed=property || !!solicited && (parts.length===1 || parts.some(p=>marker.exec(p)?.groups.pin));
  let uncertainProperty=false;
  for(const span of spans) {
    const {tag,key,chunk}=span;
    let {value}=span;
    ({start:begin,end}=span);
    if(pending && !key)continue;
    // A prompted bare line cannot also silently replace a proven landmark.
    if(prompt==='addressLine' && !key && (road.test(value)||locality.test(value)) &&
       parts.some(p=>marker.exec(p)?.groups.landmark) && previous.landmark && !replacement && !edit.house)return unresolved();
    if(key==='landmark' && road.test(value) && !landmarkEnd.test(value))return unresolved();
    if(key==='city' && road.test(value))return unresolved();
    if(key!=='landmark' && key!=='city' && (road.test(value)||locality.test(value)) && !completeLine(value) &&
       value.split(' ').slice(0,-1).some(word=>lineEnd.test(word)) && !/^(?:road|street|gali|गली|தெரு) /iu.test(value))return unresolved();
    if(key==='pin'||!key && barePinAllowed && (/^\d{3}[ -]?\d{3}$/.test(value)||/^\d{5,}$/.test(value) || /^\d{4}$/.test(value) && (previous.pin||previous.landmark))) {
      if(key && /\p{L}/u.test(value) && !disputed.test(value))return unresolved();
      put('pin',/^\d{3}[ -]?\d{3}$/.test(value)?value.replace(/\D/g,''):'');
      continue;
    }
    if(!key && /\d{6}/.test(chunk))return unresolved();
    if(key==='landmark'||key==='city') { put(key,/\p{L}/u.test(value)?value:''); continue; }
    if(!key && /^(?:india|भारत|இந்தியா|please|thanks|thank you)$/iu.test(value)) continue;
    if(!key && chatter.test(value)){unexplained=true;continue;}
    if(key==='house') value=value.replace(houseLabel,'').replace(/^(?:to|is) /iu,'');
    const pair=number.exec(value);
    if(!key && pair && locality.test(value) && /^(?:block|phase|sector) /iu.test(value)) { put('addressLine',value); continue; }
    if(pair && key!=='addressLine') {
      if(!key && !property) {
        if(disputed.test(value)||conversation.test(value)||pair[2]&&!/^[\p{L}\p{M} .’-]{2,100}$/u.test(pair[2]))return unresolved();
        uncertainProperty=true;
        continue;
      }
      if(disputed.test(value)||pair[2] && !/\p{L}/u.test(pair[2])) { put('house',''); continue; }
      if(pair[2])end=end-value.length+pair[1].length;
      put('house',pair[1]);
      end=span.end;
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
      const numbered=numberedLocality.test(value);
      const continuation=prompt==='landmark' && !previous.landmark && !edit.house && !replacement &&
        !edit.addressLine && road.test(line) && !locality.test(line) && lineEnd.test(value) && !landmarkEnd.test(value);
      const append=line && !conflicts.has('addressLine') && (continuation || edit.addressLine && (road.test(line)||numbered) ||
        numbered && road.test(line) && !replacement && !edit.house && !/(?:block|phase|sector|ब्लॉक|सेक्टर|பகுதி) /iu.test(line));
      if(append && !disputed.test(value) && !conversation.test(value) && !chatter.test(value) && !/\d{6}/.test(value)) {
        const repeated=line.split(', ').includes(value);
        if(!repeated)record('addressLine',value,true);
        edit.addressLine=repeated?line:`${line}, ${value}`;
      }
      else put('addressLine',solicited && !edit.house && !replacement ? '' : value);
    } else if(prompt==='city' && !existingCity && !previous.city && parts.length===1 && /^[\p{L}][\p{L}\p{M} .’-]{1,79}$/u.test(value)) {
      put('city',value);
    } else {
      // An unlabelled name may be an annex or another locality. Preserve
      // evidence, but require a complete restatement before any review.
      if(!/^[\p{L}\p{M} -]+$/u.test(value)||disputed.test(value)||conversation.test(value))return unresolved();
      unexplained=true;
    }
  }
  if(pending || uncertainProperty){
    if(!edit.landmark&&!edit.pin&&!edit.city || 'house' in edit || 'addressLine' in edit || conflicts.size ||
      parts.some(p=>alternative.test(p)||disputed.test(p)))return unresolved();
    flags.pending=pending;
    flags.newProperty=true;
    flags.residue=true;
    return {house:'',addressLine:'',...edit};
  }
  if(unexplained && (evidence || Object.keys(edit).length || Object.keys(previous).length)) {
    if(!Object.values(edit).some(Boolean)||parts.some(p=>chatter.test(p)))return unresolved();
    flags.residue=true;
  }
  // Bounded PIN/city alternatives were consumed as blank roles in fragments.
  // Any remaining alternative in a mixed turn may cross destinations.
  for(const part of parts.filter(p=>alternative.test(p))){
    const label=marker.exec(part);
    const choices=part.slice(label?.[0].length??0).trim().split(alternative);
    if(!label?.groups.landmark || choices.length!==2 || !choices.every(s=>
      /^[\p{L}\p{M} -]+$/u.test(s)&&landmarkEnd.test(s)&&!road.test(s)&&!embeddedRole.test(s)))return unresolved();
  }
  const targeted=/^(?:change|correct|update|set|replace) (?:the |my )?(?:house|flat|plot|door|unit|address line|street)\b/iu.test(raw.replace(/^(?:yes[,: ]+)?(?:please )?/iu,''));
  // Changing both values is a new property unless each slot was named.
  const namedPair=targeted && edit.house && edit.addressLine && !unexplained && !noise &&
    parts.some(p=>marker.exec(p)?.groups.house) && parts.some(p=>marker.exec(p)?.groups.addressLine);
  // Answering the house prompt after an isolated PIN supplies the first
  // property, not a replacement. Never carry over a prior property or dispute.
  const firstProperty=prompt==='house' && previous.pin && Object.keys(previous).length===1 &&
    edit.house && edit.addressLine && edit.landmark && !('pin' in edit) && !unexplained;
  const propertyEdit='house' in edit && 'addressLine' in edit && (edit.house || edit.addressLine);
  if(flags.repair && !replacement && !unexplained && parts.length===2 && edit.house && edit.addressLine &&
     parts.some(p=>marker.exec(p)?.groups.house) && parts.some(p=>marker.exec(p)?.groups.addressLine) &&
     propertyKey(edit.house,edit.addressLine)===flags.repair){
    flags.matched=true;
    return edit;
  }
  if(Object.keys(previous).length && (replacement || (!firstProperty && propertyEdit &&
      (!targeted || !namedPair && edit.house!==previous.house && edit.addressLine!==previous.addressLine)))) {
    flags.newProperty=true;
    for(const key of ['house','addressLine','landmark','pin']) edit[key]??='';
    const restated=edit.house && edit.addressLine && edit.landmark && edit.pin;
    if(!('city' in edit)) edit.city=!restated && (previous.city==='' || previous.city && previous.city.toLowerCase()!==existingCity?.toLowerCase()) ? '' : undefined;
  }
  if(flags.residue && previous.house && edit.house && edit.house!==previous.house && !edit.addressLine)return unresolved();
  return Object.keys(edit).length?edit:null;
}

export function addressEdit(text,previous,city,prompt){
  return parseEdit(text,previous,city,prompt);
}

// Offsets are UTF-16 spans in the digit/space-normalized local turn. No
// duplicate raw text in provenance. Appends retain earlier component spans.
export function binding(value,{source,role,destination,revision,spans}){
  return createHash('sha256').update(JSON.stringify([source,role,destination,revision,value,
    Array.isArray(spans)?spans.map(s=>[s?.turn,s?.start,s?.end,s?.length]):null])).digest('hex');
}

export function addressCandidates(text,state,turn,extracted){
  const proof={},flags={repair:state.addressResidue && state.pendingProperty};
  const edit=parseEdit(text,state.captured,state.context.city,state.addressPrompt,proof,flags);
  if(!edit)return null;
  const destination=flags.newProperty || !state.destination
    ? turn : state.destination;
  const sources={};
  // A repeated supplement requests review, not re-attribution of the whole
  // line to a turn containing only one component. Merge keeps its evidence.
  if(destination===state.destination && edit.addressLine && edit.addressLine===state.captured.addressLine &&
      Object.keys(edit).length===1) delete edit.addressLine;
  for(const [role,value] of Object.entries(edit)){
    if(!value)continue;
    if(extracted)extracted[role]=true;
    const previous=state.captured[role];
    const spans=(proof[role]??[]).map(s=>({...s,turn}));
    const count=value.split(', ').length;
    if(role==='addressLine' && previous && value.startsWith(previous+', ') && spans.length<count){
      const prior=state.addressSources?.addressLine;
      if(prior?.source==='customer' && prior.role===role && prior.destination===destination &&
         Array.isArray(prior.spans) && prior.binding===binding(previous,prior))spans.unshift(...prior.spans);
    }
    if(spans.length!==count || spans.some(s=>!s || s.invalid)){edit[role]='';continue;}
    const source={source:'customer',role,destination,revision:turn,spans};
    sources[role]={...source,binding:binding(value,source)};
  }
  // Reject both owners of overlapping evidence. Do not let iteration order
  // select a winner, even in a partial draft that cannot reach review yet.
  const occupied=Object.values(sources).flatMap(s=>s.spans.map(span=>({...span,role:s.role})));
  for(const a of occupied){
    if(a.turn<destination || a.turn>turn || occupied.some(b=>a!==b && a.turn===b.turn && a.start<b.end && b.start<a.end)){
      delete sources[a.role];
      edit[a.role]='';
      flags.residue=true;
    }
  }
  const restated=edit.house && edit.addressLine && edit.landmark && edit.pin;
  const withdrawn=Object.hasOwn(edit,'city') && edit.city===undefined && !Object.values(edit).some(Boolean);
  const repaired=flags.matched && sources.house && sources.addressLine;
  const residue=!!flags.residue || (!!state.addressResidue && !restated && !withdrawn && !repaired);
  return {edit,sources,destination,residue,pendingProperty:flags.pending};
}
