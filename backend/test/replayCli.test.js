import {it,expect} from 'vitest';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {schema} from '../src/browser/report.js';
const fixtures='test/fixtures/public-conversations.json',tracked='eval/public-summary.json';
function cli(success,...args){
  const result=spawnSync(process.execPath,['scripts/replay.js',...args],{encoding:'utf8',env:{PATH:process.env.PATH,SystemRoot:process.env.SystemRoot}});
  expect(result.stderr+result.stdout).not.toMatch(/CANARY|SYNTH-|999999|Synthetic Road/);
  expect(result.status,result.stderr).toBe(success?0:1);
  if(!success) expect(JSON.parse(result.stderr)).toMatchObject({ok:false,errorCategory:'REPLAY_FAILED'});
  return result.stdout;
}
it('isolates CLI modes, guards outputs and validates every aggregate before merging',()=>{
  mkdirSync('../.local-verification',{recursive:true});
  const dir=mkdtempSync('../.local-verification/replay-');
  const official=`${dir}/official.json`,out=`${dir}/out.json`,pub=`${dir}/public.json`;
  const privateArgs=['--mode','official-deterministic','--conversations','test/fixtures/official-sample.jsonl','--gold','test/fixtures/official-gold.jsonl'];
  const hybrid=['--mode','public-hybrid','--fixtures',fixtures];
  const merge=['--mode','merge-sanitized','--public',pub,'--official',official,'--out',out];
  try {
    expect(cli(true,'--help')).toContain('merge-sanitized');
    for(const args of [['--mode','CANARY'],['--CANARY'],['CANARY'],privateArgs.slice(0,4),
      [...hybrid,'--conversations','CANARY'],[...hybrid,'--gold','CANARY'],hybrid]) cli(false,...args,'--out',out);
    // Deliberately invalid inputs also protect tracked files if an output guard regresses.
    cli(false,...privateArgs.slice(0,-1),'CANARY','--out',tracked);
    cli(false,...hybrid,'--out',tracked);
    cli(true,...privateArgs,'--out',official);
    const raw=readFileSync(official,'utf8');
    expect(raw).not.toMatch(/SYNTH-|999999|CANARY|Synthetic Road/);
    cli(true,'--mode','public-deterministic','--fixtures',fixtures,'--out',pub);
    schema.parse(JSON.parse(readFileSync(pub)));
    cli(true,...merge);
    const merged=schema.parse(JSON.parse(readFileSync(out)));
    expect(merged).toMatchObject({cohort:'PUBLIC_AND_OWNER_AGGREGATE_V1',provenance:'OFFLINE_AND_OWNER_AGGREGATE',officialDeterministic:{totalConversations:3}});
    expect(merged.limitations).toContain('OWNER_SANITIZED_AGGREGATE');
    const bad=JSON.parse(raw);
    bad.officialDeterministic.raw='CANARY';
    writeFileSync(official,JSON.stringify(bad));
    cli(false,...merge);
  } finally {rmSync(dir,{recursive:true,force:true});}
},180000);
