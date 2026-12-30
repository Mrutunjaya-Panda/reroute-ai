import {it,expect,vi} from 'vitest';
import {createOrchestrator} from '../src/conversation/orchestrator.js';
import {createNlu} from '../src/ai/nlu.js';
import {run} from './support/contextHarness7.js';

const future='FUTURE_DELIVERY_REQUESTED', cod='COD_NOT_READY', refusal='CUSTOMER_REFUSED';
const schedule={operation:'reattempt',date:'2026-12-30',slot:'morning'};
const prepaid={operation:'payment-mode',mode:'prepaid'};
const rto={operation:'rto',reasonCode:refusal};
for(const edit of ['tomorrow is wrong','cancel that','not tomorrow']){
  it(`requires a fresh date after ${edit}`,async()=>{
    const s=await session(future,'RESCHEDULE');
    await s.turn('tomorrow morning',schedule);
    await s.turn(edit);
    expect(s.row.state.captured.date).toBeFalsy();
    await s.turn('evening');
    await s.turn('yes');
    const fresh={...schedule,date:'2026-12-31',slot:'evening'};
    await s.turn('day after tomorrow evening',fresh);
    await s.approve(fresh);
  });
}
it('holds an interrupted slot edit for clarification',async()=>{
  const s=await session(future,'RESCHEDULE');
  await s.turn('tomorrow morning',schedule);
  await s.turn('wait, evening instead');
  expect(s.row.state.captured).toEqual({date:schedule.date});
  await s.turn('yes');
});
for(const edit of ['I already paid online','no']){
  it(`does not renew prepaid on switch after ${edit}`,async()=>{
    const s=await session(cod,'PREPAID');
    await s.turn(edit);
    await s.turn('Hindi please');
    await s.turn('yes');
  });
}
it('reviews a live prepaid offer again after switching',async()=>{
  const s=await session(cod,'PREPAID');
  await s.turn('Hindi please',prepaid);
  await s.approve(prepaid);
});
const clone=x=>JSON.parse(JSON.stringify(x));
async function session(reasonCode,intent){
  const row={stateSeq:0}, effects=[], conversationId='test';
  const now=()=>Date.parse('2026-12-29T06:00Z');
  const replies=[];
  const repo={findActive:()=>null,create:({state})=>{row.state=clone(state);return {conversationId};},
    load:()=>clone(row),acquireTurn:()=>true,releaseTurn(){},
    appendMessage(_,m){if(m.role==='assistant')replies.push(m.text);return true;},
    saveState(_,state,seq){expect(seq).toBe(row.stateSeq);row.state=clone(state);return ++row.stateSeq;}};
  const infer=vi.fn(()=>({ok:true,decision:{intent,dateToken:'tomorrow',slot:'morning',confirmation:true}}));
  const reload=()=>createOrchestrator({now,conversations:{scoped:()=>repo},nlu:createNlu({now,adapter:{infer}}),
    contextLoader:{load:()=>({awb:'test',reasonCode,preferredLanguage:'en',paymentMode:'COD'})},
    dispatch:({intent})=>{effects.push(intent);return {status:'verified'};}});
  await reload().init({},{});
  async function turn(text,offer=null){
    await reload().turn({},{conversationId,text});
    expect(effects).toEqual([]);
    expect(row.state.pendingAction??null).toEqual(offer);
    expect(row.state.proposal?.payload??null).toEqual(offer);
    if(offer)expect(row.state.proposal.revision).toBe(row.stateSeq);
  }
  async function approve(effect){
    for(let i=0;i<2;i++)await reload().turn({},{conversationId,text:'yes'});
    expect(effects).toEqual([effect]);
  }
  return {turn,approve,row,infer,replies};
}

for(const [reason,intent] of [[cod,'CONFIRM'],[cod,'PREPAID'],[refusal,'CANCEL_ORDER'],['CUSTOMER_NOT_REACHABLE','RESCHEDULE']]){
  it(`generic interest bypasses ${intent} without transferring ownership`,async()=>{
    const s=await session(reason,intent);
    for(const text of ['interesting idea','yes']){
      s.replies.length=0;
      await s.turn(text);
      expect(s.infer).not.toHaveBeenCalled();
      expect(s.row.takeover).toBeFalsy();
      expect(s.replies).toHaveLength(1);
    }
  });
}

it('suspends grounded COD inference on takeover through late approval and jobs',async()=>{
  // The harness awaits engine.takeover inside infer, before returning PREPAID.
  const result=await run({reason:cod,language:'en',steps:[
    {text:'I would like the online option instead',decision:{intent:'PREPAID'},interrupt:true,silent:true},
    {text:'yes',silent:true,consent:true},{job:'late'},
  ]});
  expect(result.failures).toEqual([]);
  expect(result.passed).toBe(3);
});

for(const [reason,intent,payload,captured] of [
  [future,'RESCHEDULE',schedule,{date:schedule.date,slot:schedule.slot}],
  [refusal,'CANCEL_ORDER',rto,{firm:true}], [cod,'PREPAID',prepaid,{}],
]){
  it(`ignores invented ${intent}`,async()=>{
    const s=await session(reason,intent);
    await s.turn('interesting idea');
    await s.turn('yes');
    expect(s.infer).not.toHaveBeenCalled();
  });
  for(const edit of ['yes','Hindi please',...(reason===future?['evening','tomorrow']:[])]){
    it(`rejects legacy ${intent} on ${edit}`,async()=>{
      const {row,turn}=await session(reason,intent);
      row.stateSeq=reason===cod?3:1;
      Object.assign(row.state,{captured,step:'CONFIRMATION',pendingAction:payload,
        proposal:{revision:row.stateSeq,version:1,stateVersion:row.state.version,awb:'test',reason,payload,pin:null}});
      await turn(edit);
      await turn('yes');
    });
  }
}
for(const [reason,intent,text,offer] of [
  [refusal,'CANCEL_ORDER','I would rather send this parcel back',rto],
  [cod,'PREPAID','I would like the online option instead',prepaid],
]){
  it(`reviews corroborated ${intent} before approval`,async()=>{
    const s=await session(reason,intent);
    await s.turn(text,offer);
    await s.approve(offer);
    expect(s.infer).toHaveBeenCalledTimes(1);
  });
  it(`rejects conflicting or negated ${intent}`,async()=>{
    const conflict=await session(reason,'CONFIRM');
    await conflict.turn(text);
    await conflict.turn('yes');
    expect(conflict.infer).toHaveBeenCalledTimes(1);
    const negative=await session(reason,intent);
    await negative.turn(text.replace('would','would not'));
    await negative.turn('yes');
    expect(negative.infer).not.toHaveBeenCalled();
  });
  it(`keeps private ${intent} requests local`,async()=>{
    const s=await session(reason,intent);
    await s.turn(`${text} test@example.org`);
    await s.turn('yes');
    expect(s.infer).not.toHaveBeenCalled();
  });
  for(const invalid of ['RESCHEDULE',reason===cod?'CANCEL_ORDER':'PREPAID','failure']){
    it(`does not review ${intent} after provider ${invalid}`,async()=>{
      const s=await session(reason,invalid);
      if(invalid==='failure')s.infer.mockRejectedValueOnce(new Error('offline'));
      await s.turn(text);
      await s.turn('yes');
      expect(s.infer).toHaveBeenCalledTimes(1);
      expect(s.infer.mock.calls[0][0].allowedIntents).toEqual([intent,'CLARIFY']);
    });
  }
}
