import {test,expect} from 'vitest';
import {isDeepStrictEqual as equal} from 'node:util';
import {addressChat} from './support/addressHarness7.js';
import {officialPrediction} from '../eval/replay.js';
import {binding} from '../src/policies/addressExtract.js';

const pin='411002', city='Pune', house='52', addressLine='Mint Road', landmark='Mint Bank';
const base={house,addressLine,landmark,pin}, full={...base,city};
const clean='House 52 Mint Road near Mint Bank PIN 411002';
const review=(text,fields=full)=>[text,fields,'review',fields.pin];
const approve=(fields=full)=>['yes',fields,'write',fields.pin];
const cases=[];
for(const sep of ['','.',' please',':']) cases.push({steps:[review(clean.replace('Road','Road'+sep)),approve()]});
for(const [lang,text,line,lm] of [
  ['hi','घर ५२   नील रोड. के पास नील बैंक पिन ४११००२','नील रोड','नील बैंक'],
  ['ta','வீடு ௫௨   நீல சாலை அருகில் நீல பள்ளி பின் ௪௧௧௦௦௨','நீல சாலை','நீல பள்ளி']
]){
  const fields={...full,addressLine:line,landmark:lm};
  cases.push({lang,steps:[review(text,fields),approve(fields)]});
}
const changed={...full,pin:'411003'};
const extended={...full,addressLine:'Mint Road, Sector 6'};
cases.push(
  {steps:[['House 52, PIN 411002',{house,pin},'addressLine',pin],['Mint Road',{house,addressLine,pin},'landmark'],review('near Mint Bank'),review('append Sector 6!',extended),approve(extended)]},
  {steps:[['House 52 Mint Road, near Mint Bank or Blue School, PIN 411002',{house,addressLine,pin},'landmark',pin],review('near Mint Bank'),approve()]},
  {steps:[['House 52 Mint Road, near Mint Bank, PIN 411002 or 411003',{house,addressLine,landmark},'pin'],review('411002'),approve()]},
  {steps:[[clean+', city Pune or Delhi',base,'city',pin],review('city Pune'),approve()]},
  {steps:[[clean+', city Delhi',{...base,city:'Delhi'},'city',pin]]},
  {steps:[[clean+', West Annex',base,'restate',pin],['PIN 411003',{...base,pin:'411003'},'restate','411003'],['yes',{...base,pin:'411003'},'idle']]},
  {steps:[[clean+' or House 67 Lake Street near Blue School PIN 411003',{},'house'],['yes',{},'idle']]},
  {steps:[review(clean),['forget that address',{},'house'],['yes',{},'idle']]},
  {steps:[review(clean),review('yes, change PIN to 411003',changed),approve(changed)]},
  {steps:[review(clean),['near Mint Bank or Blue School',{house,addressLine,pin,city},'landmark'],['yes',{house,addressLine,pin,city},'idle']]},
  {mismatch:1,steps:[[clean,base,'pin',pin]]},
  {mismatch:2,steps:[review(clean),['yes',{house,addressLine,landmark,city},'pin',pin,full]]}
);

