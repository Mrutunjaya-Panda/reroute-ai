import {it,expect} from 'vitest';
import {addressEdit} from '../src/policies/addressExtract.js';

const old={house:'3B',addressLine:'Iris Lane',landmark:'City Library',city:'Pune',pin:'411003'};
const samples=[
  ['en','Could you please update my address to Flat No. 3B Address line 1: Iris Lane behind City Library city: Pune PIN 411003',old],
  ['hinglish','Mera naya pata: makaan no 3B, Iris Lane, City Library ke paas, city Pune, 411003',old],
  ['hi','मेरा नया पता: घर नं. ३B, अमर मार्ग, दीप नगर, भवन के पास, शहर Pune, ४११००३',{...old,addressLine:'अमर मार्ग, दीप नगर',landmark:'भवन'}],
  ['ta','என் புதிய முகவரி: கதவு எண் ௩B, நீல வீதி, வனம் நகர், கடை அருகில், நகரம் Pune, ௪௧௧௦௦௩',{...old,addressLine:'நீல வீதி, வனம் நகர்',landmark:'கடை'}],
];
it.each(samples)('exact grounded fields %s',(_,text,fields)=>expect(addressEdit(text)).toEqual(fields));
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
