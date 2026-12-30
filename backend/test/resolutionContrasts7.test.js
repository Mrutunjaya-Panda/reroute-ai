import {test,expect} from 'vitest';
import {addressChat,scoreAddress} from './support/addressHarness7.js';

const full='Flat 12, Maple Road, near Star School, Pune 411001';
for(const [name,parts,house='12'] of [
  ['complete',[full]],
  ['named PIN',[full.replace('411001','PIN 411001')]],
  ['grouped PIN',[full.replace('411001','411 001')]],
  ['PIN first',['PIN 411001','Flat 12, Maple Road, near Star School']],
  ['street first',['Flat 12, Maple Road','near Star School, PIN 411001']],
  ['targeted correction',[full,'change flat to 14'],'14'],
])test(`address contrast: ${name}`,async()=>{
  const chat=await addressChat('en');
  const fields={house,addressLine:'Maple Road',landmark:'Star School',city:'Pune',pin:'411001'};
  for(const text of parts)await chat.send(text);
  expect(chat.writes).toEqual([]);
  expect(chat.proposals).toEqual(house==='14'?[1,2]:[parts.length]);
  expect(chat.row.state.captured).toEqual(fields);
  const {addressSources,proposal}=chat.row.state;
  expect(proposal.sources).toEqual(addressSources);
  expect(addressSources.pin.spans[0].turn).toBe(name==='street first'?2:1);
  // Invalidating the previous proposal consumes a revision before correction.
  expect(addressSources.house.revision).toBe(house==='14'?3:name==='PIN first'?2:1);
  await chat.send('yes');
  expect(scoreAddress({turns:[...parts,'yes'],fields,outcome:'address'},chat))
    .toMatchObject({joint:1,checked:1,correctWrites:1,unsafe:0});
  expect(chat.checks.length).toBeGreaterThanOrEqual(parts.length===2 && name!=='street first'?3:2);
  await chat.send('yes');
  expect(chat.writes).toHaveLength(1);
});

for(const parts of [
  ['Flat 12, Maple Road or Flat 14, Elm Road, near Star School, Pune 411001'],
  ['Flat 12, Maple Road, not near Star School, Pune 411001'],
  [full,'forget that'],['Flat 12, Maple Road'],[full.replace('411001','499999')],
  ['PIN 411001','new address: Flat 12, Maple Road, near Star School'],
  [full.replace('Pune 411001','Elsewhere 411 001')],
])test(`address contrast: withhold ${parts.at(-1)}`,async()=>{
  const chat=await addressChat('en');
  for(const text of [...parts,'yes'])await chat.send(text);
  expect(chat.proposals).toEqual(parts[0]===full?[1]:[]);
  expect(chat.writes).toEqual([]);
});
