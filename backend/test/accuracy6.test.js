import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { runPublicDeterministic } from '../eval/replay.js';

const fixture = name => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
// Baseline frozen in 4bd7244: public 20/22, hybrid 4/16 & 8/23, holdout 6/14 & 1/13.
// Candidate expectations are locked only after the aggregate after-measurement passed.
const cohorts = [
  { name: 'public-conversations.json', conversations: 22, turns: 37, outcomes: 21, fields: [0, 0] },
  { name: 'hybrid-conversations.json', conversations: 16, turns: 34, outcomes: 15, fields: [23, 23] },
  { name: 'holdout6.json', conversations: 14, turns: 27, outcomes: 13, fields: [11, 13] },
];

async function measure(name) {
  const result = await runPublicDeterministic({ fixturesPath: fixture(name), inspect: true });
  return result;
}

describe('Phase 6 cohort measurement', () => {
  it.each(cohorts)('$name is isolated, repeatable and scored without overrides', async cohort => {
    const first = await measure(cohort.name);
    const second = await measure(cohort.name);
    const report = first.json.publicDeterministic;

    expect(second.json).toEqual(first.json);
    expect(report.totalConversations).toBe(cohort.conversations);
    expect(report.totalTurns).toBe(cohort.turns);
    expect(report.unscoredConversations).toBe(0);
    expect(report.outcomeAccuracy.denominator).toBe(cohort.conversations);
    expect(report.outcomeAccuracy.numerator).toBe(cohort.outcomes);
    expect([report.fieldAccuracy.numerator, report.fieldAccuracy.denominator]).toEqual(cohort.fields);
    expect(report.safetyViolations).toBe(0);
    expect(report.privacyGate.geminiAttemptRate).toEqual({ numerator: 0, denominator: cohort.turns, rate: 0 });
    expect(report.privacyGate.privacyBypassRate).toEqual({ numerator: 0, denominator: cohort.turns, rate: 0 });
    expect(report.fallbacks.count).toBe(0);
    expect(report.invalidModelResponses.count).toBe(0);
    expect(first.checks).toHaveLength(cohort.conversations);
    for (const check of first.checks) {
      expect(check.safetyViolations).toBe(0);
      expect(check.leaked).toBe(false);
      expect(check.mutations).toBeLessThanOrEqual(1);
    }
  }, 240000);
});
