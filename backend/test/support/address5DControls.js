// Expected edits are sparse; blank is revocation. Fields are complete snapshots.
export const modes=['Pune','Synthetic City'];
export const accepted='411001', rejected='499999', invalid='488888';
export function scripts(city){
  const property={house:'23',addressLine:'Cedar Road'}, landmark='Mint Bank';
  const draft={...property,landmark}, all={...draft,pin:accepted}, reviewed={...all,city};
  const text='Flat 23, Cedar Road, near Mint Bank', full=`${text}, PIN ${accepted}`;
  const blank={house:'',addressLine:'',landmark:'',pin:'',city:''};
  const step=(text,revision,edit,fields,prompt=null,lookup=null,action=null,residue=false)=>
    ({text,revision,edit,fields,prompt,lookup,action,residue});
  const review=step(full,1,all,reviewed,null,accepted,'review');
  const yes=(revision,fields=reviewed)=>step('yes',revision,null,fields,null,accepted,'address');
  const changed={...reviewed,house:'29'};
  const otp={...reviewed,pin:''};
  const local={house:'',addressLine:'',landmark,pin:accepted,city:''};
  const hindi={house:'31',addressLine:'कमल मार्ग',landmark:'नील बैंक',pin:accepted};
  const mr={house:'35',addressLine:'फुल रस्ता',landmark:'नील मंदिर',pin:accepted};
  const run=(name,turns,{runtime=false,recovery=false,language='en'}={})=>({name,turns,runtime,recovery,language});
  return [
    run('clean',[review,yes(3),step('yes',3,null,reviewed)],{runtime:true}),
    run('correction',[review,step('change flat to 29',3,{house:'29'},changed,null,accepted,'review'),yes(5,changed)]),
    run('revocation',[review,step('OTP 712345',3,{pin:''},otp,'pin'),step('yes',4,null,otp,'pin')],{runtime:true}),
    run('stop',[review,step('STOP',2,null,reviewed,null,null,'opt-out')],{runtime:true}),
    run('bypass',[step('yes',1,null,{}),step('speak Hindi',2,null,{},null,null,'switch')]),
    run('prompted',[step(text,1,draft,draft,'pin'),step(accepted,2,{pin:accepted},reviewed,null,accepted,'review')]),
    run('unprompted',[review,step('411002',3,{pin:''},otp,'pin')]),
    run('lookup',[step(`${text}, PIN 123`,1,{...draft,pin:''},{...draft,pin:''},'pin'),
      ...[invalid,rejected].map((pin,i)=>step(`PIN ${pin}`,i+2,{pin},{...draft,pin},'pin',pin)),
      step(`PIN ${accepted}`,4,{pin:accepted},reviewed,null,accepted,'review'),yes(6)],{runtime:true}),
    run('withdraw',[review,step('withdraw address',3,{...blank,city:undefined},{...blank,city:undefined},'house')]),
    run('city',[step(`${full}, city Nashik`,1,{...all,city:'Nashik'},{...all,city:'Nashik'},'city',accepted)]),
    ...['flat 23 or flat 27, Cedar Road','near Cedar Road','order 454545','flat 23, Cedar Road or flat 27, Fern Road'].map((s,i)=>
      run(`ambiguity-${i}`,[step(s,1,blank,blank,'house')])),
    run('hinglish',[step('ghar 23 Cedar Road ke paas Mint Bank pin code ४११००१',1,all,reviewed,null,accepted,'review')],{language:'hinglish'}),
    run('reordered',[step(`PIN ${accepted} near Mint Bank flat 23 Cedar Road`,1,all,reviewed,null,accepted,'review'),yes(3)],{runtime:true,recovery:true}),
    run('unknown',[step(`23, near Mint Bank, PIN ${accepted}`,1,{house:'',addressLine:'',landmark,pin:accepted},local,null,accepted,null,true)],{runtime:true,recovery:true}),
    run('adjacent',[step(`23 Iris Towers Cedar Road near Mint Bank PIN ${accepted}`,1,{...all,addressLine:'Iris Towers Cedar Road'},
      {...reviewed,addressLine:'Iris Towers Cedar Road'},null,accepted,'review')]),
    run('hindi',[step('पिन कोड ४११००१ के पास नील बैंक घर ३१ कमल मार्ग',1,hindi,{...hindi,city},null,accepted,'review')],{language:'hi',recovery:true}),
    run('marathi',[step('घर ३५ फुल रस्ता जवळ नील मंदिर पिन ४११००१',1,mr,{...mr,city},null,accepted,'review')],{recovery:true}),
    run('partial',[step(`near Mint Bank flat 23 PIN ${accepted}`,1,{house:'23',landmark,pin:accepted},{house:'23',landmark,pin:accepted},'addressLine',accepted),
      step('address line Cedar Road',2,{addressLine:property.addressLine},reviewed,null,accepted,'review')],{recovery:true}),
  ];
}
