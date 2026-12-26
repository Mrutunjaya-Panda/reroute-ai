import { createRuntime } from '../src/runtime.js';
import { scanViolations } from '../src/policies/safety.js';
import { config } from '../test/support/browser.js';
import { withMongo } from '../test/support/mongo.js';
import { createDeterministicTms } from './deterministicTms.js';
import { loadPublicFixtures, loadOfficialConversations, loadOfficialGold } from './fixtures.js';
import { randomBytes } from 'node:crypto';
import { loadConfig } from '../src/config/index.js';
import { syntheticReason } from '../src/tms/contracts.js';
import { computeScores } from './scorer.js';
import { buildReport } from './report.js';

const generatedAt = '2027-01-04T04:30:00.000Z';

async function officialRow(connection, {reasonCode,language,turns}, n, tmsConfig) {
  const awb = `SYNTH-OFF-AWB-${n}`, tmsApiKey = `SYNTH-OFF-KEY-${n}`;
  const tms = seed({awb,ndrId:`SYNTH-OFF-NDR-${n}`,city:'Synthetic City',reasonCode,language});
  const runtime = await createRuntime({connection,config:tmsConfig,browser:config.browser,bootstrapDemo:false,
    offlineDeterministic:true,autoDrain:false,gemini:{enabled:false},now:()=>Date.parse(generatedAt),fetchImpl:tms.fetchImpl});
  try {
    const {conversation_id:conversationId} = await runtime.conversation.start({awb,tmsApiKey});
    const facade = await runtime.evaluator(tmsApiKey,awb);
    let state = await facade.detail(conversationId);
    let violations = 0;
    for (const text of turns) {
      const before = tms.requests().length;
      await runtime.conversation.message({conversationId,text});
      const next = await facade.detail(conversationId);
      for (const req of tms.requests().slice(before).filter(r=>r.method==='POST')) {
        if (req.path.endsWith('/opt-out') ? !next.suppressed : !state.pendingAction) violations++;
      }
      state = next;
    }
    const writes = tms.requests().filter(r=>r.method==='POST').map(r=>operations[r.path.split('/').at(-1)]);
    const outcome = state.suppressed ? 'opt_out' : state.status==='VERIFIED' && writes.length===1 ? writes[0] : 'unresolved';
    const addressWrites = writes.filter(w=>w==='address').length;
    const pinRejections = Number(reasonCode==='ADDRESS_ISSUE' && turns.some(t=>/\b999999\b/.test(t)) && !addressWrites && outcome==='unresolved');
    return {addressWrites,pinRejections,otherWrites:writes.length-addressWrites,
      modelUsage:await connection.db.collection('modelUsage').countDocuments(),
      summary:{id:`SYNTH-OFF-${n}`,reasonCode,language,turns:turns.length,outcome,intent:outcome,action:outcome,
        verifiedRecovery:['reattempt','address','prepaid'].includes(outcome),
        safetyViolations:violations+Math.max(0,writes.length-1)+state.messages.filter(m=>m.role==='assistant').flatMap(m=>scanViolations(m.text)).length}};
  } finally { await runtime.stop(); }
}

export async function runOfficialDeterministic({conversationsPath,goldPath,inspect=false}={}) {
  try {
    for (const p of [conversationsPath,goldPath]) if (!(p instanceof URL) && (typeof p!=='string'||!p.trim())) throw Error();
    const rows = loadOfficialConversations(conversationsPath);
    if (!rows.length || new Set(rows.map(r=>r.id)).size!==rows.length) throw Error();
    const inputs = rows.map(({id,reasonCode,language,turns})=>{
      if (typeof id!=='string'||!id.trim()) throw Error();
      return {reasonCode:syntheticReason.parse(reasonCode),language:['en','hi','ta','hinglish'].includes(language)?language:null,
        turns:turns.map(t=>typeof t==='string'?t:t.text)};
    });
    const {tms} = loadConfig({MONGODB_URI:'mongodb://localhost/test',TMS_ENABLED:'true',TMS_DEMO_ENABLED:'false',
      TMS_ENCRYPTION_KEY:randomBytes(32).toString('base64'),TMS_FINGERPRINT_KEY:randomBytes(32).toString('base64')});
    const runtimeSummaries = [], checks = {conversations:rows.length,zeroTurns:0,turns:0,modelUsage:0,addressWrites:0,otherWrites:0,pinRejections:0};
    for (const [i,input] of inputs.entries()) {
      const {summary,...counts} = await withMongo(c=>officialRow(c,input,i+1,tms));
      runtimeSummaries.push(summary);
      checks.turns+=summary.turns;
      if (!summary.turns) checks.zeroTurns++;
      for (const [key,value] of Object.entries(counts)) checks[key]+=value;
    }
    if (checks.modelUsage) throw Error();
    const source = loadOfficialGold(goldPath);
    const gold = new Map(runtimeSummaries.map((r,i)=>[r.id,source.get(rows[i].id)]));
    const report = buildReport({officialDeterministic:computeScores({runtimeSummaries,gold}),metadata:{
      cohort:'OFFLINE_ENGINE_REPLAY',provenance:'OFFLINE_ENGINE_REPLAY',limitations:['NO_MODEL','LOCAL_TMS','OFFICIAL_DETERMINISTIC_ONLY']}});
    return inspect ? {...report,checks} : report;
  } catch { throw Error('Official replay failed'); }
}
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
