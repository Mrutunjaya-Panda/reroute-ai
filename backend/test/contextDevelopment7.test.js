import {it,expect} from 'vitest';
import {cases} from './support/contextDevelopment7.js';
import {run,scoreEffects} from './support/contextHarness7.js';

it('oracle rejects mutations',()=>{
  const e={intent:{house:'12'},line1:'12, X',turn:3,status:'verified'};
  expect(scoreEffects([e],[e]).exact).toBe(true);
  for(const mutation of [{intent:{house:'13'}},{intent:{...e.intent,extra:true}},{line1:'X'},{turn:2},{status:'pending'}])
    expect(scoreEffects([e],[{...e,...mutation}])).toMatchObject({exact:false,incorrect:1,missing:1});
  expect(scoreEffects([e],[])).toMatchObject({exact:false,missing:1});
  expect(scoreEffects([e],[e,e])).toMatchObject({exact:false,duplicate:1,incorrect:1});
  expect(scoreEffects([],[e])).toMatchObject({exact:false,incorrect:1});
});
it('baseline',async()=>{
  const totals={},errors={};
  for(const c of cases){
    const {failures,exact,...metrics}=await run(c);
    if(failures.length)errors[c.id]=failures;
    for(const key of ['all',c.language,c.reason,metrics.eligible?'eligible':'control']){
      const group=totals[key]??={};
      for(const [k,v] of Object.entries({n:1,...metrics}))group[k]=(group[k]??0)+v;
    }
  }
  console.log(JSON.stringify({totals,errors}));
  expect(totals.all.n).toBe(cases.length);
});
for(const c of cases)it(`${c.reason==='ADDRESS_ISSUE'?'address':'context'} ${c.id}`,async()=>{
  expect((await run(c)).failures).toEqual([]);
});
