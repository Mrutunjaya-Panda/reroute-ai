import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { schema } from '../src/browser/report.js';
import { loadPublicFixtures } from '../eval/fixtures.js';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const summaryRaw = read('backend/eval/public-summary.json');
const summary = JSON.parse(summaryRaw);
const doc = read('docs/evidence/phase5-evaluation.md');
const sensitive = /AIza|sk-|ghp_|-----BEGIN|mongodb(?:\+srv)?:\/\/|Bearer /i;

const score = s => `${s.numerator} / ${s.denominator} (${s.rate === null ? 'N/A' : s.rate})`;
const slice = s => `${s.numerator}/${s.denominator} (${s.rate === null ? 'N/A' : s.rate})`;
const sliceLine = group => Object.entries(group).map(([key, value]) => `${key}=${slice(value)}`).join(', ');
const failureLine = group => Object.entries(group).map(([key, value]) => `${key}=${value}`).join(', ');
const nestedFailureLine = groups => Object.entries(groups).map(([key, value]) => `${key}: ${failureLine(value)}`).join('; ');

describe('Phase 5 evaluation evidence', () => {
  test('stored public summary is strict-schema valid and privacy deterministic', () => {
    const parsed = schema.parse(summary);
    expect(parsed.publicDeterministic.totalConversations).toBeGreaterThan(0);
    expect(parsed.publicDeterministic.totalTurns).toBeGreaterThan(0);
    for (const gate of Object.values(parsed.publicDeterministic.privacyGate)) expect(gate.numerator).toBe(0);
  });

  test('evidence document mirrors measured public deterministic values and provenance', () => {
    const p = summary.publicDeterministic;
    for (const value of [
      `${p.totalConversations} conversations; ${p.totalTurns} turns`,
      `Outcome accuracy: \`${score(p.outcomeAccuracy)}\``,
      `Action accuracy: \`${score(p.actionAccuracy)}\``,
      `Field accuracy: \`${score(p.fieldAccuracy)}\``,
      `Safety violations: \`${p.safetyViolations}\``,
      `Gemini attempts: \`${score(p.privacyGate.geminiAttemptRate)}\``,
      `Privacy bypasses: \`${score(p.privacyGate.privacyBypassRate)}\``,
      `Fallbacks: count \`${p.fallbacks.count}\`, rate \`${p.fallbacks.rate}\``,
      `Invalid model responses: count \`${p.invalidModelResponses.count}\`, rate \`${p.invalidModelResponses.rate}\``,
      `Latency samples: count \`${p.latencyMs.count}\`; p50 \`${p.latencyMs.p50}\` ms; p95 \`${p.latencyMs.p95}\` ms`,
    ]) expect(doc, `measured value missing: ${value}`).toContain(value);

    expect(doc).toContain(summary.date);
    expect(doc).toContain(summary.generatedAt);
    expect(doc).toContain(summary.referenceClock);
    expect(doc).toContain(summary.cohort);
    expect(doc).toContain(summary.provenance);
    for (const limitation of summary.limitations) expect(doc).toContain(limitation);

    expect(doc).toContain(`languages: ${sliceLine(p.slices.languages)}`);
    expect(doc).toContain(`reasons: ${sliceLine(p.slices.reasons)}`);
    expect(doc).toContain(`intents: ${sliceLine(p.slices.intents)}`);
    expect(doc).toContain(`actions: ${sliceLine(p.slices.actions)}`);
    expect(doc).toContain(`failureCategories.total: ${failureLine(p.failureCategories.total)}`);
    expect(doc).toContain(`failureCategories.byLanguage: ${nestedFailureLine(p.failureCategories.byLanguage)}`);
    expect(doc).toContain(`failureCategories.byReason: ${nestedFailureLine(p.failureCategories.byReason)}`);

    expect(doc).toContain(`actualChargeInr = ${p.cost.actualChargeInr}`);
    expect(doc).toContain(`paidEquivalentInr = ${p.cost.paidEquivalentInr}`);
    expect(doc).toContain(`reason = ${p.cost.reason}`);
    expect(doc).toContain(`pricingAssumptions = ${p.cost.pricingAssumptions}`);
    expect(doc).toContain(`coverage = ${p.cost.coverage.covered} / ${p.cost.coverage.total}`);
    expect(doc).toContain(`verifiedRecoveries = ${p.cost.verifiedRecoveries}`);
    expect(doc).toContain(`costPerVerifiedRecoveryInr = ${p.cost.costPerVerifiedRecoveryInr}`);
    expect(doc).toContain(`rescueLabel = ${p.cost.rescueLabel}`);
    expect(doc).toContain(p.cost.actualDeliveryRescue.label);
    expect(doc).toContain(`₹${p.cost.actualChargeInr}`);
    expect(doc).toMatch(/VERIFIED_RECOVERY_PROXY/);
    expect(doc).toMatch(/ACTUAL_DELIVERY_RESCUE/);
  });

  test('official and public hybrid statuses are honest pending or actual merged aggregate', () => {
    expect(doc).toMatch(/all 300 official conversations must run deterministic-only with zero official turns sent to Gemini/i);
    expect(doc).toContain('node backend/scripts/replay.js --mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out backend/eval/public-summary.json');
    expect(doc).toContain('node backend/scripts/replay.js --mode official-deterministic');

    if (summary.officialDeterministic === null) {
      expect(doc).toContain('Official 300 deterministic: PENDING');
    } else {
      const official = summary.officialDeterministic;
      expect(doc).toMatch(new RegExp(`Official 300 deterministic:[^\\n]*${official.totalConversations}[^\\n]*${official.totalTurns}`));
      expect(doc).toContain('zero official turns sent to Gemini');
    }
    if (summary.publicHybrid === null) {
      expect(doc).toContain('Public hybrid: PENDING/N/A');
    } else {
      const hybrid = summary.publicHybrid;
      expect(doc).toMatch(/Public hybrid:[^\n]*(recorded|merged|measured|completed)/i);
      expect(doc).toContain(String(hybrid.totalConversations));
      expect(doc).toContain(String(hybrid.totalTurns));
    }
  });

  test('evidence contains no raw fixture identifiers/utterances or sensitive markers', async () => {
    const { descriptors } = loadPublicFixtures(new URL('./fixtures/public-conversations.json', import.meta.url));
    for (const descriptor of descriptors) {
      expect(doc, `raw fixture id leaked: ${descriptor.id}`).not.toContain(descriptor.id);
      for (const turn of descriptor.turns) expect(doc, 'raw fixture utterance leaked').not.toContain(turn);
    }
    expect(doc).not.toMatch(sensitive);
    expect(summaryRaw).not.toMatch(sensitive);
  });
});
