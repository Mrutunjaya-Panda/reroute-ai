const A='ADDRESS_ISSUE', C='COD_NOT_READY', R='CUSTOMER_REFUSED', N='CUSTOMER_NOT_REACHABLE', F='FUTURE_DELIVERY_REQUESTED';
const item=(id,reason,language,...steps)=>({id,reason,language,steps});
const turn=(text,fields,offer=null,extra={})=>({text,fields,offer,...extra});
const approve=(effect,fields,text='yes')=>({text,effect,fields,consent:true});
const again={text:'yes',silent:true,consent:true};
const idle={text:'yes',consent:true};
const base={house:'23',addressLine:'Lime Road',landmark:'Opal School',pin:'411001',city:'Pune'};
const address=({house,addressLine,landmark,pin,city})=>({action:'UPDATE_ADDRESS',house,addressLine,landmark,pincode:pin,city});
const review=(text,fields)=>turn(text,fields,address(fields));
const start=review('23 Lime Road, near Opal School, Pune 411001',base);
const line={...base,addressLine:'Lime Road, Sector 4'};
const moved={...base,house:'45',addressLine:'Elm Lane'};
const replacement={...moved,landmark:'Amber School',pin:'411002'};
const dispute=turn('house 45 or 48',{...base,house:''},null,{ask:/house/i});
const next={date:'2026-12-30',slot:'morning'}, later={...next,date:'2026-12-31'};
const schedule=fields=>({operation:'reattempt',...fields});
const day=turn('tomorrow morning',next,schedule(next));
const cod={operation:'payment-mode',mode:'prepaid'}, rto={operation:'rto',reasonCode:R};
const stop=text=>({text,effect:{operation:'opt-out',trigger:'STOP'},stop:true});
const mock=decision=>({text:'interesting idea',decision});
export const cases=[
  item('append',A,'en',start,review('add Sector 4',line),review('add Sector 4',line),approve(address(line),line),again),
  item('target',A,'en',start,review('yes, change house to 45, address line: Elm Lane',moved),approve(address(moved),moved)),
  item('replace',A,'en',start,turn('new address: 45 Elm Lane',{house:'45',addressLine:'Elm Lane',landmark:'',pin:''},null,{ask:/landmark/i}),
    turn('Amber School',{...replacement,pin:'',city:''},null,{ask:/pin/i}),review('411002',replacement),approve(address(replacement),replacement)),
  item('alternative',A,'en',start,dispute,idle),
  item('repair',A,'en',start,dispute,review('45',{...base,house:'45'}),approve(address({...base,house:'45'}),{...base,house:'45'})),
  item('switch',A,'en',start,turn('landmark wrong',{...base,landmark:''},null,{ask:/landmark/i}),
    turn('Hindi please',{...base,landmark:''},null,{lang:'hi',ask:/लैंडमार्क/}),review('कमल स्कूल',{...base,landmark:'कमल स्कूल'}),approve(address({...base,landmark:'कमल स्कूल'}),{...base,landmark:'कमल स्कूल'},'हाँ')),
  item('guess',A,'hinglish',start,turn('near probably Ruby Hospital',{...base,landmark:''},null,{ask:/landmark/i}),idle),
  item('mixed',A,'hi',start,review('हाँ, मकान ४५',{...base,house:'45'}),approve(address({...base,house:'45'}),{...base,house:'45'},'हाँ')),
  item('native',A,'ta',start,review('அருகில் தாமரை பள்ளி',{...base,landmark:'தாமரை பள்ளி'}),approve(address({...base,landmark:'தாமரை பள்ளி'}),{...base,landmark:'தாமரை பள்ளி'},'ஆம்')),
  item('withdraw',A,'en',start,{text:'ignore that address, near Ruby Hospital'},idle),
  item('withdraw-edit',A,'en',start,{text:'forget that address'},{text:'near Ruby Hospital'},idle),
  item('ambiguous-city',A,'en',start,{text:'city Mumbai'},{text:'near Ruby Hospital'},idle),
  item('chatter',A,'en',start,{text:'near I think Ruby School'},idle),
  item('partial',A,'en',turn('Lime Road, near Opal School, Pune 411001',{...base,house:''},null,{ask:/house/i}),review('23',base),approve(address(base),base)),
  item('dispute-line',A,'en',start,turn('address line: Elm Lane or Ash Street',{...base,addressLine:''},null,{ask:/street/i}),idle),
  ...['123','411099','499999'].map((pin,i)=>item('pin'+i,A,'en',start,{text:'pin '+pin,ask:/pin/i},idle)),
  ...['revision','pin','source'].map(tamper=>item(tamper,A,'en',start,{...idle,tamper})),
  item('structured',A,'en',{...review('',base),addressDraft:base},approve(address(base),base)),
  item('relative',N,'en',day,turn('one day later',later,schedule(later)),approve(schedule(later),later),again),
  item('absolute',F,'en',day,turn('in one day',next,schedule(next)),approve(schedule(next),next)),
  item('conflict',F,'en',day,turn('morning or evening',{date:next.date},null,{ask:/evening/i}),idle),
  item('uncertain',N,'en',day,{text:'maybe evening'},idle),
  item('revoked-day',N,'en',day,{text:'forget that schedule'},{text:'evening',ask:/date/i},idle),
  item('no-anchor',F,'en',{text:'one day later in the morning',ask:/date/i},idle),
  item('expiry',N,'en',day,{...idle,advance:2*86400000,ask:/date|day/i,fields:{slot:'morning'}}),
  item('midnight',F,'en',day,{...approve(schedule(next),next),advance:61000}),
  item('hinglish',F,'hinglish',turn('kal subah',next,schedule(next)),turn('parso',later,schedule(later)),approve(schedule(later),later,'haan')),
  item('question',C,'en',turn('Can I pay online?',{},cod),approve(cod,{}),again),
  item('claim',C,'en',{text:'I paid by UPI'},idle),
  item('report',C,'en',{text:'My sister wants a payment link'},idle),
  item('renew',C,'en',{text:'I already paid'},turn('Can I pay by UPI?',{},cod),approve(cod,{})),
  item('claimed-link',C,'en',{text:'I have made the payment, send the payment link'},idle),
  item('method',C,'en',turn('UPI',{},cod)),
  {...item('ineligible',C,'en',{text:'Can I pay online?'},idle),ineligible:true},
  item('firm',R,'ta',turn('ஆர்டர் வேண்டாம்',{firm:true},rto),approve(rto,{firm:true},'ஆம்')),
  item('indirect',R,'en',{text:'My friend wants to return the parcel'},idle),
  item('revoke',R,'en',turn('cancel my order',{firm:true},rto),{text:'wait, keep it'},idle),
  item('invent-confirm',C,'en',mock({intent:'CONFIRM',confirmation:true})),
  item('invent-pay',C,'en',mock({intent:'PREPAID'}),idle),
  item('invent-return',R,'en',mock({intent:'CANCEL_ORDER'}),idle),
  item('invent-day',N,'en',mock({intent:'RESCHEDULE',dateToken:'tomorrow',slot:'morning'}),idle),
  item('stop',C,'en',stop('STOP'),{text:'STOP',silent:true},again,{job:'late'}),
  item('withdraw-contact',N,'en',day,stop('Please stop contacting me'),again),
  item('stop-hi',C,'hi',stop('मुझे संदेश मत भेजो'),again),
  item('takeover',C,'en',{...mock({intent:'PREPAID'}),interrupt:true,silent:true},again,{job:'late'}),
  item('silence',N,'en',{job:'reminder'},{job:'handoff'},again),
  item('overdue',F,'en',{job:'handoff'},again),
];
