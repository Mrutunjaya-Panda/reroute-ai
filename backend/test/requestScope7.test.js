import { describe, it, expect, vi } from 'vitest';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { languageRequest, switchLanguage } from '../src/conversation/language.js';
import { isStopCommand } from '../src/policies/stop.js';
import { afterAffirmative, interpretLocal } from '../src/ai/local.js';

vi.mock('../src/config/brand.js', async original => {
  const {resolveBrandConfig} = await original();
  return {resolveBrandConfig: brand => brand==='limited' ? {...resolveBrandConfig(),allowedLanguages:['en'],defaultFallbackLanguage:'en'} : resolveBrandConfig(brand)};
});
const cod='COD_NOT_READY';
const offer={operation:'payment-mode',mode:'prepaid'};
const local=(text,reason)=>interpretLocal({text,reason}).decision;
async function chat(reasonCode=cod, preferredLanguage='en', brand) {
  const row={stateSeq:0,suppressed:false}, writes=[], replies=[];
  const repo={findActive:()=>null,create:({state})=>{row.state=structuredClone(state);return {conversationId:'demo'};},
    acquireTurn:()=>true,releaseTurn(){},load:()=>structuredClone(row),markSuppressed:()=>{row.suppressed=true;},
    appendMessage:(_,msg)=>{if(msg.role==='assistant') replies.push(msg.text);},
    saveState:(_,state,seq)=>{expect(seq).toBe(row.stateSeq);row.state=structuredClone(state);return ++row.stateSeq;}};
  const interpret=vi.fn(interpretLocal);
  const engine=createOrchestrator({conversations:{scoped:()=>repo},now:()=>Date.parse('2026-12-29T06:00Z'),
    contextLoader:{load:()=>({awb:'demo',ndrId:'case',paymentMode:'COD',reasonCode,preferredLanguage,brand})},
    jobs:{cancelByRef:(_,id,types)=>{row.cancelled=types;}},nlu:{interpret},
    dispatch:({intent})=>{writes.push(structuredClone({intent,...row}));return {status:'verified'};}});
  const {conversationId}=await engine.init({},{});
  replies.length=0;
  return {row,writes,replies,interpret,send:async text=>(await engine.turn({},{conversationId,text})).messages};
}

