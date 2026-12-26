import {it,expect,vi} from 'vitest';
import {officialPrediction,runOfficialDeterministic} from '../eval/replay.js';
import {renderTemplate} from '../src/conversation/templates.js';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const conversationsPath=new URL('./fixtures/official-sample.jsonl',import.meta.url);
const goldPath=new URL('./fixtures/official-gold.jsonl',import.meta.url);
it('requires verified writes, excludes seeded fields and separates pending extraction from outcomes',()=>{
  const address={line1:'Example',landmark:'Gate',pincode:'560001'};
  const predict=event=>officialPrediction([{seed:{...address,city:'Ignored'},...event}]);
  const update=predict({effect:'address',draft:{house:'Example',addressLine:'Lane',landmark:'Gate',pin:'560001'},pin:'accepted'});
  expect(update.outcome).toBe('address_update');
  expect(update.fields).toEqual({...address,line1:'Example, Lane',must_reject_pincode:false});
  expect(predict({effect:'payment-mode'}).outcome).toBe('prepaid');
  expect(predict({effect:'rto'}).outcome).toBe('rto');
  for(const event of [{},{verified:'address'},{effect:'address',violations:1}]) {
    expect(predict(event).outcome).toBe('unresolved'); expect(predict(event).fields).toEqual({});
  }
  const pending=predict({draft:{date:'2027-01-06',slot:'morning'}});
  expect(pending.outcome).toBe('unresolved'); expect(pending.fields).toEqual({day_offset:2,slot:'morning'});
  const reply=text=>({messages:[{role:'assistant',text}]});
  expect(predict(reply(renderTemplate('clarification','en'))).outcome).toBe('unresolved');
  expect(predict(reply(renderTemplate('invalid_input','en',{reason:'unserviceable_pin'}))).fields).toEqual({});
  expect(predict({pin:'rejected'}).fields).toEqual({must_reject_pincode:true});
});
it('replays init, verified PIN rejection and STOP before loading gold',async()=>{
  const fetch=vi.spyOn(globalThis,'fetch').mockRejectedValue(Error());
  try {
    const result=await runOfficialDeterministic({conversationsPath,goldPath,inspect:true});
    expect(fetch).not.toHaveBeenCalled();
    expect(result.checks).toMatchObject({conversations:3,zeroTurns:1,turns:3,addressWrites:0,pinLookups:1,pinRejections:1,modelUsage:0});
    expect(result.json.officialDeterministic).toMatchObject({totalConversations:3,totalTurns:3,unscoredConversations:1,
      outcomeAccuracy:{numerator:2,denominator:2},fieldAccuracy:{rate:null},privacyGate:{geminiAttemptRate:{numerator:0,rate:0},privacyBypassRate:{numerator:0,rate:0}}});
    expect(JSON.stringify(result)).not.toMatch(/CANARY|SYNTH-|999999|Synthetic Road/);
  } finally {fetch.mockRestore();}
},30000);
it('redacts malformed rows and paths',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'sample-'));
  try {
    const file=join(dir,'CANARY');
    for(const body of [null,'{"id":"CANARY","turns":[{"content":"CANARY"}]}']) {
      if(body) writeFileSync(file,body);
      await expect(runOfficialDeterministic({conversationsPath:file,goldPath})).rejects.toThrow(/^Official replay failed$/);
    }
  } finally {rmSync(dir,{recursive:true});}
});
