import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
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
  finally { for (const runtime of runtimes) await runtime.stop(); }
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
