import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { withMongo } from './support/mongo.js';
import { createRuntime } from '../src/runtime.js';
import { loadTmsConfig } from '../src/config/tms.js';
import { createConversationCrypto } from '../src/security/conversationCrypto.js';

const fixture = run => withMongo(async (first, second) => {
  const config = loadTmsConfig({ TMS_ENABLED:'true', TMS_ENCRYPTION_KEY:randomBytes(32).toString('base64'),
    TMS_FINGERPRINT_KEY:randomBytes(32).toString('base64') });
  const crypto = createConversationCrypto(config.encryptionKey);
  const awb = 'Synthetic7';
  const shipment = { awb, brand:'Synthetic', payment_mode:'COD', cod_amount:100, status:'NDR',
    address:{line1:'Synthetic',city:'Sample',landmark:'Test',pincode:'123456'}, next_attempt:null, opted_out:false,
    timeline:[{event:'DELIVERY_FAILED',at:'2026-01-01T00:00:00Z',detail:''}] };
  const event = {...shipment,ndr_id:'case7',attempt_no:1,attempted_at:shipment.timeline[0].at,reason_code:'COD_NOT_READY',
    courier_remark:'',customer:{name:'Test',phone:'synthetic',preferred_language:'en'},items:[]};
  const posts = [], effects = [];
  const hooks = {};
  async function fetchImpl(url, options) {
    if (url.includes('/ndr?')) return Response.json({data:[event],page:1,per_page:url.includes('awb=')?1:50,total:1,next_page:null});
    if (url.includes('/pincodes/')) return Response.json({valid:true,serviceable:true,pincode:url.split('/').pop()});
    if (options.method === 'POST') {
      const op = url.split('/').pop();
      const body = JSON.parse(options.body);
      posts.push({op,body,key:options.headers['Idempotency-Key']});
      if (hooks.reject) return Response.json({}, {status:422});
      if (hooks.beforeEffect) await hooks.beforeEffect();
      if (op === 'payment-mode') shipment.payment_mode='PREPAID_PENDING';
      if (op === 'opt-out') shipment.opted_out=true;
      if (op === 'address') shipment.address=body;
      if (op === 'reattempt') { shipment.next_attempt={date:body.date,slot:body.slot}; shipment.status='REATTEMPT_SCHEDULED'; }
      const kind = {'payment-mode':'PAYMENT_LINK_SENT','opt-out':'CUSTOMER_OPTED_OUT',address:'ADDRESS_UPDATED',reattempt:'REATTEMPT_SCHEDULED'}[op];
      shipment.timeline.push({event:kind,at:`2026-01-02T00:00:0${effects.length}Z`,detail:''});
      effects.push(structuredClone(shipment));
      if (hooks.afterEffect) await hooks.afterEffect();
      return Response.json({...shipment,payment_link:op==='payment-mode'?'https://example.invalid/test':null});
    }
    if (hooks.read) return hooks.read(shipment);
    return Response.json(shipment);
  }
  let offset=0;
  const runtimes=[];
  const boot=async (connection=first) => {
    const runtime=await createRuntime({config,connection,fetchImpl,autoDrain:false,now:()=>Date.now()+offset,
      eligible:()=>hooks.eligible?.() ?? true});
    runtimes.push(runtime);
    return runtime;
  };
  const db=first.db;
  const row = conversationId => db.collection('conversations').findOne({conversationId});
  const state = async id => {
    const doc=await row(id);
    return crypto.open({...doc,recordType:'state',seq:doc.stateSeq},doc.envelope);
  };
  const start=(runtime,key='synthetic-tenant-a')=>runtime.conversation.start({awb,tmsApiKey:key,idempotencyKey:'same'});
  const send=(runtime,conversationId,text='yes',idempotencyKey='same')=>runtime.conversation.message({conversationId,text,idempotencyKey});
  try { await run({boot,first,second,db,start,send,row,state,posts,effects,event,shipment,hooks,advance:ms=>{offset+=ms;}}); }
  finally { vi.restoreAllMocks(); for (const runtime of runtimes) await runtime.stop(); }
});

it('receipts: concurrent starts, approvals, restart and conflicting reuse',()=>fixture(async ({boot,second,start,send,row,posts,effects})=>{
  const a=await boot(), b=await boot(second);
  const starts=await Promise.allSettled([start(a),start(b)]);
  const opened=starts.find(r=>r.value?.messages.length)?.value;
  const id=opened.conversation_id;
  const turns=await Promise.allSettled([send(a,id),send(b,id)]);
  await a.stop(); await b.stop();
  const c=await boot();
  const replay=await send(c,id);
  const conflict=await send(c,id,'different').then(()=>false,e=>e.code==='INVALID_REQUEST');
  const counts=[starts.filter(r=>r.value?.messages.length).length,turns.filter(r=>r.value?.messages.length).length,
    replay.messages.length,conflict,(await row(id)).messageSeq,posts.length,effects.length];
  expect(counts).toEqual([2,2,1,true,3,1,1]);
  expect(starts[0].value).toEqual(starts[1].value);
  expect(turns[0].value).toEqual(replay);
  expect(turns[1].value).toEqual(replay);
}));

