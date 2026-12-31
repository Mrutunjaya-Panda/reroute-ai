import {parseArgs} from 'node:util';
import {dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,realpath,lstat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {z} from 'zod';
import {schema} from '../src/browser/report.js';
import {loadGeminiConfig} from '../src/config/gemini.js';
import {pricingSchema} from '../eval/cost.js';
import {computeScores} from '../eval/scorer.js';
import {runPublicDeterministic,runPublicHybrid,runOfficialDeterministic} from '../eval/replay.js';

const root=resolve(fileURLToPath(new URL('../../',import.meta.url)));
const tracked=resolve(root,'backend/eval/public-summary.json');
const modes=new Map([
  ['public-deterministic',['fixtures']],['official-deterministic',['conversations','gold']],
  ['public-hybrid',['fixtures']],['merge-sanitized',['public','official']],
]);
async function guard(name,allowTracked=false,exclusive=false) {
  const path=resolve(name);
  if (await realpath(dirname(path))!==dirname(path)) throw Error();
  try {
    const stat=await lstat(path);
    if (exclusive || !stat.isFile() || stat.nlink!==1) throw Error();
  } catch(e) {if(e.code!=='ENOENT') throw e;}
  if (allowTracked && path===tracked) return;
  if (!['local-evaluation','.local-verification'].some(dir=>path.startsWith(resolve(root,dir)+sep)) ||
      !path.endsWith('.json') || path.slice(root.length).includes(':')) throw Error();
  execFileSync('git',['check-ignore','-q','--',path],{cwd:root,stdio:'ignore'});
}

// Only known aggregate keys and numerical leaves can cross the local CLI boundary.
function aggregateShape(example) {
  if (example === null) return z.number().min(0).max(1).nullable();
  if (typeof example === 'number') return z.number().int().nonnegative();
  return z.strictObject(Object.fromEntries(Object.entries(example).map(([k,v])=>[k,aggregateShape(v)])));
}
const diagnosticsSchema=aggregateShape({...computeScores({diagnostics:true}).diagnostics,
  counts:{conversations:0,zeroTurns:0,turns:0,modelUsage:0,addressWrites:0,otherWrites:0,pinRejections:0,pinLookups:0,optOutWrites:0}});

import {addressStageSummary} from '../eval/addressStages.js';
// Single-cohort files have no public aliases. Reuse all nested validators from the served report.
const single=key=>z.strictObject({...schema.shape,cohort:key==='officialDeterministic'?
  z.literal('OFFLINE_ENGINE_REPLAY'):z.literal('PUBLIC_SYNTHETIC_V1'),
  provenance:z.literal('OFFLINE_ENGINE_REPLAY'),publicDeterministic:z.null(),
  officialDeterministic:z.null(),publicHybrid:z.null(),[key]:schema.shape[key].unwrap(),
  ...(key==='officialDeterministic' && {diagnostics:diagnosticsSchema.optional()}),
  languages:z.never().optional(),reasons:z.never().optional(),actions:z.never().optional(),intents:z.never().optional()});
async function load(name,validator,allowTracked=false) {
  await guard(name,allowTracked);
  return validator.parse(JSON.parse(await readFile(name,'utf8')));
}
async function merge(args) {
  const base=await load(args.public,schema,true);
  const official=await load(args.official,single('officialDeterministic'));
  const hybrid=args.hybrid && await load(args.hybrid,single('publicHybrid'));
  if ([official,hybrid].some(r=>r && r.referenceClock!==base.referenceClock)) throw Error();
  return schema.parse({...base,...base.publicDeterministic.slices,officialDeterministic:official.officialDeterministic,
    publicHybrid:hybrid?.publicHybrid??null,cohort:'PUBLIC_AND_OWNER_AGGREGATE_V1',provenance:'OFFLINE_AND_OWNER_AGGREGATE',
    limitations:['LOCAL_TMS','OWNER_SANITIZED_AGGREGATE','OFFICIAL_DETERMINISTIC_ONLY',hybrid?'PUBLIC_HYBRID_OPTIONAL':'NO_MODEL']});
}
async function execute(args,tokens,summary) {
  const required=['mode','out',...modes.get(args.mode)];
  if(args.mode==='merge-sanitized' && args.hybrid!==undefined) required.push('hybrid');
  if(tokens.length!==required.length || !required.every(k=>args[k]?.trim())) throw Error();
  const fixtures = new Map([
    [resolve(root,'backend/test/fixtures/public-conversations.json'),'public-conversations.json'],
    [resolve(root,'backend/test/fixtures/hybrid-conversations.json'),'hybrid-conversations.json'],
  ]);
  const canonical = args.fixtures ? fixtures.get(resolve(args.fixtures)) : null;
  await guard(args.out,args.mode==='merge-sanitized' ||
    (args.mode==='public-deterministic' && canonical==='public-conversations.json'),
    args.mode==='official-deterministic');
  if(args.mode==='merge-sanitized') return merge(args);
  if(args.mode==='official-deterministic') {
    const result=await runOfficialDeterministic({conversationsPath:args.conversations,goldPath:args.gold,inspect:true});
    const {conversations,zeroTurns,turns,modelUsage,pinRejections}=result.checks;
    Object.assign(summary,{conversations,zeroTurns,turns,modelUsage,pinRejections});
    summary.addressStages=addressStageSummary(result.checks.addressStages);
    // Local diagnostics are not part of the served report or merge contract.
    return single('officialDeterministic').parse(result.json);
  }
  const fixturesPath=args.fixtures;
  if(!canonical) throw Error();
  if(args.mode==='public-deterministic') return schema.parse((await runPublicDeterministic({fixturesPath})).json);
  const geminiConfig=loadGeminiConfig(process.env);
  if(!geminiConfig.enabled) throw Error();
  const env=process.env;
  const pricing=pricingSchema.safeParse({model:env.COST_MODEL,date:env.COST_AS_OF,input:Number(env.COST_INPUT_USD_PER_MILLION),
    output:Number(env.COST_OUTPUT_USD_PER_MILLION),fx:Number(env.COST_INR_PER_USD)}).data??null;
  return single('publicHybrid').parse((await runPublicHybrid({fixturesPath,geminiConfig,pricing})).json);
}
try {
  const options=Object.fromEntries(['mode','out','fixtures','conversations','gold','public','official','hybrid'].map(k=>[k,{type:'string'}]));
  const {values,tokens}=parseArgs({tokens:true,options:{...options,help:{type:'boolean'}}});
  if(values.help && tokens.length===1) {
    for(const [mode,keys] of modes) console.log(`--mode ${mode} ${keys.map(k=>`--${k} PATH`).join(' ')}${mode==='merge-sanitized'?' [--hybrid PATH]':''} --out PATH`);
  } else {
    const summary={ok:true};
    const json=await execute(values,tokens,summary);
    await writeFile(values.out,JSON.stringify(json,null,2)+'\n',{mode:0o600,flag:values.mode==='official-deterministic'?'wx':'w'});
    console.log(JSON.stringify(summary));
  }
} catch {
  console.error(JSON.stringify({ok:false,errorCategory:'REPLAY_FAILED',message:'Replay refused or failed; check --help and loopback rerouteTest'}));
  process.exitCode=1;
}
