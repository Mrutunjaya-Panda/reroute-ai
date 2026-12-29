import {test,expect} from 'vitest';
import {session,full,address,cases,score} from './support/resolution7.js';
import {createNlu} from '../src/ai/nlu.js';

const A='ADDRESS_ISSUE';
test('address development pairs have exact projections across reloads',async()=>{
  for(const [index,c] of cases.entries())if(c.reason===A){
    const b=await session(A,c.language);
    for(const turn of c.turns)expect(score(turn,await b.send(turn.text)).joint,`case ${index}`).toBe(1);
    expect(b.calls).toHaveLength(0);
  }
});
test('same-mask revision is distinct and preserves untouched spans',async()=>{
  const b=await session(A);
  const old=await b.send(full), before=b.data.state.addressSources;
  const next=await b.send('house 38');
  expect(next.messages).not.toEqual(old.messages);
  expect(next.messages.join(' ')).not.toMatch(/Birch|Amber|411003|Pune/);
  expect(b.data.state.addressSources.landmark).toEqual(before.landmark);
  expect(b.data.state.addressSources.house.spans[0].turn).toBeGreaterThan(before.house.spans[0].turn);
  await b.send('yes');await b.send('yes');
  expect(b.writes).toEqual([{...address,house:'38'}]);
});
test.each(['new address 22 Maple Road','house 21 or 32','city Delhi','new address 87','scratch that address'])('replacement/dispute %#: no stale approval',async text=>{
  const b=await session(A);
  await b.send(full);
  expect((await b.send(text)).proposal).toBeNull();
  await b.send('yes');
  expect(b.writes).toHaveLength(0);
});
test('clarify disputed city then require fresh consent',async()=>{
  const b=await session(A);
  expect((await b.send('31 Birch Lane, near Amber School, city Delhi, pin 411003')).proposal).toBeNull();
  expect((await b.send('Pune')).proposal).toEqual(address);
  expect(b.writes).toHaveLength(0);
  await b.send('yes');expect(b.writes).toEqual([address]);
});
test('changed PIN serviceability blocks dispatch',async()=>{
  let checks=0;
  const b=await session(A,'en','sandbox',{lookupPin:pincode=>({pincode,valid:true,serviceable:++checks===1})});
  await b.send(full);await b.send('yes');await b.send('yes');
  expect(checks).toBe(2);expect(b.writes).toHaveLength(0);
});
test('alternatives cannot donate fields to a subsequent fragment',async()=>{
  const b=await session(A);
  for(const input of [full+' or 82 Elm Lane, near River Park, pin 411004','house 38','yes']){
    expect((await b.send(input)).proposal).toBeNull();
  }
  expect(b.writes).toHaveLength(0);
});

const C='COD_NOT_READY',R='CUSTOMER_REFUSED',U='CUSTOMER_NOT_REACHABLE';
const preference='I would favour the online option';
test('hybrid earns a proposal, not execution; official stays offline',async()=>{
  for(const mode of ['official','sandbox']){
    const b=await session(C,'en',mode);
    const turn=await b.send(preference);
    expect(b.calls.length).toBe(+(mode==='sandbox'));
    expect(!!turn.proposal).toBe(mode==='sandbox');
    expect(b.writes).toHaveLength(0);
    await b.send('yes');await b.send('yes');
    expect(b.writes.length).toBe(+(mode==='sandbox'));
  }
});
test('return preference requires corroboration and a separate yes',async()=>{
  const b=await session(R);
  expect((await b.send('I would rather send this parcel back')).proposal?.operation).toBe('rto');
  expect(b.calls).toHaveLength(1);expect(b.writes).toHaveLength(0);
  await b.send('yes');expect(b.writes).toHaveLength(1);
});
test.each([
  {route:'mystery',decision:{intent:'PREPAID'}}, {route:'local',decision:{intent:'PREPAID'}},
  {route:'gemini',decision:{intent:'CANCEL_ORDER'}},{route:'gemini',decision:{intent:'CONFIRM'}},
  {route:'gemini',decision:{intent:'PREPAID',confirmation:true}},{route:'gemini',decision:{intent:'PREPAID',slot:'morning'}},
  null,
])('invalid or ungrounded suggestion %# is inert',async result=>{
  const b=await session(C,'en','sandbox',{nlu:{interpret:()=>result}});
  expect((await b.send(preference)).proposal).toBeNull();
  await b.send('yes');expect(b.writes).toHaveLength(0);
});
test('disabled provider clarifies then hands off',async()=>{
  const b=await session(C,'en','sandbox',{nlu:createNlu()});
  for(let i=0;i<3;i++)expect((await b.send(preference)).proposal).toBeNull();
  expect(b.data.state.handoffTriggered).toBe(true);
  expect((await b.send('yes')).messages).toEqual([]);
});
test('one attempt with deadline ignores late resolution',async()=>{
  let resolve,calls=0;
  const nlu=createNlu({adapter:{infer:()=>{calls++;return new Promise(done=>{resolve=done;});}}});
  const b=await session(C,'en','sandbox',{nlu,deadlineMs:10});
  expect((await b.send(preference)).proposal).toBeNull();
  resolve({ok:true,decision:{intent:'PREPAID'}});
  await b.send('yes');expect(b.writes).toHaveLength(0);expect(calls).toBe(1);
});
test('takeover during inference fences publication',async()=>{
  const nlu=createNlu({adapter:{infer:()=>{b.data.takeover=true;return {ok:true,decision:{intent:'PREPAID'}};}}});
  const b=await session(C,'en','sandbox',{nlu});
  expect((await b.send(preference)).messages).toEqual([]);
  await b.send('yes');expect(b.writes).toHaveLength(0);
});
test('STOP priority persists across reload and suppresses contact and inference',async()=>{
  const b=await session(C);
  await b.send('yes, STOP');
  for(const text of ['yes',preference,'STOP'])expect((await b.send(text)).messages).toEqual([]);
  expect(b.calls).toHaveLength(0);expect(b.writes).toEqual([{operation:'opt-out',trigger:'STOP'}]);
});
test.each([[C,'already paid online'],[C,'payment went through, send a link'],[R,'what if I send it back?'],[C,'OTP 123456'],[C,full]])('no authority or calls on control %#',async(reason,text)=>{
  const b=await session(reason);
  expect((await b.send(text)).proposal).toBeNull();
  await b.send('yes');expect(b.writes).toHaveLength(0);expect(b.calls).toHaveLength(0);
});
test.each(['scratch that','rehne do','रहने दो','வேண்டாம்'])('withdrawal clears date and slot %#',async text=>{
  const b=await session(U);
  await b.send('tomorrow morning');await b.send(text);
  expect((await b.send('evening')).proposal).toBeNull();
  await b.send('yes');expect(b.writes).toHaveLength(0);
});
test('expired date cannot survive IST midnight; new relative date anchors now',async()=>{
  let time=Date.parse('2026-12-30T23:59:00+05:30');
  const b=await session(U,'ta','sandbox',{now:()=>time});
  expect((await b.send('today evening')).proposal?.date).toBe('2026-12-30');
  time+=120000;
  await b.send('yes');expect(b.writes).toHaveLength(0);
  expect((await b.send('naalai kaalai')).proposal).toMatchObject({date:'2027-01-01',slot:'morning'});
});
