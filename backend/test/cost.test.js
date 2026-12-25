import { it, expect } from 'vitest';
import { withMongo } from './support/mongo.js';
import { usageStore } from '../src/db/usage.js';
import { costs } from '../src/browser/metrics.js';
import { createUsageRecorder } from '../src/ai/usage.js';

it('preserves provider attempts, not duplicate recordings or foreign calls',()=>withMongo(async ({db})=>{
  const meter = usageStore(db,'one',()=>10);
  const row = {route:'gemini',model:'gemini-test',inputTokens:100000,outputTokens:10000};
  await meter.record(row,'one');
  await meter.record(row,'one');
  await usageStore(db,'two',()=>10).record(row);
  const totals = () => usageStore(db,'one').totals({start:10,end:11});
  const rates = {model:'gemini-test',input:1,output:3,fx:83};
  expect(costs(await totals(),rates,2)).toMatchObject({calls:1,estimatedInr:10.79,perRecovery:5.4});
  expect(costs(await totals(),{...rates,fx:90},1).perRecovery).toBe(11.7);
  expect(costs(await totals(),rates,0).perRecovery).toBeNull();
  expect(costs([],rates,1).estimatedInr).toBeNull();
  await meter.record({...row,inputTokens:null});
  expect(costs(await totals(),rates,1).estimatedInr).toBeNull();
  expect(createUsageRecorder(async()=>{throw Error('offline')}).record(row).route).toBe('gemini');
}));
