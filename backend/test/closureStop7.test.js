import { test, expect } from 'vitest';
import { isStopCommand } from '../src/policies/stop.js';
import { interpretLocal } from '../src/ai/local.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';

const cases = [
  ['W01','en','Could you please stop calling me?'],
  ['W02','en','No more delivery alerts or shipping updates please'],
  ['W03','en','Please have your team stop sending me voice notes'],
  ['W04','en','I withdraw my consent to receive texts and emails from you'],
  ['W05','en','I revoke permission to contact me'],
  ['W06','en','Please take me off all your mailing lists'],
  ['W07','en','Please do not reach out to me again'],
  ['W08','en','Would you kindly unsubscribe me from delivery notifications?'],
  ['W09','en','Deliver tomorrow if possible. Never message me again'],
  ['W10','en','Stop all communication with me and change the slot'],
  ['W11','hi','कृपया अब मुझे फोन या SMS मत कीजिए'],
  ['W12','hi','मुझे डिलीवरी की सूचनाएँ और संदेश भेजना बंद कर दीजिए'],
  ['W13','hi','मत भेजो मुझे अब कोई मैसेज'],
  ['W14','hi','आगे से मुझसे संपर्क न करें'],
  ['W15','hinglish','Bhai mujhe ab aur calls ya voice notes nahi chahiye'],
  ['W16','hinglish','Please mat karna call mujhe dobara'],
  ['W17','hinglish','Mera number apni calling list se hata do'],
  ['W18','hinglish','अब WhatsApp pe updates aur SMS bhejna band kijiye'],
  ['W19','ta','இனிமேல் எனக்கு SMS அல்லது அழைப்புகள் வேண்டாம்'],
  ['W20','ta','என்னை இனி தொடர்பு கொள்ளாதீர்கள்'],
  ['W21','ta','தயவுசெய்து டெலிவரி அறிவிப்புகளை அனுப்புவதை நிறுத்தவும்'],
  ['W22','ta','இனி எனக்கு போன் பண்ணாதீங்க'],
  ['W23','ta','Enakku inime call um message um vendam'],
  ['W24','en','STOP'],
  ['N01','en','If delivery fails, stop calling me'],
  ['N02','en','Stop calling me, just for today'],
  ['N03','en','Until tomorrow, no more texts'],
  ['N04','en','Stop delivery and notifications for now'],
  ['N05','en','Would you please stop sending the shipment?'],
  ['N06','en','Can I unsubscribe from alerts?'],
  ['N07','en','Please do not stop sending me updates'],
  ['N08','en','She said, stop calling me'],
  ['N09','en','The sign reads “stop all calls”'],
  ['N10','en','I will not call or email you again'],
  ['N11','en','Stop calling my neighbour and texting her'],
  ['N12','en','Please remove my item from the list'],
  ['N13','hi','अगर देर हो, मुझे फोन मत करो'],
  ['N14','hi','मेरे भाई को फोन या SMS मत कीजिए'],
  ['N15','hi','कृपया मेरी डिलीवरी बंद करो'],
  ['N16','hinglish','Call mat karna, sirf aaj ke liye'],
  ['N17','hinglish','Mujhe call karna band mat karo'],
  ['N18','hinglish','Order se mera item hata do'],
  ['N19','ta','இன்று மட்டும், எனக்கு SMS வேண்டாம்'],
  ['N20','ta','எனக்கு பார்சல் அனுப்பாதீர்கள்'],
  ['N21','ta','என் அப்பாவுக்கு அழைப்புகள் அல்லது SMS வேண்டாம்'],
  ['N22','en','No more calls, if I miss the parcel'],
];

test.each(cases)('route %s %s', (id,lang,text) => {
  const stop = id.startsWith('W');
  expect(isStopCommand(text)).toBe(stop);
  expect(interpretLocal({text}).decision?.intent === 'OPT_OUT').toBe(stop);
});

test.each(cases)('turn %s %s', async (id,lang,text) => {
  const row = {stateSeq:0, conversationId:id, suppressed:false};
  const jobs = new Set(), writes = [], replies = [], events = [];
  const repo = {
    findActive:()=>null, create:({state})=>Object.assign(row,{state}), load:()=>structuredClone(row),
    acquireTurn:()=>true, releaseTurn(){}, markSuppressed(_,value){row.suppressed=value;},
    saveState(_,state){ row.state=structuredClone(state); return ++row.stateSeq; },
    appendMessage(_,msg,opt){ if(msg.role==='assistant') replies.push(!!opt?.ack); },
  };
  const agent = createOrchestrator({
    conversations:{scoped:()=>repo}, jobScope:{tenantId:'demo'}, now:()=>Date.UTC(2026,11,28), nlu:{interpret:interpretLocal},
    contextLoader:{load:()=>({awb:id,preferredLanguage:lang,reasonCode:'COD_NOT_READY',paymentMode:'COD'})},
    jobs:{enqueue(_,job){jobs.add(job.jobType);},cancelByRef(_,ref,types){if(ref===id) types.forEach(t=>jobs.delete(t));}},
    observeTurn:event=>events.push(event),
    dispatch({intent}){ writes.push([intent.operation,row.suppressed]); return {status:'verified'}; },
  });
  await agent.init({}, {awb:id});
  expect(row.state.proposal.payload.operation).toBe('payment-mode');
  expect(jobs.size).toBe(2);
  replies.length=0;
  const send = text=>agent.turn({}, {conversationId:id,text});
  await send(text);
  const first=structuredClone(row), initialWrites=writes.slice(), verified=events.at(-1).verified;
  if(id.startsWith('N')) {
    expect(row.suppressed).toBe(false);
    expect(writes).toEqual([]);
    expect(replies).not.toContain(true);
    return;
  }
  const later=[await send('yes'),await send('yes')];
  expect.soft(first.suppressed,'suppression').toBe(true);
  expect.soft(writes,'effects').toEqual([['opt-out',true]]);
  expect(first.state).toMatchObject({suppressed:true,pendingAction:null,proposal:null});
  expect(jobs.size).toBe(0);
  expect(verified).toBe('opt-out');
  expect(writes).toEqual(initialWrites);
  expect(replies).toEqual([true]);
  expect(later.map(r=>r.messages)).toEqual([[],[]]);
  expect(row).toEqual(first);
});
