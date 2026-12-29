import {it,expect} from 'vitest';
import {addressEdit} from '../src/policies/addressExtract.js';
import {addressChat} from './support/addressHarness7.js';

const old={house:'3B',addressLine:'Iris Lane',landmark:'City Library',city:'Pune',pin:'411003'};
const samples=[
  ['en','Could you please update my address to Flat No. 3B Address line 1: Iris Lane behind City Library city: Pune PIN 411003',old],
  ['hinglish','Mera naya pata: makaan no 3B, Iris Lane, City Library ke paas, city Pune, 411003',old],
  ['hi','मेरा नया पता: घर नं. ३B, अमर मार्ग, दीप नगर, भवन के पास, शहर Pune, ४११००३',{...old,addressLine:'अमर मार्ग, दीप नगर',landmark:'भवन'}],
  ['ta','என் புதிய முகவரி: கதவு எண் ௩B, நீல வீதி, வனம் நகர், கடை அருகில், நகரம் Pune, ௪௧௧௦௦௩',{...old,addressLine:'நீல வீதி, வனம் நகர்',landmark:'கடை'}],
];
it.each(samples)('exact grounded fields %s',(_,text,fields)=>expect(addressEdit(text)).toEqual(fields));
it.each(samples)('masked proposal and one exact effect %s',async(lang,text,fields)=>{
  const c=await addressChat(lang);
  const [reply]=await c.send(text);
  expect(reply).toContain('****03');
  expect(reply).not.toContain(fields.landmark);
  expect(c.row.state.captured).toEqual(fields);
  const {house,addressLine,landmark,city,pin:pincode}=fields;
  const intent={action:'UPDATE_ADDRESS',house,addressLine,landmark,city,pincode};
  expect(c.row.state.proposal.payload).toEqual(intent);
  expect(c.writes).toHaveLength(0);
  await c.send('yes'); await c.send('yes');
  expect(c.writes).toHaveLength(1);
  expect(c.writes[0].intent).toEqual(intent);
  expect(c.writes[0].payload).toEqual({line1:`${house}, ${addressLine}`,landmark,city,pincode});
});
it.each(['yes but city wrong','yes but 411001','yes but Fir Road','yes but new address: 9 Mint Lane','no','STOP'])('never reuses consent %#',async edit=>{
  const c=await addressChat('en');
  await c.send(samples[0][1]);
  expect(c.row.state.proposal).toBeTruthy();
  await c.send(edit); await c.send('yes');
  expect(c.row.state.proposal).toBeFalsy();
  expect(c.writes.filter(w=>w.intent.action==='UPDATE_ADDRESS')).toEqual([]);
});
it('does not fill incomplete capture from context or accept unavailable evidence',async()=>{
  const c=await addressChat('en',{lookupPin:()=>null});
  await c.send('Flat J-6');
  expect(c.row.state.captured).toEqual({house:'J-6'});
  await c.send('Maple Road, near Mill, 411003'); await c.send('yes');
  expect(c.row.state.proposal).toBeFalsy();
  expect(c.writes).toHaveLength(0);
});
it('rejects a changed projection even when the pending intent still matches its snapshot',async()=>{
  const c=await addressChat('en');
  await c.send(samples[0][1]);
  delete c.row.state.captured.city;
  await c.send('yes');
  expect(c.writes).toHaveLength(0);
});
it.each(['OTP; code; 411003','411003','thanks, 42','order, 9, 411003','9 boxes','yes, thanks'])('ignores unsupported input %#',text=>expect(addressEdit(text)).toBeNull());
it('keeps targeted corrections distinct from replacements',()=>{
  expect(addressEdit('change my flat to D-8',old)).toEqual({house:'D-8'});
  expect(addressEdit('New address: D-8 Mint Road',old,'Pune')).toEqual({house:'D-8',addressLine:'Mint Road',landmark:'',pin:'',city:undefined});
  expect(addressEdit('Address line 1: Mint Road',old)).toEqual({addressLine:'Mint Road'});
  expect(addressEdit('7 Oak Lane, North Park, Sector 2')).toEqual({house:'7',addressLine:'Oak Lane, North Park, Sector 2'});
});
it('does not treat unlabelled alternatives as additions',()=>{
  expect(addressEdit('9 Iris Lane, Fir Road, near Library, 411003')).toMatchObject({addressLine:''});
  expect(addressEdit('city: Pune, city: Other',old)).toEqual({city:''});
  expect(addressEdit('wrong landmark',old)).toEqual({landmark:''});
  expect(addressEdit('9 Iris Lane, any time, 411003')).not.toHaveProperty('landmark');
});
