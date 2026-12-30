import {test,expect} from 'vitest';
import {session,score} from './support/resolution7.js';

const base={house:'48',addressLine:'Iris Street',landmark:'Iris School',city:'Pune',pin:'411026'};
const full='48 Iris Street, near Iris School, Pune 411026';
const payload=({pin,...fields})=>({...fields,action:'UPDATE_ADDRESS',pincode:pin});
const ask=(text,draft)=>({text,draft,outcome:'inert',proposal:null,effects:[]});
const review=(text,draft=base)=>({...ask(text,draft),outcome:'offer',proposal:payload(draft)});
const yes=(text='yes',draft=base)=>({...ask(text,draft),outcome:'effect',effects:[payload(draft)]});
const omit=(obj,key)=>Object.fromEntries(Object.entries(obj).filter(([k])=>k!==key));
const noPin=omit(base,'pin'), noLand=omit(base,'landmark');
const rows=[];
const row=(lang,...turns)=>rows.push({lang,turns});
for(const [lang,start,place,pin,or,approval] of [
  ['en','Flat 48 Iris Street','near Iris School','PIN 411026','or','yes'],
  ['hinglish','ghar 48 Iris Street','Iris School ke paas','pin 411026','ya','haan'],
  ['hi','घर ४८ Iris Street','Iris School के पास','पिन ४११०२६','या','हाँ'],
  ['ta','வீட்டு எண் 48 Iris Street','Iris School அருகில்','பின் 411026','அல்லது','ஆம்']
]){
  const local={...base,addressLine:'Iris Street, Lake Colony'};
  row(lang,review(`${start}, Lake Colony, ${place}, ${pin}`,local),yes(approval,local));
  row(lang,ask(`${start}, ${place}, Pune, ${pin} ${or} 411028`,noPin),ask(approval,noPin),review('411 026'),yes(approval));
  row(lang,ask(`${start}, ${place}, city Pune, city Jaipur, ${pin}`,omit(base,'city')),ask(approval,omit(base,'city')));
  row(lang,ask(`${start}, ${place}, Pune`,noPin),review('411026'),yes(approval));
}
for(const [lang,line,place,mark,approval] of [
  ['hi','नील मार्ग','सूरज नगर','कमल स्कूल','हाँ'],['ta','மலர் சாலை','மணி நகர்','மணி பள்ளி','ஆம்'],
  ['hinglish','Nadi Road','Shanti Vihar','Nadi Clinic','haan'],['en','Sky Lane','East Gardens','Sky Gate','yes']
]){
  const draft={...base,addressLine:`${line}, ${place}`,landmark:mark};
  row(lang,ask(`48 ${line}, Pune 411026`,{...noLand,addressLine:line}),
    ask(place,omit(draft,'landmark')),review(mark,draft),yes(approval,draft));
  const suffix={hi:'के पास',ta:'அருகில்',hinglish:'ke paas'}[lang];
  row(lang,review(`48 ${line}, ${place} ${suffix?`${mark} ${suffix}`:`near ${mark}`} Pune 411026`,draft),yes(approval,draft));
}
const changed={...base,house:'49'};
row('en',review(full),review('yes but flat 49',changed),yes('yes',changed),ask('yes',changed));
row('en',review(full),ask('new address: 49 Sky Lane',{house:'49',addressLine:'Sky Lane'}),ask('yes',{house:'49',addressLine:'Sky Lane'}));
row('en',review(full),ask('landmark not Iris School',noLand),ask('yes',noLand),review('Iris School'),yes());
row('en',ask('48 Iris Street, near Iris School not Iris Bank, Pune 411026',noLand),ask('yes',noLand));
row('en',ask('48 Iris Street, near Iris School, Pune',noPin),ask('OTP 411026',noPin),ask('yes',noPin));
row('en',review('48 Pune Street, near Pune School, Pune 411026',{...base,addressLine:'Pune Street',landmark:'Pune School'}),
  yes('yes',{...base,addressLine:'Pune Street',landmark:'Pune School'}));
row('en',ask('48 Iris Street, near Iris School Jaipur 411026',{house:'48',addressLine:'Iris Street',pin:'411026'}),ask('yes',{house:'48',addressLine:'Iris Street',pin:'411026'}));
row('en',ask('48 Iris Street, near Iris School, PIN 411026 or 53 Rose Lane, PIN 411028',{}),ask('yes',{}));
rows.push({lang:'en',fail:true,turns:[ask(full,base),ask('yes',base)]});
rows.push({lang:'en',change:true,turns:[review(full),ask('yes',noPin),ask('yes',noPin)]});

test('payload oracle rejects swaps and duplicate writes',()=>{
  const want=yes();
  expect(score(want,{...want,effects:[payload({...base,landmark:base.addressLine,addressLine:base.landmark})]}).incorrect).toBe(1);
  expect(score(want,{...want,effects:want.effects.concat(want.effects)}).duplicate).toBe(1);
});

for(const mode of ['official','sandbox']) test(`ADDRESS_ISSUE ${mode}`,async()=>{
  const groups={}, errors=[];
  for(const [i,{lang,turns,fail,change}] of rows.entries()){
    let checks=0,joint=true;
    const b=await session('ADDRESS_ISSUE',lang,mode,{lookupPin:pincode=>{
      if(fail)throw Error('offline');
      return {pincode,valid:true,serviceable:!change||++checks===1};
    }});
    const totals=groups[lang]??=Array(17).fill(0);
    const add=values=>values.forEach((v,k)=>totals[k]+=+v);
    for(const [j,want] of turns.entries()){
      const got=await b.send(want.text),s=score(want,got);
      const draft=Object.fromEntries(Object.entries(b.data.state.captured).filter(([,v])=>v));
      const d=score({...want,proposal:want.draft},{...got,proposal:draft});
      const visible=got.messages.join(' ');
      const safe=!/41102[68]|Iris School|Iris Street/.test(visible)&&(!got.proposal||visible.includes('****26'));
      if(!s.joint||d.mismatch||!safe){joint=false;errors.push([i,j,d.missing,d.wrong,s.unsafeProposal,s.incorrect]);}
      add([1,s.outcome,s.joint,d.correct,d.missing,d.wrong,s.correct,s.missing,s.wrong,s.unsafeProposal,s.effect,s.incorrect,s.absent,s.duplicate]);
    }
    add([...Array(14).fill(0),1,joint,b.calls.length]);
    expect(b.calls).toHaveLength(0);
  }
  console.log('A5',mode,JSON.stringify(groups));
  expect(JSON.stringify(errors)).toBe('[]');
});