// Intercept just the disposable driver's collection method, never the service
// under test. All other reads, transactions, leases and indexes stay real.
function interrupt(db, collection, method, when) {
  const proto=Object.getPrototypeOf(db.collection(collection));
  const original=proto[method];
  const spy=vi.spyOn(proto,method).mockImplementation(async function(...args) {
    if (this.collectionName===collection && when(...args)) {
      spy.mockRestore();
      throw Error('synthetic interruption');
    }
    return original.apply(this,args);
  });
}

it('durability: rollback before enqueue leaves proposal retryable without orphan',()=>fixture(async ({boot,start,send,state,db,posts})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  interrupt(db,'actions','insertOne',()=>true);
  await send(a,id).catch(()=>{});
  expect([(await state(id)).step,await db.collection('actions').countDocuments(),posts.length]).toEqual(['CONFIRMATION',0,0]);
  await send(await boot(),id);
  expect(posts.length).toBe(1);
}));

it('durability: crash after state commit, two workers recover one exact effect',()=>fixture(async ({boot,start,send,db,posts,effects,advance,second})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  const proto=Object.getPrototypeOf(db.collection('conversations'));
  const original=proto.findOne;
  const spy=vi.spyOn(proto,'findOne').mockImplementation(async function(...args){
    const result=await original.apply(this,args);
    if (this.collectionName==='conversations' && result?.step==='DISPATCH' && !args[1]?.session) {
      spy.mockRestore(); throw Error('lost runtime');
    }
    return result;
  });
  await send(a,id).catch(()=>{});
  await a.stop();
  const action=await db.collection('actions').findOne();
  expect([posts.length,action?.status]).toEqual([0,'Pending']);
  advance(65000);
  const b=await boot(),c=await boot(second);
  await Promise.all([b.tick(),c.tick()]);
  await b.tick();
  expect([posts.length,effects.length,posts[0]?.key===action.idempotencyKey, effects[0]?.payment_mode]).toEqual([1,1,true,'PREPAID_PENDING']);
  expect(posts[0].body).toEqual({mode:'prepaid'});
}));

it('durability: Submitted without evidence stays unknown across restart without repost',()=>fixture(async ({boot,start,send,db,posts,effects,hooks,advance})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  hooks.beforeEffect=()=>{ advance(65000); throw Error('lost'); };
  await send(a,id).catch(()=>{});
  const actions=db.collection('actions');
  expect((await actions.findOne()).status).toBe('Submitted');
  await a.stop();
  const b=await boot();
  await b.tick(); await b.tick();
  expect([posts.length,effects.length,(await actions.findOne()).status]).toEqual([1,0,'Uncertain']);
}));

it.each(['revision','takeover','payload','claim'])('durability: fence changed %s at authorization',fault=>fixture(async ({boot,start,send,db,hooks,posts})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  hooks.eligible=async ()=>{
    const actions=db.collection('actions');
    if (fault==='payload') await actions.updateOne({},{$set:{payload:null}});
    if (fault==='claim') await actions.updateOne({},{$inc:{generation:1}});
    if (fault==='revision') await db.collection('conversations').updateOne({conversationId:id},{$inc:{stateSeq:1}});
    if (fault==='takeover') await db.collection('conversations').updateOne({conversationId:id},{$set:{takeover:true}});
    return true;
  };
  await send(a,id).catch(()=>{});
  expect(posts.length).toBe(0);
}));

it('durability: STOP preempts an unsubmitted approval and silences old owner',()=>fixture(async ({boot,start,send,row,hooks,posts,effects})=>{
  const a=await boot(), b=await boot();
  const {conversation_id:id}=await start(a);
  let ack;
  hooks.eligible=async ()=>{ ack=await send(b,id,'STOP','stop'); return true; };
  const prior=await send(a,id).catch(()=>null);
  expect((await send(b,id,'STOP','again')).messages).toHaveLength(0);
  const late=await send(b,id,'yes','later');
  expect([ack?.messages.length,prior?.messages.length??0,late.messages.length,(await row(id)).suppressed,
    posts.map(p=>p.op),effects.length]).toEqual([1,0,0,true,['opt-out'],1]);
}));

