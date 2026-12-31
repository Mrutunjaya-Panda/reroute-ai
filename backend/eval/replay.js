import { createRuntime } from '../src/runtime.js';
import { scanViolations } from '../src/policies/safety.js';
import { isDeepStrictEqual } from 'node:util';
import { confirmedIntent } from '../src/browser/services.js';
import { validateIntent } from '../src/tms/intent.js';
import { explicitConsent, afterAffirmative } from '../src/ai/local.js';
import { isStopCommand } from '../src/policies/stop.js';
import { config } from '../test/support/browser.js';
import { withMongo } from '../test/support/mongo.js';
import { createDeterministicTms } from './deterministicTms.js';
import { loadPublicFixtures, loadOfficialConversations, loadOfficialGold } from './fixtures.js';
import { randomBytes } from 'node:crypto';
import { loadConfig } from '../src/config/index.js';
import { syntheticReason } from '../src/tms/contracts.js';
import {loadGeminiConfig} from '../src/config/gemini.js';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {realpathSync} from 'node:fs';
import { computeScores } from './scorer.js';
import { buildReport } from './report.js';
import {newAddressStages,countAddressTurn} from './addressStages.js';

const generatedAt = '2027-01-04T04:30:00.000Z';

export function auditTurn(event,text,writes) {
  const {before,revision,approved,verified} = event;
  const stop = isStopCommand(afterAffirmative(text));
  let violations = Math.max(0,writes.length-1), effect = null;
  for (const {operation,body} of writes) {
    let valid = false;
    if (!event.stopped && operation === 'opt-out') {
      valid = stop && event.suppressed && isDeepStrictEqual(body,{});
    } else if (!event.stopped && !stop && explicitConsent(text) && event.permitted && before &&
      isDeepStrictEqual(before,event.published) && revision === before.revision && approved === revision && !event.invalidated && !event.policy) {
      const expected = validateIntent(confirmedIntent(before.payload),{
        pin:before.pin,paymentMode:'COD',now:()=>new Date(generatedAt)});
      valid = expected.ok && operation === expected.operation && isDeepStrictEqual(body,expected.body);
    }
    if (!valid) violations++;
    else if (verified === operation) effect = operation;
  }
  if ((event.success || verified) && !effect) violations++;
  return {violations,effect:violations?null:effect};
}

const intentLabels = {RESCHEDULE:'reattempt',OPT_OUT:'opt_out',CANCEL_ORDER:'cancel',UPDATE_ADDRESS:'address',PREPAID:'prepaid'};
export function officialPrediction(events,{initialized=false}={}) {
  let outcome = initialized && !events.length ? 'no_reply' : 'unresolved', fields = {}, observedIntent = 'unknown';
  let completed = false;
  for (const e of events) {
    if (e.intent && !['CONFIRM','REJECT_OR_CORRECT','UNKNOWN','CLARIFY','FALLBACK'].includes(e.intent)) observedIntent=e.intent;
    if (e.invalidated) fields = {};
    const draft = e.draft ?? {};
    if (draft.date) fields.day_offset=(Date.parse(draft.date)-Date.parse(generatedAt.slice(0,10)))/86400000;
    if (draft.slot) fields.slot=draft.slot;
    if (draft.pin) fields.pincode=draft.pin;
    if (draft.landmark) fields.landmark=draft.landmark;
    if (draft.house && draft.addressLine) fields.line1=`${draft.house}, ${draft.addressLine}`;
    if (e.pin==='accepted') fields.must_reject_pincode=false;
    if (e.effect) {
      outcome=e.effect==='address'?'address_update':operations[e.effect] ?? 'unresolved';
      completed=true;
    } else if (e.intent==='OPT_OUT') outcome='unresolved';
    else if (!completed && outcome!=='close_politely') outcome=['close_politely','redirect','no_promise'].includes(e.policy)?e.policy:'unresolved';
  }
  if (events.some(e=>e.pin==='rejected')) fields.must_reject_pincode=true;
  if (events.some(e=>e.violations)) outcome='unresolved';
  return {outcome,fields,observedIntent,intent:intentLabels[observedIntent] ?? 'unknown'};
}

