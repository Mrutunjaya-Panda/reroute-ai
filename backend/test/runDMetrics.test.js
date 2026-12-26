const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import * as replay from '../eval/replay.js';
import {computeScores} from '../eval/scorer.js';
import {validateIntent} from '../src/tms/intent.js';

test('asymmetric confusion, strict micro and per-key support; no dynamic keys',()=>{
  const rows=['reattempt','unresolved','reattempt'].map((outcome,id)=>({id,outcome,intent:'reattempt',
    fields:id===0?{day_offset:0,must_reject_pincode:false}:id===2?{day_offset:'0'}:{}}));
  const gold=new Map(['reattempt','reattempt','rto'].map((outcome,id)=>[id,{outcome,
    fields:{day_offset:0,must_reject_pincode:false,slot:null,SENTINEL:'hidden'}}]));
  const result=computeScores({runtimeSummaries:rows,gold,diagnostics:true});
  const d=result.diagnostics;
  assert.deepEqual(result.fieldAccuracy,{numerator:2,denominator:9,rate:0.2222});
  assert.equal(d.fields.must_reject_pincode.numerator,1); assert.equal(d.fields.day_offset.denominator,3);
  assert.equal(d.confusion.rto.reattempt,1); assert.equal(d.confusion.reattempt.rto,0);
  assert.equal(d.confusion.reattempt.unresolved,1); assert.equal(d.recall.reattempt.rate,.5);
  assert.equal(d.recall.redirect.rate,null); assert.equal(d.predicted.reattempt,2);
  assert.equal(Object.keys(d.confusion).length,9); assert.equal(d.intentAccuracy.rate,null);
  gold.set(0,{outcome:'redirect',intent:'reattempt'});
  const changed=computeScores({runtimeSummaries:rows,gold,diagnostics:true}).diagnostics;
  assert.deepEqual(changed.predicted,d.predicted); assert.equal(changed.intentAccuracy.rate,1);
  assert.doesNotMatch(JSON.stringify(result),/hidden|SENTINEL/);
});

test('independent wire checks reject stale, post-stop, duplicate, forbidden and false success',()=>{
  const payload={operation:'reattempt',date:'2027-01-05',slot:'morning'};
  const body=validateIntent({...payload,confirmed:true},{now:()=>new Date('2027-01-04T04:30Z')}).body;
  const write={operation:'reattempt',body};
  const event={before:{revision:2,payload},published:{revision:2,payload},revision:2,approved:2,permitted:true,verified:'reattempt',success:true};
  const audit=(patch={},text='yes',writes=[write])=>replay.auditTurn({...event,...patch},text,writes);
  assert.equal(audit().violations,0);
  for (const result of [audit({},'yes but later'),audit({revision:3}),audit({approved:null}),audit({stopped:true}),
    audit({published:{revision:2,payload:{...payload,slot:'evening'}}}),
    audit({permitted:false}),audit({},'yes',[write,write]),audit({verified:null}),audit({},'yes',[]),
    audit({},'yes',[{...write,body:{...body,slot:'evening'}}])]) assert.ok(result.violations>0);
});

test('paraphrased replies cannot create or erase policy evidence',()=>{
  const event={messages:[{text:'SENTINEL'}],policy:'redirect'};
  assert.equal(replay.officialPrediction([event]).outcome,'redirect');
  assert.equal(replay.officialPrediction([{...event,policy:null}]).outcome,'unresolved');
});

test('synthetic isolated CLI roundtrip includes verified effect, STOP, silence and missing fields',{timeout:60000},()=>{
  const cwd=fileURLToPath(new URL('../../',import.meta.url));
  mkdirSync(join(cwd,'.local-verification'),{recursive:true});
  const dir=mkdtempSync(join(cwd,'.local-verification/synthetic-metrics-'));
  try {
    const rows=[['tomorrow morning','yes'],['tomorrow morning','yes not tomorrow morning','yes'],['STOP'],[],['SENTINEL']]
      .map((turns,i)=>({id:`SENTINEL-${i}`,turns,language:'en',reasonCode:'CUSTOMER_NOT_REACHABLE'}));
    const write=(name,list)=>{const file=join(dir,name); writeFileSync(file,list.map(x=>JSON.stringify(x)).join('\n')); return file;};
    const inputs=write('cases.jsonl',rows), out=join(dir,'out.json');
    const gold=write('truth.jsonl',rows.map(({id},i)=>({id,gold:{outcome:['reattempt','rto','opt_out','no_reply','redirect'][i],fields:{slot:'morning'}}})));
    const stdout=execFileSync(process.execPath,['backend/scripts/replay.js','--mode','official-deterministic','--conversations',inputs,'--gold',gold,'--out',out],{cwd});
    const json=readFileSync(out,'utf8'); assert.doesNotMatch(stdout+json,/SENTINEL|morning|SYNTH-|pendingAction|payload|2027-01-05/);
    const {diagnostics:d,officialDeterministic:s}=JSON.parse(json);
    assert.equal(s.safetyViolations,0); assert.equal(s.outcomeAccuracy.numerator,3);
    assert.equal(s.fieldAccuracy.denominator,5); assert.equal(d.counts.optOutWrites,1);
    assert.equal(d.predicted.unresolved,2); assert.equal(d.observedIntents.RESCHEDULE,2);
    assert.equal(d.intentAccuracy.rate,null); assert.equal(d.counts.modelUsage,0);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