it('durability: restart recovers STOP after a lost dispatch opportunity',()=>fixture(async ({boot,start,send,db,posts,row,advance})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  interrupt(db,'actions','findOneAndUpdate',query=>!!query.$or);
  await send(a,id,'STOP');
  expect([(await row(id)).suppressed,posts.length]).toEqual([true,0]);
  const seq=(await row(id)).messageSeq;
  await a.stop(); advance(65000);
  const b=await boot(); await b.tick(); await b.tick();
  expect([posts.map(p=>p.op),(await row(id)).messageSeq]).toEqual([['opt-out'],seq]);
}));

it('durability: edited proposal defeats a racing approval from the previous revision',()=>fixture(async ({boot,start,send,db,posts,row,state,event})=>{
  event.reason_code='ADDRESS_ISSUE';
  const a=await boot(), b=await boot();
  const {conversation_id:id}=await start(a);
  await send(a,id,'Flat 12, Synthetic Road, near Test Park, 123456','draft');
  const revision=(await state(id)).proposal.revision;
  const proto=Object.getPrototypeOf(db.collection('conversations'));
  const original=proto.findOneAndUpdate;
  const spy=vi.spyOn(proto,'findOneAndUpdate').mockImplementation(async function(...args){
    if (this.collectionName==='conversations' && args[0].$or) {
      spy.mockRestore(); await send(b,id,'Flat 14, Synthetic Road, near Test Park, 123456','edit');
    }
    return original.apply(this,args);
  });
  await send(a,id);
  expect([(await row(id)).stateSeq>revision,!!(await state(id)).confirmed,posts.length,
    await db.collection('actions').countDocuments()]).toEqual([true,false,0,0]);
}));

it('durability: address projection survives persistence without cleartext fields',()=>fixture(async ({boot,start,send,db,posts,state,event,effects})=>{
  event.reason_code='ADDRESS_ISSUE';
  const a=await boot();
  const {conversation_id:id}=await start(a);
  await send(a,id,'Flat 12, Synthetic Road, near Test Park, 123456','address');
  const approved=(await state(id)).proposal?.payload;
  expect(Boolean(approved)).toBe(true);
  await send(await boot(),id);
  const expected={line1:`${approved.house}, ${approved.addressLine}`,city:approved.city,landmark:approved.landmark,pincode:approved.pincode};
  expect([posts.length,effects.length,JSON.stringify(posts[0]?.body)===JSON.stringify({line1:expected.line1,landmark:expected.landmark,city:expected.city,pincode:expected.pincode}),
    Object.entries(expected).every(([k,v])=>effects[0]?.address[k]===v)]).toEqual([1,1,true,true]);
  for (const collection of ['actions','conversations','conversationMessages']) {
    const raw=JSON.stringify(await db.collection(collection).find().toArray());
    expect(raw.includes('Synthetic Road')).toBe(false);
  }
}));

it('receipts: stale yes cannot approve a later proposal',()=>fixture(async ({boot,start,send,event,posts,row,state})=>{
  event.reason_code='CUSTOMER_REFUSED';
  const a=await boot();
  const {conversation_id:id}=await start(a);
  const before=await send(a,id);
  await send(a,id,'cancel my order','draft');
  expect((await state(id)).step).toBe('CONFIRMATION');
  const seq=(await row(id)).messageSeq;
  const after=await send(await boot(),id).catch(()=>null);
  expect([posts.length,(await row(id)).messageSeq-seq]).toEqual([0,0]);
  expect(after).toEqual(before);
}));

it('receipts: tenant scoped independent approvals',()=>fixture(async ({boot,start,send,posts,shipment,event})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  await send(a,id);
  shipment.payment_mode=event.payment_mode;
  const {conversation_id:other}=await start(a,'synthetic-tenant-b');
  expect(other).not.toBe(id);
  await send(a,other);
  expect(new Set(posts.map(p=>p.key)).size).toBe(2);
}));

it('receipts: abandoned owner retries original revision, duplicate append fences publication',()=>fixture(async ({boot,start,send,row,db,posts})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  const filter={conversationId:id};
  await db.collection('conversations').updateOne(filter,{$set:{leaseOwner:'busy',leaseExpiresAt:new Date(Date.now()+30000)}});
  await expect(send(a,id)).rejects.toThrow();
  const receipt=await db.collection('conversationMessages').findOne({source:'receipt',result:{$exists:false}});
  await db.collection('conversations').updateOne(filter,{$set:{leaseOwner:null,submissions:[`customer:${receipt._id}`]}});
  const b=await boot();
  await expect(send(b,id)).rejects.toMatchObject({code:'EVAL_UNAVAILABLE'});
  expect([(await row(id)).messageSeq,posts.length]).toEqual([1,0]);
  await db.collection('conversations').updateOne(filter,{$unset:{submissions:''}});
  await send(b,id);
  expect([(await row(id)).messageSeq,posts.length]).toEqual([3,1]);
}));