describe('withdrawal',()=>{
  it('honors permanent withdrawal over a pending payment',async()=>{
    const c=await chat();await c.send('I select prepaid');
    expect(c.row.state.proposal).toMatchObject({payload:offer});
    expect(await c.send('I no longer wish to be contacted by phone')).toHaveLength(1);
    const count=c.replies.length;
    expect(await c.send('yes')).toEqual([]);expect(c.replies).toHaveLength(count);
    expect(c.writes).toHaveLength(1);
    expect(c.writes[0]).toMatchObject({intent:{operation:'opt-out',trigger:'STOP'},suppressed:true,
      cancelled:['reminder','handoff'],state:{pendingAction:null,proposal:null}});
  });
  it.each(['I still wish to be contacted by phone','I do not want to be contacted by phone today',
    'I no longer wish to receive this delivery'])('no withdrawal during offer: %s',async text=>{
    const c=await chat();await c.send('I select prepaid');await c.send(text);
    expect(c.row.suppressed).toBe(false);expect(c.writes).toEqual([]);
  });
  it.each(['STOP','Yes, could you permanently stop texting and calling me?', 'Please never get in touch with me again',
    'No more automated reminders or calls, thanks','Remove my number from your notification list',
    'I want a refund but please quit sending me these messages for good',
    'Not tomorrow; deliver Friday and stop all alerts permanently',
    'अब मुझे कोई भी मैसेज मत भेजिए','फोन करना हमेशा के लिए बन्द कर दीजिये',
    'mujhe aage se koi bhi msg nahi chahiye','ab se please mujhe call ya मैसेज mat karna',
    'இனிமே எனக்கு மெசேஜ் அனுப்பாதீங்க','என்னை மீண்டும் தொடர்பு கொள்ளாதீர்கள்',
    'inimel enakku phone pannadheenga','எனக்கு இனி calls வேண்டாம்'])('suppress %s',async text=>{
    const c=await chat();
    expect(isStopCommand(afterAffirmative(text))).toBe(true);
    expect(local(text)?.intent).toBe('OPT_OUT');
    expect(await c.send(text)).toHaveLength(1);
    expect(await c.send('yes')).toEqual([]);
    expect(await c.send('STOP')).toEqual([]);
    expect(c.replies).toHaveLength(1);
    expect(c.interpret).not.toHaveBeenCalled();
    expect(c.writes).toHaveLength(1);
    expect(c.writes[0]).toMatchObject({intent:{operation:'opt-out',trigger:'STOP'},suppressed:true,cancelled:['reminder','handoff'],state:{pendingAction:null,proposal:null}});
  });
  it.each(['Do not stop texting me','The note says: stop calling me and unsubscribe','If this continues, stop calling me',
    'What happens if I unsubscribe?', 'Stop the shipment','आज मुझे कॉल मत करना','calls band mat karo',
    'அவர் சொன்னார்: அழைக்காதீங்க','inniku phone pannadheenga','No more calls until Tuesday'])('keep %s',async text=>{
    const c=await chat();await c.send(text);
    expect(isStopCommand(afterAffirmative(text))).toBe(false);
    expect(['OPT_OUT','RESCHEDULE','CANCEL_ORDER','CONFIRM']).not.toContain(local(text)?.intent);
    expect(c.row.suppressed).toBe(false);expect(c.writes).toEqual([]);
  });
  it('retains delivery time only',()=>expect(local('No calls today, deliver tomorrow morning')).toMatchObject({intent:'RESCHEDULE',slot:'morning',dateToken:'tomorrow'}));
});
describe('switch',()=>{
  it.each([['Could we continue our conversation in Hindi instead?','hi'],['For replies please use Tamil','ta'],
    ['हिंदी में ही लिखिए ना','hi'],['अब से अंग्रेजी में जवाब दो','en'],['hinglish mein hi baat karna please','hinglish'],
    ['Hindi nahi English mein bolo','en'],['தமிழ்ல பதில் சொல்லுங்க','ta'],['enakku English la reply pannunga','en'],['தமிழ் வேண்டாம், हिंदी please','hi']])('%s',async (text,target)=>{
    const current=target==='en'?'hi':'en';
    expect(languageRequest(text).target).toBe(target);
    expect(switchLanguage({current,text})).toBe(target);
    expect(local(text)).toMatchObject({intent:'SWITCH_LANGUAGE',language:target});
    const c=await chat('CUSTOMER_NOT_REACHABLE',null);
    const [reply]=await c.send(text);
    expect(reply).toMatch(({hi:/\p{Script=Devanagari}/u,ta:/\p{Script=Tamil}/u,en:/[a-z]/i,hinglish:/[a-z]/i})[target]);
    await c.send('ok');expect(c.row.state.language).toBe(target);expect(c.writes).toEqual([]);
  });
  it.each(['If I ask, reply in Hindi','She wrote: use Hindi','Tamil Street','Hindi or English','हिंदी में मत लिखो','usne bola: Tamil mein bolo','தமிழில் பேச வேண்டாம்'])('ignore %s',text=>{
    expect(languageRequest(text).target).toBeNull();expect(switchLanguage({current:'hinglish',text})).toBe('hinglish');
  });
  it('keeps private spans local and verbatim',async()=>{
    const text='Please respond to me in Tamil, Flat: B7, Street: Moon Rise';
    expect(languageRequest(text).remaining).toBe('Flat: B7, Street: Moon Rise');
    const c=await chat('ADDRESS_ISSUE');await c.send(text);
    expect(c.interpret).not.toHaveBeenCalled();expect(c.row.state.language).toBe('ta');
  });
  it('corrects without approving',async()=>{
    const c=await chat('CUSTOMER_NOT_REACHABLE');await c.send('tomorrow morning');
    expect(c.row.state.pendingAction.slot).toBe('morning');
    await c.send('yes, reply in Hindi please and tomorrow evening');
    expect(c.row.state).toMatchObject({language:'hi',pendingAction:{slot:'evening',date:'2026-12-30'}});expect(c.writes).toEqual([]);
  });
  it('respects fallback',async()=>{const c=await chat(cod,'en','limited');await c.send('Tamil please');expect(c.row.state.language).toBe('en');});
});
describe('prepaid',()=>{
  const question='Could I pay the balance via UPI?';
  it('renews a pending offer without treating a question as consent',async()=>{
    const c=await chat();await c.send('I select prepaid');
    const prior=c.row.state.proposal;
    expect(prior).toMatchObject({payload:offer});
    const replies=await c.send(question);
    expect(replies).toHaveLength(1);expect(replies[0]).toMatch(/\?/u);
    expect(c.row.state.proposal).toMatchObject({revision:c.row.stateSeq,payload:offer});
    expect(c.row.stateSeq).toBeGreaterThan(prior.revision);
    expect(c.writes).toEqual([]);
    await c.send('yes');await c.send('yes');expect(c.writes.map(w=>w.intent)).toEqual([offer]);
  });
  it('does not offer payment outside eligible COD',async()=>{
    const c=await chat('ADDRESS_ISSUE');await c.send(question);
    expect(c.row.state.proposal).toBeFalsy();await c.send('yes');expect(c.writes).toEqual([]);
  });
  it.each(['I select prepaid','I opt for UPI','I would prefer to pay online','Could you please send me the secure payment link?',
    // Owner: first-person payment questions express interest only; eligible COD still needs a fresh yes.
    'Can I pay online?',question,
    'No cash, please change this order to prepaid','मैं यूपीआई चुनता हूँ','मुझे भुगतान का लिंक भेज दीजिए',
    'main online hi pay karungi','UPI se payment kar dunga','நான் ஆன்லைனில் பணம் செலுத்துவேன்','payment link enakku anuppunga'])('propose %s',async text=>{
    const c=await chat();expect(local(text,cod)?.intent).toBe('PREPAID');
    const replies=await c.send(text);expect(replies).toHaveLength(1);expect(replies[0]).toMatch(/[?？]/u);
    expect(c.row.state.proposal).toMatchObject({revision:c.row.stateSeq,payload:offer});expect(c.writes).toEqual([]);
    await c.send('yes');await c.send('yes');expect(c.writes.map(w=>w.intent)).toEqual([offer]);
  });
  it.each(['Is UPI available for balance payments?','I might pay the balance via UPI','I cannot pay the balance via UPI',
    'UPI is available','I might choose prepaid','I choose prepaid or COD','I choose prepaid, actually no',
    'She said: I opt for UPI','Payment link has expired','I already paid, send a payment link','अगर लिंक मिला तो ऑनलाइन भुगतान करूँगा',
    'UPI se pay nahi karunga','payment link வேண்டாம்','என் பேமெண்ட் தோல்வி'])('reject %s',async text=>{
    const c=await chat();await c.send(text);expect(local(text,cod)?.intent).not.toBe('PREPAID');
    expect(c.row.state.proposal).toBeFalsy();await c.send('yes');expect(c.writes).toEqual([]);
  });
});
