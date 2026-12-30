import {it,expect,vi} from 'vitest';
import {runPublicHybrid} from '../eval/replay.js';
import {loadPublicFixtures} from '../eval/fixtures.js';
import * as fixtures from '../eval/fixtures.js';
import {loadGeminiConfig} from '../src/config/gemini.js';
const fixturesPath=new URL('./fixtures/public-conversations.json',import.meta.url);
const comparisonPath=new URL('./fixtures/hybrid-conversations.json',import.meta.url);
const geminiConfig=loadGeminiConfig({GEMINI_MODEL:'gemini-test',GEMINI_API_KEY:'CANARY',GEMINI_MAX_ATTEMPTS:'1'});
it('loads only digest-reviewed independent comparison fixtures',()=>{
  const digest='863afc04c7fd9177e189f7ca28d7c1bfb4cb171f17064a64a67e63dc3ba29f0d';
  const loaded=loadPublicFixtures(comparisonPath,true,digest);
  expect(loaded.descriptors).toHaveLength(16);
  expect(loaded.expectations.size).toBe(16);
  expect(()=>loadPublicFixtures(comparisonPath,true,'0'.repeat(64))).toThrow(/^Invalid synthetic public fixtures$/);
});
it('refuses non-reviewed sources and missing config',async()=>{
  for(const path of ['pilot-data/x.json','official.jsonl','unknown.json',undefined])
    await expect(runPublicHybrid({fixturesPath:path,geminiConfig})).rejects.toThrow(/^Public hybrid replay failed$/);
  await expect(runPublicHybrid({fixturesPath})).rejects.toThrow();
});
it.each([true,false])('measures provider, fallback and coverage: priced %s',async priced=>{
  const fetch=vi.spyOn(globalThis,'fetch').mockRejectedValue(Error());
  let calls=0;
  const provider=()=>({models:{async generateContent(){
    calls++;
    if(!priced && calls===2) throw Error('CANARY');
    return {text:!priced && calls===1?'invalid':JSON.stringify({intent:'CANCEL_ORDER'}),
      usageMetadata:{promptTokenCount:10000,candidatesTokenCount:5000}};
  }}});
  const options={fixturesPath,geminiConfig,provider,pricing:priced?{model:'gemini-test',date:'2026-12-01',input:1,output:2,fx:80}:null};
  const load=fixtures.loadPublicFixtures;
  const loader=vi.spyOn(fixtures,'loadPublicFixtures');
  try {
    const baseline=await runPublicHybrid(options);
    expect(calls).toBe(0);
    expect(baseline.json.publicHybrid.providerCalls).toBe(0);
    expect(JSON.stringify(baseline)).not.toMatch(/CANARY|SYNTH-|tomorrow morning/);
    // Separate metering-only replay. Keep the digest check and original rows intact.
    loader.mockImplementationOnce((...args)=>{
      const {descriptors,expectations}=load(...args);
      const units=descriptors.slice(0,2).map(d=>({...d,language:'en',reasonCode:'CUSTOMER_REFUSED',
        turns:['I would rather send this parcel back']}));
      return {descriptors:units,expectations:new Map(units.map(d=>[d.id,expectations.get(d.id)]))};
    });
    const result=await runPublicHybrid(options);
    const s=result.json.publicHybrid;
    expect(fetch).not.toHaveBeenCalled();
    expect(calls).toBeGreaterThan(1);
    expect(s).toMatchObject({model:'gemini-test',providerCalls:calls,actualChargeInr:0,providerLatencyMs:{count:calls},
      latencyMs:{count:s.totalTurns},invalidModelResponses:{count:priced?0:1},estimatedPaidEquivalentInr:priced?Number((calls*1.6).toFixed(2)):null});
    if(priced) expect(s.routes.gemini).toBe(calls);
    else expect(s.fallbacks.count).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(result)).not.toMatch(/CANARY|SYNTH-|tomorrow morning/);
  } finally {loader.mockRestore();fetch.mockRestore();}
},120000);
