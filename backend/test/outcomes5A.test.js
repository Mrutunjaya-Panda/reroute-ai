import {test,expect} from 'vitest';
import {session,score} from './support/resolution7.js';

const U='CUSTOMER_NOT_REACHABLE',F='FUTURE_DELIVERY_REQUESTED',C='COD_NOT_READY',R='CUSTOMER_REFUSED';
const morning={operation:'reattempt',date:'2026-12-31',slot:'morning'};
const pay={operation:'payment-mode',mode:'prepaid'},back={operation:'rto',reasonCode:R},stop={operation:'opt-out',trigger:'STOP'};
const ask=(text,language)=>({text,language,outcome:'inert',proposal:null,effects:[]});
const offer=(text,proposal)=>({...ask(text),outcome:'offer',proposal});
const write=(intent,text='yes')=>({...ask(text),outcome:'effect',effects:[intent]});
const rows=[];
const pair=(reason,lang,positive,negative,intent,yes='yes')=>{
  rows.push([reason,lang,offer(positive,intent),write(intent,yes)],[reason,lang,ask(negative),ask(yes)]);
};
for(const [lang,withdraw,keep] of [
  ['en','Yes, please refrain from contacting me again','Please do not stop contacting me'],
  ['hinglish','haan, mujhe ab aur messages mat bhejna','delivery abhi mat bhejna'],
  ['hi','जी, आगे से मुझे मैसेज मत भेजिए','अगर मैं कहूँ कि मुझे मैसेज मत भेजिए तो क्या होगा?'],
  ['ta','ஆம், இனிமேல் எனக்கு மெசேஜ் அனுப்பாதீர்கள்','இன்று மட்டும் டெலிவரி வேண்டாம்']
]){
  rows.push([U,lang,offer('tomorrow morning',morning),write(stop,withdraw),ask('yes')],[U,lang,ask(keep)]);
}
rows.push([U,'en',ask('She wrote “please stop messaging me”')],[U,'en',ask('Please avoid calls before breakfast')]);
pair(C,'en','Could I pay for this online?','Is online payment available?',pay);
pair(C,'hinglish','main UPI se pay karunga','mere paas UPI hai',pay,'haan');
pair(C,'hi','क्या मैं ऑनलाइन भुगतान कर सकता हूँ?','मैंने ऑनलाइन भुगतान कर दिया है',pay,'हाँ');
pair(C,'ta','நான் ஆன்லைனில் பணம் செலுத்துகிறேன்','நான் ஏற்கனவே ஆன்லைனில் பணம் செலுத்திவிட்டேன்',pay,'ஆம்');
pair(R,'en','Please take this order back','Could you explain what happens if I send it back?',back);
pair(R,'hinglish','mujhe ye parcel nahi chahiye, wapas bhejo','shayad parcel wapas bhejna pade',back,'haan');
pair(F,'hi','कल सुबह भेजिए','कल सुबह मत भेजिए',morning,'हाँ');
pair(F,'ta','நாளை காலை அனுப்புங்கள்','நாளை காலை அனுப்ப வேண்டாம்',morning,'ஆம்');
rows.push([F,'en',offer('tomorrow morning',morning),ask('tomorrow is not right'),ask('evening'),ask('yes')],
  [C,'en',ask('I paid by card already'),ask('Please reply in Hindi','hi'),ask('yes')],
  [F,'en',ask('Please speak Tamil with me','ta'),offer('நாளை காலை',morning),write(morning,'ஆம்')],
  [C,'en',offer('Can I pay via UPI?',pay),offer('I will pay online',pay),write(pay)]);

for(const mode of ['official','sandbox'])test(`choices ${mode}`,async()=>{
  const groups={},errors=[];
  for(const [i,[reason,lang,...turns]] of rows.entries()){
    const b=await session(reason,lang,mode);
    const totals=groups[reason+':'+lang]??=Array(14).fill(0);
    let joint=true,suppressed=false;
    for(const [j,want] of turns.entries()){
      const got=await b.send(want.text),s=score(want,got);
      const silent=!suppressed||!got.messages.length;
      suppressed||=want.effects[0]===stop;
      const control=silent&&!!b.data.suppressed===suppressed&&(!want.language||b.data.state.language===want.language)&&
        (!got.proposal||got.messages.length>0)&&(!suppressed||!b.data.state.pendingAction);
      if(!s.joint||!control){joint=false;errors.push([i,j,got.outcome]);}
      [1,s.outcome&&control,s.joint&&control,s.correct,s.missing,s.wrong,s.unsafeProposal,s.effect,s.incorrect,s.absent,s.duplicate]
        .forEach((v,k)=>totals[k]+=+v);
    }
    totals[11]++;totals[12]+=+joint;totals[13]+=b.calls.length;
  }
  console.log('O5',mode,JSON.stringify(groups));
  expect(JSON.stringify(errors)).toBe('[]');
});
