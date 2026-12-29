import {expect,test} from 'vitest';
import {cases,session,score} from './support/resolution7.js';

test('exact effects and absence controls',()=>{
  const [offer,,yes]=cases[0].turns;
  const extra={...yes.effects[0],extra:true};
  expect(score(yes,{...yes,effects:[]}).absent).toBe(1);
  expect(score(yes,{...yes,effects:[extra,...yes.effects]})).toMatchObject({incorrect:1,duplicate:1,joint:0});
  expect(score(offer,{...offer,effects:yes.effects}).incorrect).toBe(1);
  expect(score(yes,{...yes,effects:[...yes.effects,...yes.effects]})).toMatchObject({effect:1,duplicate:1,joint:0});
  expect(score(yes,{...yes,proposal:extra}).wrong).toBeGreaterThan(0);
});

// Seed 0: no random sampling; fixed source order. UUID lock owners never enter scoring.
async function measure(mode){
  const groups={}, misses=[];
  const start=performance.now();
  for(const [id,{reason,language,turns}] of cases.entries()){
    const bot=await session(reason,language,mode);
    const rows=[];
    for(const expected of turns) rows.push(score(expected,await bot.send(expected.text)));
    const exact=+rows.every(r=>r.joint);
    if(!exact) misses.push(id);
    const eligible=+turns.some(t=>t.effects.length);
    for(const key of ['all',reason,language]){
      const group=groups[key]??={};
      for(const row of [...rows,{n:1,exact,eligible,solved:eligible*exact,calls:bot.calls.length}]){
        for(const [k,v] of Object.entries(row))group[k]=(group[k]??0)+v;
      }
    }
  }
  return {groups,misses,ms:+(performance.now()-start).toFixed(2)};
}
test.each(['official','sandbox'])('%s fixed development measurements',async mode=>{
  await measure(mode);
  const first=await measure(mode), second=await measure(mode);
  expect(first.groups).toEqual(second.groups);
  if(mode==='official')expect(first.groups.all.calls).toBe(0);
  console.log(mode,first.ms,second.ms,JSON.stringify(first.misses),Object.keys(first.groups.all).join('/'));
  for(const [k,g] of Object.entries(first.groups))console.log(k,Object.values(g).join('/'));
});