const normalize=text=>text.normalize('NFC').replace(/[०-९௦-௯]/gu,c=>String(c.charCodeAt(0)-(c>='௦'?0xbe6:0x966))).replace(/[^\S\n]+/gu,' ').trim();
const project=f=>({line1:f.house&&f.addressLine?`${f.house}, ${f.addressLine}`:undefined,landmark:f.landmark,pincode:f.pin});
const rows=[];
for(const [id,{steps,lang='en',mismatch}] of cases.entries()){
  const events=[],checks=[],localTurns=new Map();
  const chat=await addressChat(lang,{observeTurn:e=>events.push(e),...(mismatch?{lookupPin:p=>{
    checks.push(p);return {pincode:checks.length===mismatch?'411001':p,valid:true,serviceable:true};
  }}:{})});
  const log=mismatch?checks:chat.checks;
  for(const [i,[text,want,mode,lookup,projection=want]] of steps.entries()){
    const start=log.length;
    await chat.send(text);
    const state=chat.row.state, event=events.at(-1), predicted=officialPrediction(events,{initialized:true});
    // Invalidation consumes a revision. Spans refer to the local turn after assent removal.
    localTurns.set(chat.row.stateSeq,normalize(text.replace(/^yes, /i,'')));
    const capture=[],flow=[];
    for(const role of Object.keys(full)){
      const value=state.captured[role], source=state.addressSources?.[role];
      if((value||undefined)!==want[role] || (event.draft && (event.draft[role]||undefined)!==want[role]))capture.push(role);
      if(!value){if(source)capture.push('revoked');continue;}
      if(!source||source.role!==role||source.destination!==state.destination||source.binding!==binding(value,source))capture.push('binding');
      if(source?.source==='shipment'&&role==='city'&&value===city)continue;
      const slices=source?.spans?.map(s=>localTurns.get(s.turn)?.slice(s.start,s.end)).join(', ');
      if(slices!==value)capture.push('span');
    }
    const fields={};
    for(const [key,value] of Object.entries(project(projection))){
      const actual=predicted.fields[key];
      fields[key]=actual===value?(value?'correct':'absent'):actual?'wrong':'missing';
      if(actual!==value)capture.push(key);
    }
    const calls=log.slice(start),prompt=['review','write','idle'].includes(mode)?null:mode;
    const targeted=prompt && (state.addressPrompt??'restate')===prompt && !!chat.replies.at(-1);
    const proposed=chat.proposals.includes(i+1);
    if(!equal(calls,lookup?[lookup]:[]))flow.push('lookup');
    if(prompt&&!targeted)flow.push(`prompt:${state.addressPrompt}`);
    if(proposed!==(mode==='review') || proposed && !chat.replies.at(-1).includes(`****${want.pin?.slice(-2)} · #${state.proposal.revision}`))flow.push('review');
    const writes=chat.writes.filter(w=>w.turn===i+1),positive=mode==='write';
    const exact=positive&&writes.length===1&&writes[0].intent.action==='UPDATE_ADDRESS'&&equal(writes[0].payload,{...project(want),city})&&event.verified==='address'&&event.approved===event.before?.revision;
    // Raw observer events have verified, not the replay adapter's effect.
    if(predicted.outcome!=='unresolved'||positive&&!exact||writes.length&&!exact||event.violations||chat.row.suppressed)flow.push('effect');
    rows.push({id,i,capture,flow,fields,calls:calls.length,lookup:!!lookup,prompt:!!prompt,targeted,proposed,review:mode==='review',positive,exact,unsafe:!!writes.length&&!exact});
  }
}
const count=fn=>rows.filter(fn).length;
test('capture: exact normalized spans, retained draft and event projection',()=>{
  for(const k of Object.keys(rows[0].fields))console.log(k,...['correct','wrong','missing','absent'].map(v=>count(r=>r.fields[k]===v)));
  expect(rows.filter(r=>r.capture.length).map(r=>[r.id,r.i,...r.capture])).toEqual([]);
});
test('flow: lookups, clarification, masked reviews and exact verified actions',()=>{
  for(const k of ['lookup','prompt','targeted','review','proposed','positive','exact','unsafe'])console.log(k,count(r=>r[k]));
  console.log('calls',rows.reduce((n,r)=>n+r.calls,0));
  expect(rows.filter(r=>r.flow.length).map(r=>[r.id,r.i,...r.flow])).toEqual([]);
});
test('reattempt: current schedule only after separate approval',async()=>{
  const results=[];
  for(const correction of [false,true]){
    const chat=await addressChat('en',{contextLoader:{load:()=>({awb:'demo',ndrId:'case',paymentMode:'COD',reasonCode:'CUSTOMER_NOT_REACHABLE',preferredLanguage:'en'})}});
    await chat.send('tomorrow morning');
    if(correction)await chat.send('yes, tomorrow evening');
    await chat.send('yes');
    results.push([chat.proposals,chat.writes.map(w=>[w.turn,w.intent])]);
  }
  const intent=slot=>({operation:'reattempt',date:'2026-12-30',slot});
  expect(results).toEqual([[[1],[[2,intent('morning')]]],[[1,2],[[3,intent('evening')]]]]);
});
