import {test,expect,afterAll} from 'vitest';
import {isDeepStrictEqual as same} from 'node:util';
import {addressChat} from './support/addressHarness7.js';
import {modes,scripts,accepted,rejected} from './support/address5DControls.js';
import {addressCandidates} from '../src/policies/addressExtract.js';

for(const [mode,city] of modes.entries()){
  const counts={};
  function count(key){counts[key]=(counts[key]??0)+1;}
  afterAll(()=>console.log(mode,JSON.stringify(counts)));
  for(const script of scripts(city))test(`${script.recovery?'recovery':'invariants'} ${mode} ${script.name}`,async()=>{
    const events=[],checks=[],errors=[];
    const chat=await addressChat(script.language,{
      contextLoader:{load:()=>({awb:'demo',ndrId:'case',paymentMode:'COD',reasonCode:'ADDRESS_ISSUE',city,preferredLanguage:script.language})},
      observeTurn:e=>events.push(e),lookupPin:pincode=>{
        checks.push(pincode);return {pincode,valid:[accepted,rejected].includes(pincode),serviceable:pincode===accepted};
      }});
    for(const t of script.turns){
      const prev=chat.row.state, n=chat.writes.length, index=events.length;
      const check=(ok,k)=>{if(!ok)errors.push(`${t.revision}:${k}`);};
      await chat.send(t.text);
      const e=events[index]??{}, s=chat.row.state, stages=e.addressStages??{};
      const eligible=!!stages.extracted;
      count(eligible?'eligible':'bypass');
      if(eligible){
        const c=addressCandidates(t.text,prev,t.revision);
        const effective=script.name==='unprompted'&&t.revision===3&&c?.edit.pin?{pin:''}:c?.edit;
        check(same(effective??null,t.edit),'edit');
        if(!c)count('absent');
        else if(!Object.keys(stages.extracted).length)count(script.name.startsWith('ambiguity')?'emptyAmbiguityControl':'emptyUnknown');
        const normalized=t.text.normalize('NFC').replace(/[०-९]/gu,d=>String(d.charCodeAt(0)-2406)).replace(/ +/g,' ');
        for(const k of Object.keys(stages.extracted)){
          count(k+'Raw');
          if(c?.sources[k]){
            count(k+'Proof');
            const [span]=c.sources[k].spans;
            check(normalized.slice(span.start,span.end)===t.edit?.[k]||effective?.pin===''&&k==='pin'&&script.name==='unprompted','slice');
          }
          count(k+(stages.retained?.[k]?'Kept':'Lost'));
        }
      }else check(t.edit===null,'routing');
      for(const [key,v] of Object.entries({residue:stages.residue,clarified:stages.clarified,review:e.proposed,invalidated:e.invalidated,approved:e.approved,dispatch:chat.writes.length>n}))if(v)count(key);
      count(e.pin??(checks.length?'recheck':'noLookup'));
      check(same(s.captured,JSON.parse(JSON.stringify(t.fields))),'fields');
      check(chat.row.stateSeq===t.revision,'revision');
      check((s.addressPrompt??null)===t.prompt,'prompt');
      check(!!s.addressResidue===t.residue,'residue');
      check(same(checks.splice(0),t.lookup?[t.lookup]:[]),'lookup');
      check(!!e.proposed===(t.action==='review'),'review');
      check(t.action!=='switch'||s.language==='hi','language');
      check(same(chat.writes.slice(n).map(w=>w.intent.operation??'address'),['address','opt-out'].includes(t.action)?[t.action]:[]),'dispatch');
      if(t.action==='address')check(e.approved===t.revision-2&&e.consent,'approval');
    }
    expect(errors).toEqual([]);
  });
}

test('invariants reattempt contrast',async()=>{
  const c=await addressChat('en',{contextLoader:{load:()=>({awb:'demo',ndrId:'case',reasonCode:'CUSTOMER_NOT_REACHABLE',preferredLanguage:'en',paymentMode:'COD'})}});
  await c.send('reattempt tomorrow');
  expect(c.checks).toEqual([]);
  expect(c.row.state.pendingAction?.action).not.toBe('UPDATE_ADDRESS');
});
