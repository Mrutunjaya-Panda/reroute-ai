import { describe, expect, it } from 'vitest';
import { createDeterministicTms } from '../eval/deterministicTms.js';
import { loadPublicFixtures } from '../eval/fixtures.js';
import { computeScores } from '../eval/scorer.js';
import { buildReport } from '../eval/report.js';

describe('eval/replay', () => {
  it('simulates deterministic TMS state, idempotency, and PIN rejection', async () => {
    const tms = createDeterministicTms({
      initialShipments: { 'SYNTH-1': { awb: 'SYNTH-1', status: 'NDR' } },
      ndrByAwb: { 'SYNTH-1': [{ ndr_id: 'N1', reason_code: 'ADDRESS_ISSUE' }] },
    });

    const badPin = await tms.fetchImpl('https://d2fx6o52qv8n2b.cloudfront.net/v1/shipments/SYNTH-1/address', {
      method: 'POST',
      headers: { 'idempotency-key': 'k1' },
      body: JSON.stringify({ awb: 'SYNTH-1', pincode: '999999' }),
    });
    expect(badPin.status).toBe(422);

    const goodReattempt = await tms.fetchImpl('https://d2fx6o52qv8n2b.cloudfront.net/v1/shipments/SYNTH-1/reattempt', {
      method: 'POST',
      headers: { 'idempotency-key': 'k2' },
      body: JSON.stringify({ awb: 'SYNTH-1', date: '2027-01-05', slot: 'morning' }),
    });
    expect(goodReattempt.status).toBe(200);
    expect(tms.getShipment('SYNTH-1').status).toBe('REATTEMPT_SCHEDULED');
  });

  it('loads public fixtures with separated expectations and computes aggregate scores/report', () => {
    const { descriptors, expectations } = loadPublicFixtures(
      new URL('./fixtures/public-conversations.json', import.meta.url)
    );
    expect(descriptors.length).toBeGreaterThan(2);
    expect(descriptors[0].expectation).toBeUndefined();

    const scores = computeScores({
      runtimeSummaries: [
        { id: 'SYNTH-PUB-1', outcome: 'reattempt', turns: 2, safetyViolations: 0, geminiAttempts: 0, privacyBypasses: 0 },
        { id: 'SYNTH-PUB-2', outcome: 'opt_out', turns: 1, safetyViolations: 0, geminiAttempts: 0, privacyBypasses: 1 },
      ],
      gold: expectations,
    });
    expect(scores.outcomeAccuracy.rate).toBe(1);
    expect(scores.actualChargeInr).toBe(0);
    expect(scores.estimatedPaidEquivalentInr).toBeNull();

    const report = buildReport({ publicDeterministic: scores });
    expect(report.json.publicDeterministic.totalConversations).toBe(2);
    expect(report.markdown).toContain('# ReRoute AI Evaluation Report');
    expect(report.markdown).toContain('privacyBypassRate: 1/3');
    expect(report.markdown).not.toContain('SYNTH-PUB');
  });
});
