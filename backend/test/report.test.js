import { it, expect } from 'vitest';
import { report, schema } from '../src/browser/report.js';
import { loadPublicFixtures } from '../eval/fixtures.js';
import { computeScores } from '../eval/scorer.js';
import { buildReport } from '../eval/report.js';
import { withMongo } from './support/mongo.js';
import { setup } from './support/browser.js';

it('reproduces the sanitized aggregate with real engine turns and no model', async () => {
  const { descriptors, expectations } = loadPublicFixtures(new URL('./fixtures/public-conversations.json',import.meta.url));
  const runtimeSummaries = [];
  for (const d of descriptors) await withMongo(async connection => {
    const {runtime,posts} = await setup(connection,false,1,Date.parse('2027-01-04T10:00:00+05:30'),d.language);
    const args = {ownerHash:'example',ipHash:'loopback',reasonCode:d.reasonCode};
    let row = await runtime.chat.start(args);
    for (const text of d.turns) row = await runtime.chat.message({...args,conversationId:row.conversationId,text});
    runtimeSummaries.push({id:d.id,turns:d.turns.length,safetyViolations:Number(posts.length>1),
      outcome:row.suppressed ? 'opt_out' : row.status==='VERIFIED' && posts[0]?.slot ? 'reattempt' : 'unresolved'});
    await runtime.stop();
  });
  const scores = computeScores({runtimeSummaries,gold:expectations});
  const measured = buildReport({publicDeterministic:scores}).json;
  const stored = await report();
  expect(stored?.publicDeterministic).toEqual(measured.publicDeterministic);
  for (const [i,d] of descriptors.entries()) {
    const score = computeScores({runtimeSummaries:[runtimeSummaries[i]],gold:expectations}).outcomeAccuracy;
    expect(stored.languages[d.language]).toEqual(score);
    expect(stored.intents[expectations.get(d.id).outcome]).toEqual(score);
  }
  expect(await report('missing.json')).toBeNull();
  stored.languages.en.unsafe = 'CANARY';
  expect(schema.safeParse(stored).success).toBe(false);
},20000);
