import {it,expect,vi} from 'vitest';
import {runOfficialDeterministic} from '../eval/replay.js';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const conversationsPath=new URL('./fixtures/official-sample.jsonl',import.meta.url);
const goldPath=new URL('./fixtures/official-gold.jsonl',import.meta.url);
it('replays init, PIN refusal and STOP before loading gold',async()=>{
  const fetch=vi.spyOn(globalThis,'fetch').mockRejectedValue(Error());
  try {
    const result=await runOfficialDeterministic({conversationsPath,goldPath,inspect:true});
    expect(fetch).not.toHaveBeenCalled();
    expect(result.checks).toMatchObject({conversations:3,zeroTurns:1,turns:3,addressWrites:0,pinRejections:1,modelUsage:0});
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