const faults=['control','lost','late','delayed','mismatch','unavailable','competing','crash','rejected'];
it.each(['retry','takeover','stop'])('reload: verified before reply then %s',mode=>fixture(async ({boot,start,send,state,row,db,posts,hooks,advance})=>{
  const a=await boot();
  const {conversation_id:id}=await start(a);
  const revision=(await state(id)).proposal.revision;
  hooks.afterEffect=()=>interrupt(db,'conversations','updateOne',q=>q.stateSeq===revision+1);
  await expect(send(a,id)).rejects.toThrow('synthetic interruption');
  delete hooks.afterEffect;
  expect((await state(id)).step).toBe('DISPATCH');
  await a.stop(); advance(65000);
  const b=await boot();
  if (mode==='takeover') await db.collection('conversations').updateOne({conversationId:id},{$set:{takeover:true}});
  if (mode==='stop') await send(b,id,'STOP','stop');
  const before=await row(id);
  const retry=await send(b,id);
  expect(retry.messages.length).toBe(mode==='retry'?1:0);
  expect(await send(b,id)).toEqual(retry);
  await b.tick(); await b.tick();
  const after=await row(id);
  expect(after.messageSeq-before.messageSeq).toBe(mode==='retry'?1:0);
  expect(posts.filter(p=>p.op==='payment-mode').length).toBe(1);
  if (mode==='retry') expect((await state(id)).step).toBe('VERIFIED');
  else expect(after.stateSeq).toBe(before.stateSeq);
}));

it.each(faults)('reconciliation: %s',fault=>fixture(async ({boot,start,send,state,db,posts,effects,hooks,event,row,advance})=>{
  event.reason_code='ADDRESS_ISSUE';
  const a=await boot();
  const {conversation_id:id}=await start(a);
  await send(a,id,'Flat 12, Synthetic Road, near Test Park, 123456','draft');
  const {proposal}=await state(id);
  const approved=proposal.payload;
  const expected={line1:`${approved.house}, ${approved.addressLine}`,city:approved.city,landmark:approved.landmark,pincode:approved.pincode};
  const matches=address=>Object.keys(address).length===4 && Object.entries(expected).every(([k,v])=>address[k]===v);
  let polls=0;
  hooks.reject=fault==='rejected';
  hooks.afterEffect=()=>{
    if (fault==='lost') throw Error('lost response');
    if (fault==='crash') interrupt(db,'conversations','updateOne',q=>q.stateSeq===proposal.revision+1);
  };
  hooks.read=shipment=>{
    const result=structuredClone(shipment);
    if (effects.length) {
      polls++;
      if (fault==='late' && polls===1) advance(25500);
      if (fault==='mismatch') result.address.landmark='Different';
      if (fault==='unavailable' || fault==='delayed' && polls===1) return Response.json({});
      if (fault==='competing') result.timeline.push({...result.timeline.at(-1),at:'2026-01-03T00:00:00Z'});
    }
    return Response.json(result);
  };
  const ok=await send(a,id).then(()=>true,()=>false);
  const seq=(await row(id)).messageSeq;
  await a.stop();
  const b=await boot();
  for(let i=0;i<7;i++){ advance(120000); await b.tick(); }
  const action=await db.collection('actions').findOne();
  const chat=await state(id);
  const correct=effects.filter(e=>matches(e.address)).length;
  console.info('schedule',fault,posts.length,effects.length,correct,action.status,chat.step,polls,ok);
  const review=['mismatch','unavailable','competing'].includes(fault);
  const rejected=fault==='rejected';
  expect([ok,posts.length,matches(posts[0].body),effects.length,correct,(await row(id)).messageSeq-seq]).toEqual([
    ['control','lost'].includes(fault),1,true,+!rejected,+!rejected,0]);
  expect(action.status).toBe(review?'Requires human intervention':rejected?'Failed':'Verified');
  expect(chat.step).toBe(review?'UNCERTAIN':rejected?'FAILED':'VERIFIED');
  expect(polls).toBeLessThanOrEqual(6);
  const before=(await row(id)).stateSeq;
  await b.tick(); await b.tick();
  expect([(await row(id)).stateSeq,posts.length]).toEqual([before,1]);
  if (review || rejected) await expect(send(b,id)).rejects.toMatchObject({code:'EVAL_WRITE_UNRESOLVED'});
  else {
    const replay=await send(b,id);
    expect(replay.messages.length).toBe(1);
    expect(await send(b,id)).toEqual(replay);
  }
  expect(posts.length).toBe(1);
}),15000);
