const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { createNlu } from '../src/ai/nlu.js';

async function schedule(reasonCode='CUSTOMER_NOT_REACHABLE',start='2027-01-04T04:30Z') {
  let clock=Date.parse(start);
  const row={stateSeq:0}, events=[], posts=[];
  const repo={findActive:()=>null,create:({state})=>Object.assign(row,{state,conversationId:'test'}),
    load:()=>structuredClone(row),acquireTurn:()=>true,releaseTurn(){},appendMessage(){},
    saveState(id,state,seq){assert.equal(seq,row.stateSeq);row.state=structuredClone(state);return ++row.stateSeq;}};
  const engine=createOrchestrator({conversations:{scoped:()=>repo},now:()=>clock,
    contextLoader:{load:()=>({awb:'test',reasonCode,preferredLanguage:'en'})},nlu:createNlu(),
    observeTurn:e=>events.push(e),dispatch:({intent})=>{posts.push(structuredClone(intent));return {status:'verified'};}});
  await engine.init({},{awb:'test'});
  return {row,posts,advance:ms=>clock+=ms,async say(text){
    const {messages}=await engine.turn({},{conversationId:'test',text});
    return {...events.at(-1),reply:messages[0]};
  }};
}

for (const reason of ['CUSTOMER_NOT_REACHABLE','FUTURE_DELIVERY_REQUESTED']) {
  for (const [date,slot,canonical,yes] of [
    ['day after tomorrow','morning','morning','yes'],['parso','dopahar','afternoon','haan'],
    ['परसों','शाम','evening','हाँ'],['நாளை மறுநாள்','மதியம்','afternoon','சரி'],
  ]) test(`${reason}: ${date} ${slot} in either order`,async()=>{
    for (const order of [[date,slot],[slot,date]]) {
      const {row,posts,say}=await schedule(reason);
      const partial=await say(order[0]);
      assert.deepEqual(partial.draft,order[0]===date?{date:'2027-01-06'}:{slot:canonical});
      assert.ok(!row.state.pendingAction);
      await say('Hindi');
      const proposal=await say(order[1]);
      assert.ok(proposal.reply.includes(`2027-01-06 (${canonical})`));
      assert.deepEqual(proposal.draft,{date:'2027-01-06',slot:canonical});
      assert.deepEqual(posts,[]);
      assert.equal((await say(yes)).verified,'reattempt'); await say(yes);
      assert.deepEqual(posts,[{operation:'reattempt',...proposal.draft}]);
    }
  });
}

test('date edits never borrow a previous date for ambiguous numeric input',async()=>{
  const {say,row,posts}=await schedule();
  await say('tomorrow morning');
  await say('05/06 evening');
  assert.deepEqual(row.state.captured,{slot:'evening'});
  await say('yes');
  assert.deepEqual(posts,[]);
  await say('2027/01/06');
  assert.deepEqual(row.state.pendingAction,{operation:'reattempt',date:'2027-01-06',slot:'evening'});
});

test('equivalent relative dates agree; a past Hindi reference cannot become tomorrow',async()=>{
  const {say,row}=await schedule();
  await say('tomorrow, in 1 day, morning');
  assert.equal(row.state.pendingAction?.date,'2027-01-05');
  await say('बीता कल शाम');
  assert.deepEqual(row.state.captured,{slot:'evening'});
});

test('longest relative form, then independent revisions require separate consent',async()=>{
  const {say,posts}=await schedule();
  assert.equal((await say('day after tomorrow morning')).draft.date,'2027-01-06');
  assert.deepEqual((await say('yes, instead tomorrow')).draft,{date:'2027-01-05',slot:'morning'});
  assert.deepEqual((await say('हाँ, शाम')).draft,{date:'2027-01-05',slot:'evening'});
  assert.deepEqual(posts,[]);
  await say('yes');
  assert.deepEqual(posts,[{operation:'reattempt',date:'2027-01-05',slot:'evening'}]);
});

test('split relative date and abbreviated correction survive reload; conflicting dates clear',async()=>{
  const {say,row,posts}=await schedule();
  await say('in two days');
  assert.deepEqual(row.state.captured,{date:'2027-01-06'});
  await say('afternoon');
  await say('tomorrow or in two days');
  assert.deepEqual(row.state.captured,{slot:'afternoon'});
  await say('yes');
  await say('tmrw');
  const expected={operation:'reattempt',date:'2027-01-05',slot:'afternoon'};
  assert.deepEqual(row.state.pendingAction,expected);
  assert.deepEqual(posts,[]);
  await say('Yes, I confirm');
  assert.deepEqual(posts,[expected]);
});

test('invalid and conflicting replacements clear only incompatible fields',async()=>{
  for (const [edit,remain] of [['night',{date:'2027-01-05'}],['morning or evening',{date:'2027-01-05'}],
    ['today or tomorrow',{slot:'morning'}],['2027-01-08',{slot:'morning'}],['yesterday',{slot:'morning'}]]) {
    const {say,posts,row}=await schedule();
    await say('tomorrow morning'); await say(`yes, ${edit}`);
    assert.deepEqual(row.state.captured,remain);
    assert.ok(!row.state.pendingAction); await say('yes'); assert.deepEqual(posts,[]);
  }
});

test('Sunday excluded, +3 permitted; other reasons cannot reschedule',async()=>{
  const {say,posts}=await schedule(undefined,'2027-01-08T10:00Z');
  await say('day after tomorrow afternoon'); await say('yes'); assert.deepEqual(posts,[]);
  await say('2027-01-11'); await say('yes');
  assert.deepEqual(posts,[{operation:'reattempt',date:'2027-01-11',slot:'afternoon'}]);
  const other=await schedule('ADDRESS_ISSUE');
  await other.say('today morning'); await other.say('yes'); assert.deepEqual(other.posts,[]);
});

test('IST midnight: split date stays absolute; expired consent asks again',async()=>{
  const {say,posts,advance}=await schedule(undefined,'2027-01-04T18:29Z');
  await say('tomorrow'); advance(60000);
  assert.equal((await say('morning')).draft.date,'2027-01-05');
  advance(86400000);
  assert.ok((await say('yes')).reply); assert.deepEqual(posts,[]);
  await say('today'); await say('yes');
  assert.deepEqual(posts,[{operation:'reattempt',date:'2027-01-06',slot:'morning'}]);
});
