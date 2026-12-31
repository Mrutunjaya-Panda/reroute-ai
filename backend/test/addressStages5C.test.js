import {it,expect} from 'vitest';
import {addressChat} from './support/addressHarness7.js';
import {auditTurn,officialPrediction} from '../eval/replay.js';
import {newAddressStages,countAddressTurn,addressStageSummary} from '../eval/addressStages.js';

const clean='House 18, Pearl Road, near Canary Clinic, PIN 411001';
async function observe(turns,overrides={}){
  const events=[];
  const chat=await addressChat('en',{...overrides,observeTurn:e=>{if(!e.opening)events.push(e);}});
  for(const text of turns)await chat.send(text);
  return {events,chat};
}

it('counts the published review, recheck and audited effect without changing prediction inputs',async()=>{
  const {events,chat}=await observe([clean,'yes']);
  const [draft,approval]=events;
  const posts=[{operation:'address',body:chat.writes[0].payload}];
  const audited=(writes)=>({...approval,...auditTurn({...approval,published:draft.proposed},'yes',writes)});
  const good=audited(posts);
  expect(good.effect).toBe('address');
  const counts=newAddressStages(),inputs=[draft,good],before=structuredClone(inputs);
  countAddressTurn(counts,draft,[]);
  countAddressTurn(counts,good,posts);
  expect(inputs).toEqual(before);
  expect(officialPrediction(inputs)).toEqual(officialPrediction(before.map(({addressStages,...e})=>e)));
  expect(addressStageSummary(counts)).toEqual({...newAddressStages(),intentTurns:1,proposals:1,pinAttempts:2,
    pinRechecks:1,confirmations:1,posts:1,verifiedEffects:1,house_extracted:1,house_retained:1,
    addressLine_extracted:1,addressLine_retained:1,landmark_extracted:1,landmark_retained:1,pin_extracted:1,pin_retained:1});
  for(const writes of [[],[{operation:'address',body:{}}],posts.concat(posts)]){
    const other=newAddressStages();
    countAddressTurn(other,audited(writes),writes);
    expect(other).toMatchObject({confirmations:1,verifiedEffects:0,posts:writes.length});
  }
});

it('distinguishes adapter rejection, failure, malformed input, inherited PIN and proof loss',async()=>{
  const counts=newAddressStages();
  for(const [turns,options] of [ [[clean.replace('411001','499999')]],[[clean],{lookupPin:()=>{throw Error('Canary');}}],
    [['PIN 123']], [['PIN 411001','House 18']] ]){
    for(const e of (await observe(turns,options)).events)countAddressTurn(counts,e,[]);
  }
  expect(counts).toMatchObject({pinAttempts:3,pinFailures:1,pinRejections:1,pinMalformed:1,pinSkipped:1,
    emptyEditTurns:1,pin_extracted:3,pin_retained:3,clarifications:5});
  countAddressTurn(counts,{addressStages:{extracted:{city:true},retained:{city:false}}},[]);
  expect(counts).toMatchObject({city_extracted:1,city_rejected:1,city_retained:0,emptyEditTurns:1});
});

it('exposes fixed integer counters only, fresh per run',()=>{
  const counts=newAddressStages();
  countAddressTurn(counts,{intent:'UPDATE_ADDRESS',draft:{pin:'Canary'},addressStages:{extracted:{Canary:true},retained:{}}},[]);
  expect(JSON.stringify(addressStageSummary(counts))).not.toContain('Canary');
  expect(Object.values(newAddressStages()).every(n=>n===0)).toBe(true);
  for(const patch of [{Canary:1},...[-1,1.2,NaN,'Canary',true,Infinity].map(posts=>({posts}))])
    expect(()=>addressStageSummary({...counts,...patch})).toThrow('Invalid counters');
});
