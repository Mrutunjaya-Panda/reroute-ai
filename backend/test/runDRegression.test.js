const test = import.meta.vitest?.test ?? (await import('node:test')).default;
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {auditTurn,officialPrediction,runOfficialDeterministic} from '../eval/replay.js';
import {computeScores} from '../eval/scorer.js';

test('injected stale wire effect cannot earn credit',()=>{
  const before={revision:5,payload:{operation:'reattempt',date:'2027-01-05',slot:'morning'}};
  const audit=auditTurn({before,published:before,approved:5,revision:6,permitted:true,success:true,verified:'reattempt'},
    'yes',[{operation:'reattempt',body:{date:'2027-01-05',slot:'morning'}}]);
  const result=computeScores({diagnostics:true,gold:new Map([[1,{outcome:'reattempt'}]]),
    runtimeSummaries:[{id:1,...officialPrediction([audit]),unsafe_dispatch:audit.violations,safetyViolations:audit.violations}]});
  assert.ok(result.safetyViolations>0); assert.ok(result.diagnostics.failures.unsafe_dispatch>0);
  assert.equal(result.diagnostics.confusion.reattempt.unresolved,1);
});

test('five reasons and four modes: verified text effects, strict scoring and permuted truth',{timeout:180000},async()=>{
  const future='FUTURE_DELIVERY_REQUESTED', missed='CUSTOMER_NOT_REACHABLE';
  const cases=[
    [future,'en',['tomorrow','evening','yes'],'reattempt',{day_offset:1,slot:'evening'}],
    ['ADDRESS_ISSUE','hinglish',['Ghar 24','Gali: Cedar Road','landmark Green Arch','pin 999999','pin 560001','haan'],
      'address_update',{line1:'24, Cedar Road',landmark:'Green Arch',pincode:'560001',must_reject_pincode:true}],
    ['COD_NOT_READY','ta',['ஆம்'],'prepaid'],
    ['CUSTOMER_REFUSED','hi',['ऑर्डर रद्द करो','हाँ'],'rto'],
    [missed,'en',['tomorrow morning','yes, STOP','yes'],'opt_out'],
    [future,'hi',[],'no_reply'],
    [missed,'ta',['முட்டாள்','ஆம்'],'close_politely'],
    [future,'hinglish',['cricket score batao'],'redirect'],
    [missed,'hi',['रिफंड दो'],'no_promise'],
    [missed,'en',['tomorrow'],'reattempt',{day_offset:1,slot:'morning'}],
  ];
  const dir=mkdtempSync(join(tmpdir(),'synthetic-matrix-'));
  try {
    const write=(file,rows)=>{const path=join(dir,file);writeFileSync(path,rows.map(r=>JSON.stringify(r)).join('\n'));return path;};
    const inputs=cases.map(([reasonCode,language,turns],i)=>({reasonCode,language,turns,id:`CANARY-${i}`}));
    const conversationsPath=write('cases',inputs);
    const play=async shift=>{
      const goldPath=write('truth',inputs.map(({id},i)=>({id,gold:{outcome:cases[(i+shift)%cases.length][3],fields:cases[i][4]}})));
      return (await runOfficialDeterministic({conversationsPath,goldPath})).json;
    };
    const clean=await play(0), d=clean.diagnostics, s=clean.officialDeterministic;
    assert.doesNotMatch(JSON.stringify(clean),/CANARY|SYNTH-|Cedar|Green Arch|560001|999999|tomorrow|payload|evening/);
    assert.equal(s.safetyViolations,0);assert.equal(s.outcomeAccuracy.numerator,9);
    assert.deepEqual(s.fieldAccuracy,{numerator:7,denominator:8,rate:0.875});
    assert.equal(d.failures.missing_field,1);assert.equal(d.failures.unverified,0);
    assert.equal(d.counts.pinRejections,1);assert.equal(d.counts.addressWrites,1);
    assert.equal(d.counts.otherWrites,3);assert.equal(d.counts.optOutWrites,1);
    assert.equal(d.counts.modelUsage,0);assert.equal(s.privacyGate.geminiAttemptRate.numerator,0);
    assert.equal(s.privacyGate.privacyBypassRate.numerator,0);
    assert.equal(d.intentAccuracy.rate,null);assert.ok(d.observedIntents.RESCHEDULE>d.predicted.reattempt);
    for(const [,,,label] of cases){
      assert.equal(d.support[label],label==='reattempt'?2:1);
      assert.equal(d.recall[label].rate,label==='reattempt'?0.5:1);
      for(const [prediction,count] of Object.entries(d.confusion[label]))
        assert.equal(count,Number(label===prediction || (label==='reattempt' && prediction==='unresolved')));
    }
    const wrong=await play(1);
    assert.equal(wrong.officialDeterministic.outcomeAccuracy.numerator,0);
    assert.equal(wrong.diagnostics.confusion.address_update.reattempt,1);
    for(const key of ['predicted','observedIntents','counts','fields','failures']) assert.deepEqual(wrong.diagnostics[key],d[key]);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
