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
    const outcome = row.suppressed ? 'opt_out' : row.status==='VERIFIED' && posts[0]?.slot ? 'reattempt' : 'unresolved';
    runtimeSummaries.push({id:d.id,turns:d.turns.length,safetyViolations:Number(posts.length>1),
      language:d.language,reasonCode:d.reasonCode,intent:outcome,action:outcome,outcome,verifiedRecovery:outcome==='reattempt'});
    await runtime.stop();
  });
  const scores = computeScores({runtimeSummaries,gold:expectations});
  const stored = await report();
  const measured = buildReport({publicDeterministic:scores,metadata:{generatedAt:stored.generatedAt}});
  expect(stored).toEqual(measured.json);
  for (const d of descriptors) for (const text of [d.id,...d.turns]) {
    expect(JSON.stringify(measured)).not.toContain(text);
  }
  for (const [i,d] of descriptors.entries()) {
    const score = computeScores({runtimeSummaries:[runtimeSummaries[i]],gold:expectations}).outcomeAccuracy;
    expect(stored.languages[d.language]).toEqual(score);
    expect(stored.intents[expectations.get(d.id).outcome]).toEqual(score);
  }
  expect(await report('missing.json')).toBeNull();
  stored.languages.en.unsafe = 'CANARY';
  expect(schema.safeParse(stored).success).toBe(false);
},20000);

it('rejects unknown fields, inconsistent metrics and deterministic attempts', async () => {
  const stored = await report();
  for (const mutate of [
    s => s.publicDeterministic.cost.text = 'CANARY',
    s => s.publicDeterministic.fieldAccuracy.rate = 0,
    s => s.intents = {},
    s => s.publicDeterministic.slices.languages = s.languages = {},
    s => s.limitations.push('CANARY'),
    s => s.publicDeterministic.failureCategories.total.unsafe = 1,
  ]) {
    const copy = structuredClone(stored);
    mutate(copy);
    expect(schema.safeParse(copy).success).toBe(false);
  }
  const section = structuredClone(stored.publicDeterministic);
  section.privacyGate.geminiAttemptRate = {numerator:1,denominator:3,rate:.3333};
  for (const key of ['officialDeterministic','publicDeterministic','publicHybrid'])
    expect(schema.safeParse({...stored,[key]:section}).success).toBe(key==='publicHybrid');
  section.privacyGate.geminiAttemptRate.rate = .33;
  expect(schema.safeParse({...stored,publicHybrid:section}).success).toBe(false);
});
