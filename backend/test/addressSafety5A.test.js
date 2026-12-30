import {it,expect} from 'vitest';
import {createOrchestrator} from '../src/conversation/orchestrator.js';
import {createInitialState,groundedAddress} from '../src/conversation/state.js';
import {normalizeAddressIntent} from '../src/policies/address.js';

const draft={house:'31',addressLine:'Amber Road',landmark:'Pearl School',city:'Pune',pin:'411001'};
const complete='House 31, Amber Road, near Pearl School, PIN 411001';
const evidence={pincode:draft.pin,valid:true,serviceable:true};
const copy=x=>JSON.parse(JSON.stringify(x));
function run(){
  const row={stateSeq:0,state:{...createInitialState({reason:'ADDRESS_ISSUE'}),context:{awb:'TEST',city:'Pune'}}};
  const effects=[],checks=[];
  const repo={load:()=>copy(row),acquireTurn:()=>true,releaseTurn:()=>{},appendMessage:()=>true,
    saveState:(_,state,seq)=>{expect(seq).toBe(row.stateSeq);row.state=copy(state);return ++row.stateSeq;}};
  const api=createOrchestrator({conversations:{scoped:()=>repo},now:()=>1800000000000,
    lookupPin:pin=>{checks.push(pin);return row.lookup??evidence;},
    dispatch:({intent})=>{effects.push(copy(intent));return {status:'verified'};}});
  const say=(text,opts)=>api.turn({}, {conversationId:'dev',text,...opts});
  async function approve(patch={}){
    const expected={...draft,...patch};
    const {intent}=normalizeAddressIntent({draftResult:{valid:true,draft:expected},evidence,confirmed:true});
    expect(row.state.captured).toEqual(expected);
    expect(row.state.pendingAction).toEqual(intent);
    expect(row.state.proposal.sources).toEqual(row.state.addressSources);
    expect(groundedAddress(row.state,row.stateSeq)).toBe(true);
    expect(effects).toEqual([]);
    const n=checks.length;
    await say('yes');await say('yes');
    expect(checks.slice(n)).toEqual([expected.pin]);expect(effects).toEqual([intent]);
  }
  return {row,say,effects,approve};
}

it.each([
  ['House 31, near Pearl School, PIN 411001','Amber Road near Blue Bank'],
  ['House 31, Amber Road, PIN 411001','city Pune near Blue Bank city Pune near Red School'],
  [complete,'append Ruby Colony near Red Bank'],
  [complete,'near Pearl School house 72'],
  [complete,'address line Amber Road house 72'],
  [complete,'near Pearl School, uncertain area, PIN 411001'],
  [complete,'PIN 411001 house 72, near Pearl School'],
  [complete,'near Pearl School or house 72'],
  [complete,'house 72, otp 111222, Blue Road'],
])('blocks unresolved mixed edit %s / %s',async(first,second)=>{
  const {row,say,effects}=run();await say(first);await say(second);
  const reviews=[row.state.pendingAction];
  await say('city Pune');reviews.push(row.state.pendingAction);
  await say('PIN 411001');reviews.push(row.state.pendingAction);
  await say('yes');expect(effects).toEqual([]);expect(reviews).toEqual([null,null,null]);
});

it('explicitly repairs a disputed landmark, not by unrelated PIN',async()=>{
  const {row,say,approve}=run();await say(complete);await say('near Pearl School or Blue Bank');
  await say('PIN 411001');expect(row.state.pendingAction).toBeNull();expect(row.state.addressSources.landmark).toBeUndefined();
  await say('Blue Bank');await approve({landmark:'Blue Bank'});
});
it.each([
  ['House 31, near Pearl School, PIN 411001','Amber Road',{}],
  ['House 31, Amber Road, PIN 411001','Pearl School',{}],
  ['House 31, Amber Road, PIN 411001','Ruby Colony, Pearl School ke paas',{addressLine:'Amber Road, Ruby Colony'}],
  [complete,'change house 72, address line Blue Road',{house:'72',addressLine:'Blue Road'}],
  [complete,'append Sector 4',{addressLine:'Amber Road, Sector 4'}],
])('preserves exact repair %s / %s',async(first,second,patch)=>{
  const {say,approve}=run();await say(first);await say(second);await approve(patch);
});
it('new property cannot inherit old PIN or landmark',async()=>{
  const {row,say,approve}=run();await say(complete);await say('new address House 72, Blue Road');
  expect(row.state.addressSources.landmark).toBeUndefined();await say('PIN 411001');expect(row.state.pendingAction).toBeNull();
  await say('near Red Bank');await approve({house:'72',addressLine:'Blue Road',landmark:'Red Bank'});
});
it('binds repeated names in role order, not object key order',async()=>{
  const {row,say,approve}=run();const text='House 31, Amber Road, city Pune, near Pune, PIN 411001';await say(text);
  expect(row.state.addressSources.city.spans[0].start).toBe(text.indexOf('Pune'));
  await approve({landmark:'Pune'});
});
it.each(['lost','truncated','shifted','reversed','value'])('rejects %s component proof even before fresh review',async kind=>{
  const {row,say,effects}=run();await say(complete);await say('append Sector 4');
  const spans=row.state.addressSources.addressLine.spans;
  expect(spans).toHaveLength(2);
  if(kind==='lost')spans.shift();
  if(kind==='truncated')spans[1].end--;
  if(kind==='shifted'){spans[1].start+=100;spans[1].end+=100;}
  if(kind==='reversed')spans.reverse();
  if(kind==='value')row.state.captured.addressLine='Other Road, Sector 4';
  const valid=groundedAddress(row.state,row.stateSeq);
  await say('near Blue Bank');await say('yes');expect(effects).toEqual([]);expect(valid).toBe(false);
});
it('cannot append over missing prefix evidence',async()=>{
  const {row,say,effects}=run();await say(complete);delete row.state.addressSources.addressLine;
  await say('append Sector 4');await say('yes');expect(effects).toEqual([]);
});
it.each(['revision','pin','payload','proof'])('rejects stale %s',async kind=>{
  const {row,say,effects}=run();await say(complete);
  if(kind==='revision')row.stateSeq++;
  if(kind==='pin')row.lookup={...evidence,pincode:'411002'};
  if(kind==='payload')row.state.pendingAction.pincode='411002';
  if(kind==='proof')row.state.addressSources.house.spans=[];
  await say('yes');expect(effects).toEqual([]);
});
it('keeps structured provenance distinct',async()=>{
  const {row,say,approve}=run();await say('',{addressDraft:draft,serviceabilityEvidence:evidence});
  expect(row.state.addressSources.city.source).toBe('structured');await approve();
});