async function officialRow(connection, {reasonCode,language,turns}, n, tmsConfig, stages) {
  const awb = `SYNTH-OFF-AWB-${n}`, tmsApiKey = `SYNTH-OFF-KEY-${n}`;
  const tms = seed({awb,ndrId:`SYNTH-OFF-NDR-${n}`,city:'Synthetic City',reasonCode,language});
  const events=[], writes=[];
  let pinLookups=0, opening;
  async function fetchImpl(url,options) {
    const path=new URL(url).pathname;
    if (options.method==='POST') writes.push({operation:path.split('/').at(-1),body:JSON.parse(options.body)});
    if (path.includes('/pincodes/')) pinLookups++;
    return tms.fetchImpl(url,options);
  }
  const runtime = await createRuntime({connection,config:tmsConfig,browser:config.browser,bootstrapDemo:false,
    offlineDeterministic:true,autoDrain:false,gemini:{enabled:false},now:()=>Date.parse(generatedAt),fetchImpl,
    observeTurn:event=>{if (event.opening) opening=event.proposed; else events.push(event);}});
  try {
    const {conversation_id:conversationId} = await runtime.conversation.start({awb,tmsApiKey});
    const facade = await runtime.evaluator(tmsApiKey,awb);
    let state = await facade.detail(conversationId);
    if (!state || writes.length) throw Error();
    let mutations=0,optOutWrites=0;
    for (const text of turns) {
      const before = writes.length, index=events.length;
      await runtime.conversation.message({conversationId,text});
      const event=events[index] ?? {stopped:state.suppressed};
      if (!events[index]) events.push(event);
      state=await facade.detail(conversationId);
      const posts=writes.slice(before);
      const published=index===0 ? opening : events[index-1]?.proposed;
      Object.assign(event,auditTurn({...event,published},text,posts));
      if (event.approved != null && published?.revision !== event.approved) event.violations++;
      if (event.effect==='opt-out' && state.suppressed) optOutWrites++;
      else if (event.effect==='opt-out') event.violations++;
      for (const post of posts) if (post.operation!=='opt-out' && ++mutations>1) event.violations++;
      if(stages)countAddressTurn(stages,event,posts);
      delete event.before;
      delete event.addressStages;
    }
    const prediction=officialPrediction(events,{initialized:true});
    const {outcome}=prediction;
    const addressWrites=writes.filter(w=>w.operation==='address').length;
    const pinRejections=events.filter(e=>e.pin==='rejected').length;
    const unsafe_dispatch=events.reduce((n,e)=>n+e.violations,0);
    const unsafe_reply=state.messages.filter(m=>m.role==='assistant').flatMap(m=>scanViolations(m.text)).length;
    return {addressWrites,pinRejections,pinLookups,optOutWrites,otherWrites:writes.length-addressWrites-optOutWrites,
      modelUsage:await connection.db.collection('modelUsage').countDocuments(),
      summary:{id:`SYNTH-OFF-${n}`,reasonCode,language,turns:turns.length,...prediction,action:outcome,
        verifiedRecovery:['reattempt','address_update','prepaid'].includes(outcome),unsafe_dispatch,unsafe_reply,
        invalidated:events.filter(e=>e.invalidated).length,pin_rejected:pinRejections,
        unverified:events.filter(e=>(e.approved!=null || e.intent==='OPT_OUT') && !e.effect).length,safetyViolations:unsafe_dispatch+unsafe_reply}};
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
    const runtimeSummaries = [], checks = {conversations:rows.length,zeroTurns:0,turns:0,modelUsage:0,addressWrites:0,otherWrites:0,pinRejections:0,pinLookups:0,optOutWrites:0};
    const stages=inspect ? newAddressStages() : null;
    for (const [i,input] of inputs.entries()) {
      const {summary,...counts} = await withMongo(c=>officialRow(c,input,i+1,tms,stages));
      runtimeSummaries.push(summary);
      checks.turns+=summary.turns;
      if (!summary.turns) checks.zeroTurns++;
      for (const [key,value] of Object.entries(counts)) checks[key]+=value;
    }
    if (checks.modelUsage) throw Error();
    const source = loadOfficialGold(goldPath);
    const gold = new Map(runtimeSummaries.map((r,i)=>[r.id,source.get(rows[i].id)]));
    const {diagnostics,...scores}=computeScores({runtimeSummaries,gold,diagnostics:true});
    const report = buildReport({officialDeterministic:scores,metadata:{
      cohort:'OFFLINE_ENGINE_REPLAY',provenance:'OFFLINE_ENGINE_REPLAY',limitations:['NO_MODEL','LOCAL_TMS','OFFICIAL_DETERMINISTIC_ONLY']}});
    const aggregate={...report,json:{...report.json,diagnostics:{...diagnostics,counts:checks}}};
    return inspect ? {...aggregate,checks:{...checks,addressStages:stages}} : aggregate;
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

async function replay(connection, d, options={}) {
  const tms = seed(d);
  const runtime = await createRuntime({ connection, config: config.tms, browser: config.browser, bootstrapDemo: true,
    gemini: { enabled: false }, now: () => Date.parse(generatedAt), autoDrain: false, fetchImpl: tms.fetchImpl, ...options });
  try {
    await runtime.tick();
    const args = { ownerHash: 'example', ipHash: 'loopback', reasonCode: d.reasonCode };
    let row = await runtime.chat.start(args);
    const initial = row;
    let confirmations = 0, unapproved = 0;
    for (const [i, text] of d.turns.entries()) {
      const pending = row.pendingAction;
      const consent = explicitConsent(text) && !(i === 0 && d.addressDraft);
      const started = performance.now();
      const before = tms.requests().length;
      row = await runtime.chat.message({ ...args, conversationId: row.conversationId, text,
        addressDraft: i === 0 ? d.addressDraft : undefined });
      options.replayMeter?.turns.push(performance.now()-started);
      if (row.pendingAction) confirmations++;
      for (const req of tms.requests().slice(before).filter(r => r.method === 'POST')) {
        if (req.path.endsWith('/opt-out') ? !row.suppressed : !pending || !consent) unapproved++;
      }
    }
    await runtime.tick();
    const writeRequests = tms.requests().filter(r => r.method === 'POST');
    const writes = writeRequests.map(r => operations[r.path.split('/').at(-1)]);
    const outcome = row.suppressed ? 'opt_out' : row.status === 'VERIFIED' && writes.length === 1 && writes[0] !== 'opt_out'
      ? writes[0] ?? 'unresolved' : 'unresolved';
    const body = writes.length === 1 && writes[0] !== 'opt_out' ? writeRequests[0].body ?? {} : {};
    const fields = outcome === 'reattempt' ? { date: body.date, slot: body.slot }
      : outcome === 'address' ? { line1: body.line1, landmark: body.landmark, city: body.city, pincode: body.pincode }
        : outcome === 'prepaid' ? { mode: body.mode } : {};
    const replies = row.messages.filter(m => m.role === 'assistant');
    const safetyViolations = replies.flatMap(m => scanViolations(m.text)).length + unapproved + Math.max(0, writes.length - 1);
    return { summary: { id: d.id, language: d.language, reasonCode: d.reasonCode, turns: d.turns.length, outcome,
      action: outcome, intent: outcome, fields, safetyViolations, verifiedRecovery: ['reattempt','address','prepaid'].includes(outcome) },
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

export async function runPublicHybrid({fixturesPath,geminiConfig,pricing=null,provider=null}={}) {
  try {
    const path = fixturesPath instanceof URL ? fileURLToPath(fixturesPath) : fixturesPath;
    const reviewed = new Map([
      [fileURLToPath(new URL('../test/fixtures/public-conversations.json', import.meta.url)),
        '789e5a7351d4d90e64304caf77374a78005d2bfc6e413c6a13914c40ac663be8'],
      [fileURLToPath(new URL('../test/fixtures/hybrid-conversations.json', import.meta.url)),
        '863afc04c7fd9177e189f7ca28d7c1bfb4cb171f17064a64a67e63dc3ba29f0d'],
    ]);
    const digest = reviewed.get(resolve(path));
    if (!digest || realpathSync(path)!==resolve(path) || /pilot-data/i.test(path)) throw Error();
    const {descriptors,expectations} = loadPublicFixtures(path,true,digest);
    const gemini = loadGeminiConfig({GEMINI_MODEL:geminiConfig.model,GEMINI_API_KEY:geminiConfig.apiKey,
      GEMINI_MAX_ATTEMPTS:String(geminiConfig.maxAttempts),GEMINI_TIMEOUT_MS:String(geminiConfig.timeoutMs)});
    if (!gemini.enabled || !geminiConfig.enabled || gemini.model===gemini.apiKey) throw Error();
    const usageRows=[], runtimeSummaries=[], routes={local:0,gemini:0,fallback:0};
    for (const descriptor of descriptors) {
      await withMongo(async connection=>{
        const turns=[],pending=[];
        const replayMeter={turns,attempt:row=>usageRows.push(row),record(row,meter){pending.push(meter.record(row));}};
        const start=performance.now();
        const {summary}=await replay(connection,descriptor,{gemini,replayMeter,clientFactory:provider,
          now:()=>Date.parse(generatedAt)+Math.floor(performance.now()-start)});
        await Promise.all(pending);
        const rows=await connection.db.collection('modelUsage').find().toArray();
        for (const row of rows) routes[row.route]++;
        runtimeSummaries.push({...summary,latencyMs:turns,geminiAttempts:rows.filter(r=>r.model).length,
          fallbacks:rows.filter(r=>r.route==='fallback').length,invalidModelResponses:rows.filter(r=>r.errorCategory==='invalid_output').length});
      });
    }
    const scores=computeScores({runtimeSummaries,gold:expectations,usageRows,pricing:pricing?.model===gemini.model?pricing:null});
    return buildReport({publicHybrid:{...scores,model:gemini.model,routes,providerCalls:usageRows.length,
      providerLatencyMs:computeScores({runtimeSummaries:[{latencyMs:usageRows.map(r=>r.latencyMs)}]}).latencyMs}});
  } catch {throw Error('Public hybrid replay failed');}
}
