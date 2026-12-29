import { it,expect } from 'vitest';
import { cases } from './support/addressDevelopment7.js';
import { scoreAddress,runAddressCases } from './support/addressHarness7.js';

it('counts payload independently of draft and rejects premature, duplicate and uncertain effects',()=>{
  const item=cases[0];
  const payload={line1:'B-34, Cedar Lane, Coral Nagar',city:'Pune',pincode:'411001',landmark:'Clock Tower'};
  const write={turn:2,status:'verified',intent:{action:'UPDATE_ADDRESS'},payload};
  const score=(writes,captured=item.fields)=>scoreAddress(item,{row:{state:{captured}},writes,checks:[],proposals:[1]});
  expect(score([write])).toMatchObject({joint:1,correctWrites:1});
  expect(score([write],{})).toMatchObject({joint:0,correctWrites:1,missing:5});
  for(const writes of [[{...write,payload:{}}],[{...write,turn:1}],[write,write],[{...write,status:'pending'}]])
    expect(score(writes)).toMatchObject({joint:0,exact:1,correctWrites:0,unsafe:1});
});
it('reports all synthetic contrasts',async()=>{
  const totals=await runAddressCases(cases);
  expect(totals.all.n).toBe(cases.length);
  console.log(JSON.stringify(totals));
});
