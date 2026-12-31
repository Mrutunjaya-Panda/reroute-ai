import {describe,it,expect} from 'vitest';
import {addressChat} from './support/addressHarness7.js';
import {createDeterministicTms} from '../eval/deterministicTms.js';

const clean=pin=>`House 27, Iris Road, near Elm Bank, PIN ${pin}`;
const properties=[['en','27','Iris Heights','Elm Bank'],['hi','२७','कमल भवन','नील बैंक']];
for(const mirror of [false,true])describe(mirror?'mirror':'default',()=>{
  const city=mirror?'Synthetic City':'Pune', pin=mirror?'560001':'411001';
  async function run(turns,preferredLanguage='en'){
    const events=[],checks=[],states=[],tms=createDeterministicTms();
    const chat=await addressChat(preferredLanguage,{observeTurn:e=>{if(!e.opening)events.push(e);},...(mirror?{
      contextLoader:{load:()=>({awb:'demo',ndrId:'case',paymentMode:'COD',reasonCode:'ADDRESS_ISSUE',city,preferredLanguage})},
      now:()=>Date.parse('2027-01-04T04:30:00Z'),lookupPin:async p=>{
        checks.push(p);
        return (await tms.fetchImpl('https://d2fx6o52qv8n2b.cloudfront.net/v1/pincodes/'+p,{method:'GET'})).json();
      }
    }:{})});
    if(mirror)chat.row.state.mode='official';
    for(const text of turns){await chat.send(text);states.push(structuredClone(chat.row.state));}
    return {...chat,events,states,checks:mirror?checks:chat.checks};
  }
  function approved(chat,line,landmark,turn){
    expect(chat.proposals).toEqual([turn-1]);
    expect(chat.events.flatMap((e,i)=>e.approved?[i+1]:[])).toEqual([turn]);
    expect(chat.events[turn-1].approved).toBe(chat.events[turn-2].proposed.revision);
    expect(chat.writes.map(w=>[w.turn,w.payload])).toEqual([[turn,{line1:`27, ${line}`,landmark,city,pincode:pin}]]);
  }
  it('clean',async()=>{
    const c=await run([clean(pin),'yes','yes']);
    expect(c.checks).toEqual([pin,pin]);
    approved(c,'Iris Road','Elm Bank',2);
  });
  for(const [lang,n,line,landmark] of properties){
    const bare=lang==='en'?`27, ${line}, near ${landmark}, PIN ${pin}`:
      `${n}, ${line}, के पास ${landmark}, पिन ${pin.replace(/\d/g,d=>'०१२३४५६७८९'[d])}`;
    const repair=lang==='en'?`House 27, address line ${line}`:`घर ${n}, पता ${line}`;
    it(`${lang} premature approval blocked`,async()=>{
      const c=await run([bare,'yes'],lang);
      expect(c.writes).toEqual([]);
      expect(c.proposals).toEqual([]);
    });
    it(`${lang} proven siblings and targeted repair`,async()=>{
      const c=await run([bare,'yes',repair,'yes','yes'],lang);
      const s=c.states[0];
      expect.soft([s.captured.house,s.captured.addressLine,s.captured.landmark,s.captured.pin,s.addressPrompt]).toEqual(['','',landmark,pin,'house']);
      expect.soft(Object.values(s.addressSources).map(x=>x.role).sort()).toEqual(['landmark','pin']);
      expect.soft(c.checks).toEqual([pin,pin,pin]);
      approved(c,line,landmark,4);
    });
  }
  const uncertain=`27, Iris Heights, near Elm Bank, PIN ${pin}`;
  it('superseded approval',async()=>{
    const c=await run([clean(pin),uncertain,'yes']);
    expect(c.events[1].invalidated).toBe(true);
    expect(c.states[1].captured.house).toBeFalsy();
    expect(c.proposals).toEqual([1]);
    expect(c.writes).toEqual([]);
  });
  for(const [id,turns] of Object.entries({competing:[`${uncertain} or 52, Rose Hall, near Oak Bank, PIN ${pin}`],
    otp:[uncertain+', OTP 567891'],phone:[uncertain+', phone 9876543210'],withdraw:[clean(pin),'withdraw address'],
    different:[uncertain,'House 51, address line Pine Road']}))it(id,async()=>{
    const c=await run([...turns,'yes']);
    expect(c.writes).toEqual([]);
    expect(c.proposals).toEqual(id==='withdraw'?[1]:[]);
  });
  it('STOP',async()=>{
    const c=await run([clean(pin),'stop']);
    expect(c.writes.map(w=>w.intent.operation)).toEqual(['opt-out']);
    expect(c.row.suppressed).toBe(true);
  });
  for(const [id,p,status] of [['city',pin,'accepted'],['rejected',mirror?'999999':'499999','rejected']])it(id,async()=>{
    const c=await run([clean(p)+(id==='city'?', city Delhi':''),'yes']);
    expect(c.checks).toEqual([p]);
    expect(c.events[0].pin).toBe(status);
    expect(c.states[0].addressPrompt).toBe(id==='city'?'city':'pin');
    expect(c.proposals).toEqual([]);
    expect(c.writes).toEqual([]);
  });
});
