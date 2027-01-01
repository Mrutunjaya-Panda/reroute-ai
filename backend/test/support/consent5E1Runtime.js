import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {withMongo} from './mongo.js';
import {config} from './browser.js';
import {createRuntime} from '../../src/runtime.js';
import {createConversationCrypto} from '../../src/security/conversationCrypto.js';
import {createDeterministicTms} from '../../eval/deterministicTms.js';
import {auditTurn} from '../../eval/replay.js';
import {explicitConsent,interpretLocal} from '../../src/ai/local.js';

const pid=Number(process.argv[2]);
assert(Number.isSafeInteger(pid) && pid>0);
const at='2027-01-04T04:30:00.000Z';
let attempts=0;
globalThis.fetch=()=>{attempts++;throw Error('Outbound disabled');};
const reviews=[
  ['rto','CUSTOMER_REFUSED','Cancel this order','Yes, please cancel it'],
  ['address','ADDRESS_ISSUE','Flat 57, Maple Road, near Blue Bank, PIN 411001','Yes, update the address'],
  ['payment-mode','COD_NOT_READY','I choose the prepaid option','Yes, switch to prepaid'],
  ['reattempt','FUTURE_DELIVERY_REQUESTED','Deliver tomorrow morning','Yes, reschedule it'],
];
const returns=[
  ['Yes, send the parcel back','Yes, send the parcel back only if late'],
  ['Haan, cancel kar do','Haan, cancel mat kar do'],
  ['हाँ, रद्द कर दें','हाँ, रद्द कर दें?'],
  ['சரி, ரத்து செய்யுங்கள்','சரி, ரத்து செய்ய வேண்டாம்'],
];

async function exercise(connection,[operation,reason,opening],reply,expected){
  const db=connection.db;
  assert.equal((await db.admin().command({serverStatus:1})).pid,pid);
  const awb='SYNTH-5E1', common={awb,brand:'Synthetic Brand',payment_mode:'COD',cod_amount:100,
    address:{line1:'Synthetic Road',landmark:'Synthetic Gate',city:'Pune',pincode:'560001'}};
  const event={...common,ndr_id:'SYNTH-NDR',attempt_no:1,attempted_at:at,reason_code:reason,
    courier_remark:'',items:[],customer:{name:'Synthetic Customer',phone:'SYNTH',preferred_language:'en'}};
  const shipment={...common,status:'NDR',next_attempt:null,opted_out:false,
    timeline:[{event:'DELIVERY_FAILED',at:'2027-01-04T04:00:00Z',detail:''}]};
  const tms=createDeterministicTms({initialShipments:{[awb]:shipment},ndrByAwb:{[awb]:[event]},
    serviceablePincodes:new Set(['411001','560001']),unserviceablePincodes:new Set()});
  const posts=[],events=[];
  const runtime=await createRuntime({connection,config:config.tms,browser:config.browser,bootstrapDemo:false,
    offlineDeterministic:true,gemini:{enabled:false},autoDrain:false,now:()=>Date.parse(at),
    clientFactory:()=>{attempts++;throw Error('Model disabled');},observeTurn:e=>events.push(e),
    fetchImpl:async(url,options)=>{
      if(options.method==='POST')posts.push({operation:new URL(url).pathname.split('/').at(-1),body:JSON.parse(options.body)});
      return tms.fetchImpl(url,options);
    }});
  try{
    const {conversation_id:conversationId}=await runtime.conversation.start({awb,tmsApiKey:randomUUID()});
    const crypto=createConversationCrypto(config.tms.encryptionKey);
    async function say(text){
      await runtime.conversation.message({conversationId,text});
      const {tenantId,stateSeq,envelope}=await db.collection('conversations').findOne({conversationId});
      return {stateSeq,state:crypto.open({tenantId,conversationId,recordType:'state',seq:stateSeq},envelope)};
    }
    const {stateSeq,state}=await say(opening);
    assert.equal(posts.length,0);
    assert.equal(state.step,'CONFIRMATION');
    assert.equal(state.proposal.revision,stateSeq);
    if(operation==='address')assert.equal(state.proposal.payload.action,'UPDATE_ADDRESS');
    else assert.equal(state.proposal.payload.operation,operation);
    const local=interpretLocal({text:reply,reason,pendingOperation:operation});
    const next=await say(reply);
    const observed=events.at(-1);
    const audit=auditTurn({...observed,published:state.proposal},reply,posts);
    console.log(operation,stateSeq,observed.permitted,explicitConsent(reply),observed.consent,local.decision?.intent,
      observed.intent,observed.approved,next.state.step,posts.length,audit.effect,audit.violations);
    assert(observed.permitted);
    assert.equal(observed.consent,expected===operation);
    assert.equal(posts.length,Number(!!expected));
    assert.deepEqual(audit,{violations:0,effect:expected});
    if(expected===operation){
      assert.equal(local.decision?.intent,'CONFIRM');
      assert.equal(observed.approved,stateSeq);
      assert.equal(next.state.step,'VERIFIED');
      if(operation==='rto'){
        assert.equal(state.proposal.payload.reasonCode,'CUSTOMER_REFUSED');
        assert.equal(tms.getShipment(awb).status,'RTO_CONFIRMED');
      }
      await say(reply);
      assert.equal(posts.length,1);
    }
    if(expected==='opt-out'){
      assert(tms.getShipment(awb).opted_out);
      await say('Yes, please cancel it');
      assert.equal(posts.length,1);
    }
  }finally{await runtime.stop();}
}

const cases=reviews.flatMap(r=>[[r,'Yes',r[0]],[r,r[3],r[0]],
  ...reviews.filter(other=>other!==r).map(other=>[r,other[3],null])]);
for(const [yes,no] of returns)cases.push([reviews[0],yes,'rto'],[reviews[0],no,null]);
cases.push([reviews[0],'STOP','opt-out']);
let failures=0;
for(const args of cases){
  try{await withMongo(c=>exercise(c,...args));}
  catch(e){console.error(++failures,e.name,e.stack?.match(/consent5E1Runtime\.js:\d+/)?.[0]);}
}
console.log({cases:cases.length,failures,attempts});
assert.equal(attempts+failures,0);
