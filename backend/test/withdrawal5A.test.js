import {expect,it,vi} from 'vitest';
import {createOrchestrator} from '../src/conversation/orchestrator.js';
import {createInitialState} from '../src/conversation/state.js';
import {isStopCommand} from '../src/policies/stop.js';

const pairs=[
  ['en','Do not ever call me','Do not stop calling me','She said "Do not ever call me"','If delayed do not ever call me','Do not deliver the parcel','Do not call me today'],
  ['hi-Latn','Mere mobile par call mat karo','Call karna band mat karo','Usne bola "call mat karo"','Agar late hai call mat karo','Parcel mat bhejna','Aaj call mat karo'],
  ['hi','मेरे मोबाइल पर कॉल मत करो','कॉल करना बंद मत करो','उसने कहा "कॉल मत करो"','अगर देर हो तो कॉल मत करो','पार्सल मत भेजो','आज कॉल मत करो'],
  ['ta','என் மொபைலுக்கு அழைக்க வேண்டாம்','அழைப்பதை நிறுத்த வேண்டாம்','அவர் சொன்னார் "அழைக்க வேண்டாம்"','தாமதமானால் அழைக்க வேண்டாம்','பார்சல் அனுப்ப வேண்டாம்','இன்று அழைக்க வேண்டாம்'],
];
function session(){
  const row={stateSeq:0,state:{...createInitialState({reason:'ADDRESS_ISSUE'}),context:{awb:'TEST',city:'Pune'}}};
  const copy=x=>JSON.parse(JSON.stringify(x));
  const repo={acquireTurn:()=>true,releaseTurn:()=>{},load:()=>copy(row),appendMessage:()=>true,
    saveState:(_,state,seq)=>{expect(seq).toBe(row.stateSeq);row.state=copy(state);return ++row.stateSeq;},
    markSuppressed:(_,value)=>{row.suppressed=value;}};
  const effects=[],interpret=vi.fn(),lookupPin=vi.fn(pincode=>({pincode,valid:true,serviceable:true}));
  const api=createOrchestrator({now:()=>1800000000000,conversations:{scoped:()=>repo},nlu:{interpret},lookupPin,
    dispatch:({intent})=>{effects.push(copy(intent));return {status:'verified'};}});
  const say=text=>api.turn({}, {conversationId:'dev',text});
  return {say,row,effects,interpret,lookupPin};
}
for(const [lang,direct,...controls] of pairs){
  for(const pending of [false,true])it(`${lang} direct pending=${pending}`,async()=>{
    const {say,row,effects,interpret,lookupPin}=session();
    if(pending){
      await say('House 31, Amber Road, near Pearl School, PIN 411001');
      expect(row.state.pendingAction.action).toBe('UPDATE_ADDRESS');lookupPin.mockClear();
    }
    const text=pending?'yes, '+direct:direct;
    const reply=await say(text);const repeat=await say(direct);const late=await say('yes');
    expect(effects).toEqual([{operation:'opt-out',trigger:'STOP'}]);
    expect(isStopCommand(text)).toBe(true);expect(row.suppressed).toBe(true);
    expect(row.state.pendingAction).toBeNull();expect(row.state.proposal).toBeNull();
    expect(reply.messages).toHaveLength(1);expect(repeat.messages).toEqual([]);expect(late.messages).toEqual([]);
    expect(interpret).not.toHaveBeenCalled();expect(lookupPin).not.toHaveBeenCalled();
  });
  it.each(controls)(`${lang} non-withdrawal: %s`,async text=>{
    const {say,row,effects}=session();await say(text);
    expect(row.state.suppressed).toBeFalsy();expect(isStopCommand(text)).toBe(false);expect(effects).toEqual([]);
  });
}
