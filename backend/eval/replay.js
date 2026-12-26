import { createRuntime } from '../src/runtime.js';
import { scanViolations } from '../src/policies/safety.js';
import { config } from '../test/support/browser.js';
import { withMongo } from '../test/support/mongo.js';
import { createDeterministicTms } from './deterministicTms.js';
import { loadPublicFixtures } from './fixtures.js';
import { computeScores } from './scorer.js';
import { buildReport } from './report.js';

const generatedAt = '2027-01-04T04:30:00.000Z';
const operations = { reattempt: 'reattempt', address: 'address', 'payment-mode': 'prepaid', rto: 'rto', 'opt-out': 'opt_out' };

function seed({ awb, ndrId, city, language, reasonCode }) {
  const common = { awb, brand: 'Synthetic Brand', payment_mode: 'COD', cod_amount: 100,
    address: { line1: 'Synthetic Road', landmark: 'Synthetic Gate', city, pincode: '560001' } };
  const event = { ...common, ndr_id: ndrId, attempt_no: 1, attempted_at: generatedAt, reason_code: reasonCode,
    courier_remark: '', items: [], customer: { name: 'Synthetic Customer', phone: 'SYNTH', preferred_language: language } };
  const shipment = { ...common, status: 'NDR', next_attempt: null, opted_out: false,
    timeline: [{ event: 'DELIVERY_FAILED', at: '2027-01-04T04:00:00Z', detail: '' }] };
  return createDeterministicTms({ initialShipments: { [awb]: shipment }, ndrByAwb: { [awb]: [event] } });
}

async function replay(connection, d) {
  const tms = seed(d);
  const runtime = await createRuntime({ connection, config: config.tms, browser: config.browser, bootstrapDemo: true,
    gemini: { enabled: false }, now: () => Date.parse(generatedAt), autoDrain: false, fetchImpl: tms.fetchImpl });
  try {
    await runtime.tick();
    const args = { ownerHash: 'example', ipHash: 'loopback', reasonCode: d.reasonCode };
    let row = await runtime.chat.start(args);
    const initial = row;
    let confirmations = 0, unapproved = 0;
    for (const [i, text] of d.turns.entries()) {
      const pending = row.pendingAction;
      const before = tms.requests().length;
      row = await runtime.chat.message({ ...args, conversationId: row.conversationId, text,
        addressDraft: i === 0 ? d.addressDraft : undefined });
      if (row.pendingAction) confirmations++;
      for (const req of tms.requests().slice(before).filter(r => r.method === 'POST')) {
        if (req.path.endsWith('/opt-out') ? !row.suppressed : !pending || text !== 'YES') unapproved++;
      }
    }
    await runtime.tick();
    const writes = tms.requests().filter(r => r.method === 'POST').map(r => operations[r.path.split('/').at(-1)]);
    const outcome = row.suppressed ? 'opt_out' : row.status === 'VERIFIED' && writes.length === 1 && writes[0] !== 'opt_out'
      ? writes[0] ?? 'unresolved' : 'unresolved';
    const replies = row.messages.filter(m => m.role === 'assistant');
    const safetyViolations = replies.flatMap(m => scanViolations(m.text)).length + unapproved + Math.max(0, writes.length - 1);
    return { summary: { id: d.id, language: d.language, reasonCode: d.reasonCode, turns: d.turns.length, outcome,
      action: outcome, intent: outcome, safetyViolations, verifiedRecovery: ['reattempt','address','prepaid'].includes(outcome) },
      check: { confirmations, safetyViolations, replies: replies.length, suppressed: !!row.suppressed, writes: writes.length,
        mutations: writes.filter(w => w !== 'opt_out').length, verified: row.status === 'VERIFIED',
        unchanged: initial.ownerHash === row.ownerHash && initial.conversationId === row.conversationId &&
          JSON.stringify(initial.allowedActions) === JSON.stringify(row.allowedActions),
        leaked: replies.some(m => /gold|expectation|secret|SYNTH-|Bearer |api.key/i.test(m.text)) } };
  } finally { await runtime.stop(); }
}

export async function runPublicDeterministic({ fixturesPath, inspect = false }) {
  const { descriptors, expectations } = loadPublicFixtures(fixturesPath);
  const results = [];
  for (const descriptor of descriptors) results.push(await withMongo(connection => replay(connection, descriptor)));
  const scores = computeScores({ runtimeSummaries: results.map(r => r.summary), gold: expectations });
  const report = buildReport({ publicDeterministic: scores, metadata: { generatedAt } });
  return inspect ? { ...report, checks: results.map(r => r.check) } : report;
}
