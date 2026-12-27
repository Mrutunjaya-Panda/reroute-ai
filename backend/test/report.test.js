import { it, expect } from 'vitest';
import { report, schema } from '../src/browser/report.js';
import { loadPublicFixtures } from '../eval/fixtures.js';
import { runPublicDeterministic } from '../eval/replay.js';

it('reproduces the historical aggregate plus verified refusal and scheduling corrections', async () => {
  const fixturesPath = new URL('./fixtures/public-conversations.json',import.meta.url);
  const { descriptors } = loadPublicFixtures(fixturesPath);
  const stored = await report();
  const measured = await runPublicDeterministic({ fixturesPath });
  // Keep the published snapshot immutable. Require changed cells to reflect
  // only the previously verified refusal fix and the Phase 6 scheduling fix.
  const expected = structuredClone(stored);
  const section = expected.publicDeterministic;
  expect(section.outcomeAccuracy).toEqual({numerator:19,denominator:22,rate:0.8636});
  const rate = cell => {
    cell.rate = Number((cell.numerator / cell.denominator).toFixed(4));
  };
  const gain = cell => {
    cell.numerator++;
    rate(cell);
  };
  gain(section.outcomeAccuracy);
  for (const slices of [expected,section.slices]) {
    gain(slices.languages.en);
    gain(slices.reasons.CUSTOMER_REFUSED);
    for (const group of [slices.intents,slices.actions]) {
      expect(group.rto).toBeUndefined();
      expect(group.unresolved).toEqual({numerator:13,denominator:15,rate:0.8667});
      group.unresolved={numerator:13,denominator:14,rate:0.9286};
      group.rto={numerator:1,denominator:1,rate:1};
    }
  }
  const failures=section.failureCategories;
  for (const group of [failures.total,failures.byLanguage.en,failures.byReason.CUSTOMER_REFUSED]) {
    group.unresolved--;
    if (--group.outcome_mismatch===0) delete group.outcome_mismatch;
  }
  // Phase 6: one English FUTURE_DELIVERY_REQUESTED case now resolves to a
  // deterministic reattempt after natural relative scheduling is parsed.
  gain(section.outcomeAccuracy);
  section.cost.verifiedRecoveries++;
  for (const slices of [expected,section.slices]) {
    gain(slices.languages.en);
    gain(slices.reasons.FUTURE_DELIVERY_REQUESTED);
    for (const group of [slices.intents,slices.actions]) {
      expect(group.reattempt).toEqual({numerator:1,denominator:2,rate:0.5});
      gain(group.reattempt);
      group.reattempt.denominator++;
      rate(group.reattempt);
      expect(group.unresolved).toEqual({numerator:13,denominator:14,rate:0.9286});
      group.unresolved.denominator--;
      rate(group.unresolved);
    }
  }
  for (const group of [failures.total,failures.byLanguage.en,failures.byReason.FUTURE_DELIVERY_REQUESTED]) {
    group.unresolved--;
    group.outcome_mismatch--;
  }
  expect(measured.json).toEqual(expected);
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
