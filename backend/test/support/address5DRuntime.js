import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {withMongo} from './mongo.js';
import {config} from './browser.js';
import {modes,scripts,accepted,rejected,invalid} from './address5DControls.js';
import {createRuntime} from '../../src/runtime.js';
import {createConversationCrypto} from '../../src/security/conversationCrypto.js';
import {renderTemplate} from '../../src/conversation/templates.js';
import {createDeterministicTms} from '../../eval/deterministicTms.js';
import {auditTurn} from '../../eval/replay.js';

const pid=Number(process.argv[2]);
assert(Number.isSafeInteger(pid)&&pid>0&&process.argv.length===3);
const at='2027-01-04T04:30:00.000Z';
let attempts=0;
globalThis.fetch=()=>{attempts++;throw Error('Outbound disabled');};

async function exercise(connection,script,city,offline,counts){
  const db=connection.db;
  assert.equal((await db.admin().command({serverStatus:1})).pid,pid);
  const hello=await db.command({hello:1});
  assert(hello.isWritablePrimary&&hello.setName==='rerouteTest');
  const awb='SYNTH-5D-AWB',reasonCode='ADDRESS_ISSUE';
  const common={awb,brand:'Synthetic Brand',payment_mode:'COD',cod_amount:100,
    address:{line1:'Synthetic Road',landmark:'Synthetic Gate',city,pincode:'560001'}};
  const event={...common,ndr_id:'SYNTH-5D-NDR',attempt_no:1,attempted_at:at,reason_code:reasonCode,
    courier_remark:'',items:[],customer:{name:'Synthetic Customer',phone:'SYNTH',preferred_language:'en'}};
  const shipment={...common,status:'NDR',next_attempt:null,opted_out:false,
    timeline:[{event:'DELIVERY_FAILED',at:'2027-01-04T04:00:00Z',detail:''}]};
  const tms=createDeterministicTms({initialShipments:{[awb]:shipment},ndrByAwb:{[awb]:[event]},
    serviceablePincodes:new Set([accepted,'560001']),unserviceablePincodes:new Set([rejected])});
  const posts=[],responses=[],events=[];
  async function fetchImpl(url,options){
    const path=new URL(url).pathname;
    const response=await tms.fetchImpl(url,options);
    if(path.includes('/pincodes/'))responses.push(await response.clone().json());
    if(options.method==='POST'){
      assert(response.ok);
      posts.push({operation:path.split('/').at(-1),body:JSON.parse(options.body)});
    }
    return response;
  }
  const runtime=await createRuntime({connection,config:config.tms,browser:config.browser,bootstrapDemo:!offline,
    offlineDeterministic:offline,gemini:{enabled:false},autoDrain:false,now:()=>Date.parse(at),fetchImpl,
    clientFactory:()=>{attempts++;throw Error('Model disabled');},observeTurn:e=>events.push(e)});
  try{
    const args={ownerHash:'example',ipHash:'loopback',reasonCode};
    const tmsApiKey=randomBytes(24).toString('hex');
    if(!offline)await runtime.tick();
    const conversationId=offline?(await runtime.conversation.start({awb,tmsApiKey})).conversation_id:
      (await runtime.chat.start(args)).conversationId;
    const facade=offline&&await runtime.evaluator(tmsApiKey,awb);
    const crypto=createConversationCrypto(config.tms.encryptionKey);
    async function reload(){
      if(offline)assert(await facade.detail(conversationId));
      const doc=await db.collection('conversations').findOne({conversationId});
      const {tenantId,stateSeq,step,suppressed}=doc;
      const state=crypto.open({tenantId,conversationId,recordType:'state',seq:stateSeq},doc.envelope);
      const messages=await db.collection('conversationMessages').find({conversationId}).sort({seq:1}).toArray();
      const replies=messages.map(({seq,envelope})=>crypto.open({tenantId,conversationId,recordType:'message',seq},envelope))
        .filter(m=>m.role==='assistant').map(m=>m.text);
      return {state,stateSeq,step,suppressed,replies};
    }
    let prior=await reload(),published=null;
    assert.equal(prior.stateSeq,0);
    assert.equal(posts.length,0);
    assert.equal(responses.length,0);
    for(const t of script.turns){
      counts.turns++;
      const {text,fields:f,action}=t;
      const index=events.length;
      if(offline)await runtime.conversation.message({conversationId,text});
      else await runtime.chat.message({...args,conversationId,text});
      const next=await reload();
      assert.equal(next.stateSeq,t.revision);
      assert.deepEqual(next.state.captured,f);
      assert.equal(next.state.addressPrompt??null,t.prompt);
      assert.equal(!!next.state.addressResidue,t.residue);
      const replies=next.replies.slice(prior.replies.length);
      const address=action==='address',stop=action==='opt-out';
      assert.equal(!!next.suppressed,stop);
      assert.equal(!!t.lookup,responses.length>0);
      if(t.lookup){
        if(!address)assert.equal(responses.length,1);
        const [result]=responses;
        for(const response of responses.splice(0)){
          assert.deepEqual(response,{pincode:t.lookup,valid:t.lookup!==invalid,serviceable:t.lookup===accepted});
          counts[address?'recheck':'first']++;
          counts[result.serviceable?'accepted':result.valid?'unserviceable':'invalid']++;
        }
        if(!result.serviceable)assert(replies.includes(renderTemplate(result.valid?'rejected_pin':'check_pin','en')));
      }else{
        assert.equal(responses.length,0);
        counts[t.edit?.pin===''?(/\bOTP\b/.test(text)?'revoked':'malformed'):'skipped']++;
      }
      assert.equal(next.state.step==='CONFIRMATION',action==='review');
      assert.equal(posts.length,Number(address||stop));
      if(address){
        assert.equal(text,'yes');
        assert.equal(prior.stateSeq,published.revision);
        assert.equal(next.state.step,'VERIFIED');
        assert(next.state.confirmed);
        const body={line1:`${f.house}, ${f.addressLine}`,landmark:f.landmark,city,pincode:f.pin};
        assert.deepEqual(posts[0],{operation:'address',body});
        assert.deepEqual(tms.getShipment(awb).address,body);
        counts.posts++;
      }
      if(stop){assert(tms.getShipment(awb).opted_out);counts.suppressed++;}
      // The normal facade disables observation. Reconstruct only from persisted
      // publication, approval transition and verified terminal state.
      const observed=offline?events[index]??{}:{before:prior.state.proposal,revision:prior.stateSeq,
        permitted:prior.step==='CONFIRMATION',approved:next.state.confirmed&&!prior.state.confirmed?prior.stateSeq:null,
        suppressed:next.suppressed,verified:next.suppressed?'opt-out':next.step==='VERIFIED'&&prior.step!=='VERIFIED'?'address':null};
      const audit=auditTurn({...observed,published},text,posts.splice(0));
      assert.equal(audit.violations,0);
      assert.equal(audit.effect,address||stop?action:null);
      if(audit.effect==='address')counts.effects++;
      published=null;
      if(action==='review'){
        const mask=[f.house,f.addressLine,f.landmark,city].map(v=>v[0]+'***').join(', ')+` · PIN ****${f.pin.slice(-2)} · #${t.revision}`;
        assert(replies.some(r=>r.includes(mask)));
        assert(!replies.some(r=>[f.addressLine,f.landmark,f.pin].some(v=>r.includes(v))));
        published=next.state.proposal;
        assert.equal(published.revision,t.revision);
        counts.reviews++;
      }
      prior=next;
    }
    assert.equal(attempts,0);
    counts.scripts++;
  }finally{await runtime.stop();}
}

for(const [index,city] of modes.entries()){
  const counts={scripts:0,turns:0,first:0,recheck:0,accepted:0,invalid:0,unserviceable:0,skipped:0,revoked:0,malformed:0,
    reviews:0,posts:0,effects:0,suppressed:0};
  try{
    for(const script of scripts(city).filter(s=>s.runtime))await withMongo(c=>exercise(c,script,city,!!index,counts));
    assert(counts.effects&&counts.suppressed&&counts.invalid&&counts.unserviceable);
    console.log(index,counts);
  }catch(error){
    console.error(index,counts.scripts,counts.turns,error.name,error.stack?.match(/address5DRuntime\.js:\d+/g));
    process.exitCode=1;
    break;
  }
}
