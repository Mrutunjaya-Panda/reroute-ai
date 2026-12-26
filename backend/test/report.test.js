import { it, expect } from 'vitest';
import { report, schema } from '../src/browser/report.js';
import { loadPublicFixtures } from '../eval/fixtures.js';
import { runPublicDeterministic } from '../eval/replay.js';

it('reproduces the sanitized aggregate with real engine turns and no model', async () => {
  const fixturesPath = new URL('./fixtures/public-conversations.json',import.meta.url);
  const { descriptors } = loadPublicFixtures(fixturesPath);
  const stored = await report();
  const measured = await runPublicDeterministic({ fixturesPath });
  expect(stored).toEqual(measured.json);
  for (const d of descriptors) for (const text of [d.id,...d.turns]) {
    expect(JSON.stringify(measured)).not.toContain(text);
  }
  expect(stored.publicDeterministic.totalTurns).toBe(descriptors.flatMap(d => d.turns).length);
  expect(Object.keys(stored.reasons)).toHaveLength(5);
  expect(await report('missing.json')).toBeNull();
  stored.languages.en.unsafe = 'CANARY';
  expect(schema.safeParse(stored).success).toBe(false);
},120000);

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
  section.privacyGate.geminiAttemptRate = {numerator:1,denominator:section.totalTurns,rate:Number((1/section.totalTurns).toFixed(4))};
  for (const key of ['officialDeterministic','publicDeterministic','publicHybrid'])
    expect(schema.safeParse({...stored,[key]:section}).success).toBe(key==='publicHybrid');
  section.privacyGate.geminiAttemptRate.rate = .33;
  expect(schema.safeParse({...stored,publicHybrid:section}).success).toBe(false);
});
