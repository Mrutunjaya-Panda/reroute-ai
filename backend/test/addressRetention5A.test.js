import {expect,it} from 'vitest';
import {session,full,address} from './support/resolution7.js';
import {binding} from '../src/policies/addressExtract.js';

const property={house:'31',addressLine:'Birch Lane'};
const siblings={...property,landmark:'Amber School',city:'Pune'};
async function blocked(bot,text,draft){
  expect(await bot.send(text)).toMatchObject({proposal:null,effects:[]});
  const {captured,addressSources,destination,pendingAction}=bot.data.state;
  expect(pendingAction).toBeNull();
  expect(Object.fromEntries(Object.entries(captured).filter(([,v])=>v))).toEqual(draft);
  expect(Object.keys(addressSources).sort()).toEqual(Object.keys(draft).sort());
  for(const [role,value] of Object.entries(draft)){
    const source=addressSources[role];
    expect(source).toMatchObject({role,destination,source:'customer',binding:binding(value,source)});
    expect(source.spans).toHaveLength(1);
  }
}

it('retains clauses before and after a PIN choice until fresh approval',async()=>{
  const bot=await session('ADDRESS_ISSUE');
  await blocked(bot,'31 Birch Lane, PIN 411003 or 411004, near Amber School, Pune',siblings);
  await blocked(bot,'yes',siblings);
  expect(await bot.send('411003')).toMatchObject({proposal:address,effects:[]});
  await bot.send('yes');await bot.send('yes');
  expect(bot.writes).toEqual([address]);
});

it('does not infer a city or landmark from an ambiguous tail',async()=>{
  const bot=await session('ADDRESS_ISSUE');
  const draft={...property,pin:'411003'};
  await blocked(bot,'31 Birch Lane, near Amber School Delhi 411003',draft);
  expect(bot.data.state.captured.city).toBe('');
  await blocked(bot,'yes',draft);
});

it('does not splice competing properties',async()=>{
  const bot=await session('ADDRESS_ISSUE');
  await blocked(bot,'31 Birch Lane, near Amber School, PIN 411003 or 82 Lime Road, PIN 411004',{});
  await blocked(bot,'yes',{});
});

it('revokes the old review on an unbounded mixed correction',async()=>{
  const bot=await session('ADDRESS_ISSUE');
  expect((await bot.send(full)).proposal).toEqual(address);
  await blocked(bot,'near Cedar Bank or house 82',{});
  await blocked(bot,'city Pune',{city:'Pune'});
  const draft={city:'Pune',pin:'411003'};
  await blocked(bot,'PIN 411003',draft);
  await blocked(bot,'yes',draft);
  expect(bot.writes).toEqual([]);
});
