import { expect,it,vi } from 'vitest';
import { addressChat } from './support/addressHarness7.js';
import { scenario,request } from './support/upstream.js';

// Observe the actual action repository's post-persistence claim. Do not
// substitute a decision, payload, transport result or verification transition.
const claimed=vi.hoisted(()=>[]);
vi.mock('../src/db/actions.js',async original=>{
  const {createActions}=await original();
  return {createActions:async options=>{
    const repo=await createActions(options);
    return {...repo,claim:async(...args)=>{
      const result=await repo.claim(...args);
      claimed.push(structuredClone(result?.input??result?.request??result?.intent));
      return result;
    }};
  }};
});

const full='C-28 Birch Road, near Museum, 411002';
it.each([['en','Confirm this address?'],['hinglish','Yeh address confirm karein?'],['hi','इस पते की पुष्टि करें?'],['ta','இந்த முகவரியை உறுதிப்படுத்தவா?']])('local masked question in %s',async (lang,question)=>{
  const interpret=vi.fn();
  const c=await addressChat(lang,{nlu:{interpret}});
  const [reply]=await c.send(full);
  expect(reply).toContain(question);
  expect(reply).toContain('C***, B***, M***, P*** · PIN ****02');
  expect(reply).toContain('YES');
  expect(c.replies.join(' ')).not.toMatch(/28|Birch|Museum|Pune|411002/);
  expect(interpret).not.toHaveBeenCalled();
  expect(c.writes).toHaveLength(0);
});
it('uses only the current proof, and requires new consent after any edit or rejection',async()=>{
  const c=await addressChat('en');
  await c.send(full);
  expect((await c.send('yes but pin 499999'))[0]).toContain('unavailable');
  await c.send('yes');
  expect(c.row.state.proposal).toBeFalsy();
  expect((await c.send('411003'))[0]).toContain('****03');
  await c.send('no');
  await c.send('yes');
  expect(c.row.state.proposal).toBeFalsy();
  await c.send('pin 411001');
  expect(c.writes).toHaveLength(0);
  expect(c.checks).toEqual(['411002','499999','411003','411001']);
  await c.send('yes');
  expect(c.writes).toMatchObject([{intent:{pincode:'411001'}}]);
});
it.each(['pin 132','pin 411001 or 411002','pin 400000','city Other','landmark A or B','house 23 or 25'])('fails closed after %s',async edit=>{
  const c=await addressChat('en');
  await c.send(full);
  const [reply]=await c.send(edit);
  expect(reply).not.toContain('YES');
  expect(c.row.state.proposal).toBeFalsy();
  await c.send('yes');
  expect(c.writes).toHaveLength(0);
});
it('lookup exception is not a rejection or a proposal',async()=>{
  const c=await addressChat('en',{lookupPin:()=>{throw Error('offline');}});
  expect((await c.send(full))[0]).toContain('could not verify');
  expect(c.row.state.proposal).toBeFalsy();
});
it('requires an absent city and lets the customer supply it',async()=>{
  const c=await addressChat('en',{contextLoader:{load:()=>({awb:'demo',ndrId:'case',reasonCode:'ADDRESS_ISSUE',preferredLanguage:'en'})}});
  expect((await c.send(full))[0]).toContain('City:');
  expect((await c.send('City: West Bay'))[0]).toContain('Confirm this address?');
});
it('STOP wins over a pending address and suppresses later consent',async()=>{
  const c=await addressChat('en');
  await c.send(full);
  await c.send('STOP');
  expect(await c.send('yes')).toEqual([]);
  expect(c.writes).toMatchObject([{intent:{operation:'opt-out'},suppressed:true}]);
});

it.each(['match','mismatch','unavailable'])('real local dispatch and synthetic carrier GET: %s',mode=>scenario(async({first,remote,history})=>{
  const pin=remote.pin.pincode;
  const city=remote.shipment.address.city;
  const expected={line1:'C-28, Birch Road',landmark:'Museum',city,pincode:pin};
  const order=[];
  claimed.length=0;
  let saved,observed,submitted,result,persisted;
  remote.beforeSend=async connection=>{
    saved=await connection.db.collection('actions').findOne({status:'Submitted'});
    persisted=claimed[0];
    order.push('saved');
  };
  remote.reject=()=>{order.push('post');};
  remote.get=()=>{
    if(!remote.effects) return;
    order.push('get');
    if(mode==='unavailable') return new Response(null,{status:503});
    const copy=structuredClone(remote.shipment);
    if(mode==='mismatch') copy.address.landmark='Other';
    observed=copy.address;
    return Response.json(copy);
  };
  remote.afterRead=()=>{order.push('verified');};
  const c=await addressChat('en',{
    contextLoader:{load:()=>({awb:request().awb,ndrId:'case',city,reasonCode:'ADDRESS_ISSUE',preferredLanguage:'en'})},
    lookupPin:pincode=>pincode===pin?remote.pin:null,
    dispatch:async({intent})=>{
      expect(intent.action).toBe('UPDATE_ADDRESS');
      const {house,addressLine:line,landmark,city,pincode}=intent;
      submitted=request({operation:'address',confirmed:true,house,line,landmark,city,pincode});
      result=await first.dispatch(submitted);
      return {status:result.status.toLowerCase()};
    },
  });
  await c.send(`C-28 Birch Road, near Library, ${pin}`);
  expect((await c.send('yes but landmark Museum'))[0]).toContain('Confirm this address?');
  expect(remote.effects).toBe(0);
  const [reply]=await c.send('yes');
  expect(order.slice(0,3),result?.status).toEqual(['saved','post','get']);
  expect(saved.payload).toBeTruthy();
  expect(persisted).toEqual({operation:'address',awb:submitted.awb,body:expected});
  expect(saved.idempotencyKey).toBe(remote.posts[0].key);
  expect(JSON.parse(remote.posts[0].body)).toEqual(expected);
  const statuses=(await history()).map(x=>x.status);
  if(mode==='match') {
    expect(result).toMatchObject({status:'Verified',ok:true});
    expect(observed).toEqual(expected);
    expect(order).toEqual(['saved','post','get','verified']);
    expect(statuses.at(-1)).toBe('Verified');
    expect(reply).toContain('confirmed and recorded');
    expect(await first.dispatch(submitted)).toEqual(result);
  } else {
    expect(result.ok).toBe(false);
    expect(statuses).not.toContain('Verified');
    expect(reply).not.toContain('confirmed and recorded');
  }
  expect(remote.effects).toBe(1);
  expect(remote.posts).toHaveLength(1);
}));
