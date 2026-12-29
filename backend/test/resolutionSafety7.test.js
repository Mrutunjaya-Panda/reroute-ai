import {test,expect} from 'vitest';
import {session,full,address,cases,score} from './support/resolution7.js';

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
