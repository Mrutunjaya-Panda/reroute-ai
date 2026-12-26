const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { interpretLocal } from '../src/ai/local.js';

async function proposed() {
  const posts = [], row = {stateSeq:0};
  const repo = {
    findActive:()=>null, create:({state})=>Object.assign(row,{state,conversationId:'synthetic'}),
    acquireTurn:()=>true, releaseTurn() {}, appendMessage() {}, load:()=>structuredClone(row),
    saveState(id,state,seq) { assert.equal(seq,row.stateSeq); row.state=structuredClone(state); return ++row.stateSeq; },
    markSuppressed(){row.suppressed=true;}
  };
  const engine = createOrchestrator({conversations:{scoped:()=>repo}, now:()=>Date.parse('2027-01-04T04:30Z'),
    contextLoader:{load:()=>({awb:'synthetic',reasonCode:'CUSTOMER_NOT_REACHABLE',preferredLanguage:'en'})},
    nlu:{interpret: input=>({decision:interpretLocal(input).decision ?? {intent:'CONFIRM'}})},
    dispatch:({intent})=>{ posts.push(structuredClone(intent)); return {status:'verified'}; }});
  await engine.init({}, {awb:'synthetic'});
  const say = (text,extras)=>engine.turn({}, {conversationId:row.conversationId,text,...extras});
  await say('tomorrow morning');
  assert.equal(row.state.pendingAction.slot,'morning');
  return {row,posts,say};
}

for (const [text,extras] of [['yes but later'],['yes?'],['yes not morning'],['no'],['maybe'],['yes',{addressDraft:{}}]]) {
  test(`no stale dispatch after ${text} or structured edit`,async()=>{
    const {say,posts}=await proposed();
    await say(text,extras); await say('yes');
    assert.deepEqual(posts,[]);
  });
}
test('replacement needs a fresh summary and separate yes',async()=>{
  const {say,posts}=await proposed();
  const reply=await say('yes instead tomorrow evening');
  assert.deepEqual(posts,[]);
  assert.match(reply.messages[0],/evening/i);
  await say('yes'); await say('yes');
  assert.deepEqual(posts,[{operation:'reattempt',date:'2027-01-05',slot:'evening'}]);
});
test('unchanged consent once',async()=>{
  const {say,posts}=await proposed(); await say('YES!'); await say('yes');
  assert.deepEqual(posts,[{operation:'reattempt',date:'2027-01-05',slot:'morning'}]);
});
test('language of bare assent cannot alter or invalidate the reviewed payload',async()=>{
  const {say,posts}=await proposed();
  await say('हाँ');
  assert.deepEqual(posts,[{operation:'reattempt',date:'2027-01-05',slot:'morning'}]);
});
for (const mutation of [r=>r.stateSeq++,r=>r.state.pendingAction.slot='evening',r=>r.takeover=true,r=>r.suppressed=true]) {
  test(`fence ${mutation}`,async()=>{
    const {say,posts,row}=await proposed(); mutation(row); await say('yes'); assert.deepEqual(posts,[]);
  });
}
test('STOP overrides approval and suppresses later yes',async()=>{
  const {say,posts,row}=await proposed(); await say('yes, STOP'); await say('yes');
  assert.equal(row.suppressed,true); assert.deepEqual(posts.map(p=>p.operation),['opt-out']);
});
