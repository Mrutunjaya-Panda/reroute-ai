import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { liveGuard } from './demo/liveGuard.js';
import { workerRecorder } from './db/operations.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import { GoogleGenAI } from '@google/genai';
import { usageStore } from './db/usage.js';
import { browserServices, confirmedIntent, sandboxNlu } from './browser/services.js';
import { createLimits } from './browser/limits.js';
import { createDemoPool } from './db/demoPool.js';
import { maintainDemo } from './jobs/demo.js';
import { eligible as eligibleDemo } from './demo/allocation.js';
import { createActions } from './db/actions.js';
import { createJobs } from './db/jobs.js';
import { createDispatch } from './actions/dispatch.js';
import { createRecovery } from './actions/recover.js';
import { createRunner } from './jobs/runner.js';
import { createSync } from './jobs/sync.js';
import { createRegistration } from './security/registration.js';
import { createScopeBoundary } from './security/scope.js';
import { createTmsAdapter } from './tms/adapter.js';
import { createConversationCrypto } from './security/conversationCrypto.js';
import { createConversationStore } from './db/conversations.js';
import { createGeminiAdapter } from './ai/gemini.js';
import { createUsageRecorder } from './ai/usage.js';
import { createNlu } from './ai/nlu.js';
import { createContextLoader } from './conversation/context.js';
import { createOrchestrator } from './conversation/orchestrator.js';
import { STATES, transitionState } from './conversation/state.js';
import { renderTemplate } from './conversation/templates.js';
import { assertSafeReply } from './policies/safety.js';

// Composition inputs are trusted server dependencies, never request options.
export async function createRuntime({ config, connection = mongoose.connection, logger, fetchImpl,
  authenticate = req => req.browserPrincipal, eligible = () => true, bootstrapDemo = false, intervalMs = 5000,
  now = Date.now, autoDrain = true, gemini = { enabled: false }, browser = {}, onStage = () => {},
  conversation: conversationConfig = { reminderDelayMs: 600000, handoffDelayMs: 600000 },
  evalTurnBudgetMs = 25000, offlineDeterministic = false, replayMeter, clientFactory, observeTurn }) {
  const smoke = browser.smoke;
  if (smoke && (!config.enabled || !bootstrapDemo || gemini.enabled || browser.replenish)) throw Error('Unsafe smoke configuration');
  if (!config.enabled) return null;
  fetchImpl = await liveGuard(connection.db, smoke, config.demoApiKey, fetchImpl, now);
  if (bootstrapDemo && !config.demoEnabled) throw Error('Demo disabled');
  if (!Number.isInteger(evalTurnBudgetMs) || evalTurnBudgetMs < 1000 || evalTurnBudgetMs > 25000) {
    throw Error('Invalid eval turn budget');
  }
  const { batchSize: limit, leaseMs } = config;
  // Only verified identities and the active-tenant cursor can reach this private issuer.
  const { tenantFor, workerScope } = createScopeBoundary({ demoTenantId: 'unused', resolveWorker: claim => claim });
  const common = { connection, tenantFor, leaseMs, now };
  const jobs = createJobs(common);
  await connection.db.collection('ndrEvents').createIndex({ tenantId: 1, attempted_at: 1, ndr_id: 1 });
  await jobs.ensureIndexes();
  const actions = await createActions({ ...common, jobs, keys: config });
  const service = createDispatch({ ...common, actions, config, eligible: async request => {
    if (smoke && (request.tenantId !== demo?.tenantId || request.awb !== smoke.awb)) return false;
    if (!await eligible(request)) return false;
    if (request.tenantId !== demo?.tenantId || !pool) return true;
    const { tenantId, awb } = request;
    return !!await connection.db.collection('demoPool').findOne({ tenantId, awb, current: true, expires: { $gt: now() } });
  } });
  const adapter = createTmsAdapter(connection, config, { fetchImpl, config, now, authorizeWrite: service.authorizeWrite });
  const registration = await createRegistration(connection, { adapter, tenantFor, DEMO_TMS_API_KEY: config.demoApiKey });
  const syncFor = await createSync({ ...common, jobs, registration });
  if (bootstrapDemo) onStage('demo_registration');
  const demo = bootstrapDemo ? await registration.demo() : null;
  onStage('conversation_storage');
  const pool = demo && browser.enabled && await createDemoPool(connection, tenantFor, { ...browser, demoTenantId: demo.tenantId, now });
  const rateLimit = pool && await createLimits(connection, { ...browser, now });
  const boundary = createScopeBoundary({ authenticate, demoTenantId: demo?.tenantId ?? 'disabled' });
  const convCrypto = createConversationCrypto(config.encryptionKey);
  const convStore = await createConversationStore(connection, convCrypto, tenantFor, { now });
  await connection.db.collection('modelUsage').createIndex({ tenantId: 1, at: 1 });
  const metering = new AsyncLocalStorage();
  onStage('gemini_adapter');
  const geminiAdapter = createGeminiAdapter({ config: gemini, now, clientFactory(options) {
    const client = clientFactory ? clientFactory(options) : new GoogleGenAI(options);
    return { models: { async generateContent(args) {
      let result;
      const start = performance.now();
      try { result = await client.models.generateContent(args); return result; }
      finally {
        const tokens = result?.usageMetadata;
        replayMeter?.attempt({latencyMs:performance.now()-start,inputTokens:tokens?.promptTokenCount,outputTokens:tokens?.candidatesTokenCount});
        metering.getStore()?.record({ route: result ? 'gemini' : 'fallback', model: args.model,
          inputTokens: tokens?.promptTokenCount, outputTokens: tokens?.candidatesTokenCount });
      }
    } } };
  } });
  let stopped = false;

  async function bind(tenantId) {
    if (stopped) throw Error('Runtime stopped');
    const meter = usageStore(connection.db, tenantId, now);
    const usage = createUsageRecorder(replayMeter ? ()=>{} : meter.record);
    const nlu = createNlu({ adapter: gemini.enabled ? { infer: (...args) => metering.run(usage, () => geminiAdapter.infer(...args)) } : undefined,
      now,
      usage: createUsageRecorder(row => replayMeter ? replayMeter.record(row,meter) :
        !row.model && !(offlineDeterministic && !gemini.enabled) && meter.record(row)) });
    const grant = (resource, action = 'write') => workerScope({ tenantId, resource, action });
    const credentialScope = await grant('credentials', 'use');
    const identity = await registration.reference(credentialScope);
    if (identity.isDemo && !config.demoEnabled) return null;
    const jobScope = await grant('jobs');
    const scopes = { credentialScope, jobScope };
    const inventory = pool && identity.isDemo && tenantId === demo.tenantId ? pool.scoped(await grant('demoPool')) : null;
    const syncInventory = inventory && smoke ? { tenantId, materialize: (rows, session) =>
      inventory.materialize(rows.filter(row => row.awb === smoke.awb), session) } : inventory;
    const sync = syncFor({ ...scopes, inventory: syncInventory, ndrScope: await grant('ndr') });
    const dispatch = service.bind({ ...scopes, registration, actionScope: await grant('actions') });
    const timeline = await grant('timeline', 'read');
    const convScope = await grant('conversation');
    const source = identity.isDemo ? 'sandbox' : 'official';
    const terminalStep = new Map([['Verified',STATES.VERIFIED],['Failed',STATES.FAILED],
      ['Requires human intervention',STATES.UNCERTAIN]]);
    // Project only the precise confirmation that created this obligation.
    // Recovery is silent: it never publishes a customer message. An active
    // caller owns its reply until it releases (or loses) the turn lease.
    async function reconcile(action) {
      const step=terminalStep.get(action?.status);
      if (!step || action.operation==='opt-out' || action.link?.source!==source) return true;
      const {conversationId,generation,revision}=action.link;
      const repo=convStore.scoped(convScope,source,generation);
      const doc=await repo.load(conversationId);
      const state=doc?.state;
      if (!state?.confirmed || doc.takeover || doc.suppressed || state.suppressed || state.takeover ||
          state.execution?.actionId!==action._id || state.execution.confirmationId!==action.confirmationId ||
          state.execution.revision!==revision || state.context.awb!==action.awb ||
          state.proposal?.revision!==revision || state.proposal.version!==action.version ||
          ![STATES.DISPATCH,STATES.PENDING,STATES.UNCERTAIN].includes(state.step) || state.step===step ||
          doc.stateSeq!==revision+(state.step===STATES.DISPATCH?1:2)) return true;
      const owner=randomUUID();
      if (!await repo.acquireTurn(conversationId,owner)) return false;
      try {
        const next=transitionState(state,step,{trusted:true});
        await repo.saveState(conversationId,next,doc.stateSeq,owner);
        return true;
      } finally { await repo.releaseTurn(conversationId,owner); }
    }
    async function reload(repo,id) {
      const doc=await repo.load(id);
      if (!doc?.state.execution || ![STATES.DISPATCH,STATES.PENDING,STATES.UNCERTAIN].includes(doc.state.step)) return doc;
      const action=await dispatch.inspect(doc.state.execution.actionId);
      if (!terminalStep.has(action?.status) || !await reconcile(action)) return doc;
      return repo.load(id);
    }
    const read = (input, options) => registration.dispatch(credentialScope, identity, { input, ...options });
    async function context(awb, options) {
      const lookup = await read({ operation: 'lookup', awb }, options);
      if (!lookup.ok) throw Error('Lookup unavailable');
      const shipment = await read({ operation: 'shipment', awb }, options);
      if (!shipment.ok) throw Error('Shipment unavailable');
      return { event: lookup.data.data[0], shipment: shipment.data };
    }
    function engine(generation = 0, allocation, override) {
      const base=convStore.scoped(convScope,source,generation);
      const repo = override ?? {...base,load:id=>reload(base,id)};
      const api = createOrchestrator({ conversations: { scoped: () => repo },
        observeTurn: offlineDeterministic && !gemini.enabled ? observeTurn : undefined,
        async lookupPin(pincode,options) {
          const result = await read({operation:'pin',pincode},options);
          return result.ok ? result.data : null;
        },
        contextLoader: { async load({ awb, ndrId, deadlineMs, signal }) {
          const { event, shipment } = await context(awb, { deadlineMs, signal });
          if (identity.isDemo && (!allocation || !eligibleDemo(allocation, event, shipment))) throw Error('Ineligible');
          return createContextLoader(({ operation }) => operation === 'ndr-lookup' ? [event] :
            { shipment: { ...shipment, preferred_language: event.customer.preferred_language, city: shipment.address.city } })
            .load({ awb, ndrId });
        } }, nlu: inventory ? sandboxNlu(nlu) : nlu, jobs, jobScope, conversationConfig, version: identity.version, now, deadlineMs: evalTurnBudgetMs,
        prepare: ({intent,...args})=>dispatch.prepare({...args,intent:confirmedIntent(intent)}),
        async dispatch({ awb, confirmationId, version, intent, deadlineMs, signal, execution }) {
          const result = await dispatch.dispatch({ awb, confirmationId, version, intent: confirmedIntent(intent), deadlineMs, signal, execution });
          return { ...result, status: result.status === 'Verified' ? 'verified' : result.status === 'Failed' ? 'failed'
            : ['Pending', 'Retry scheduled'].includes(result.status) ? 'pending' : 'uncertain' };
        },
      });
      return { api, repo, scope: convScope };
    }
    const services = browserServices({ connection, tenantId, inventory, engine, read, limit: rateLimit, now,
      secret: browser.sessionSecret, prices: browser.prices, meter });
    const facade = Object.freeze({ version: identity.version, refresh: sync.refresh, ...services.operator,
      startSync: sync.start, dispatch: dispatch.dispatch, history: awb => actions.history(timeline, awb) });
    const scheduled = method => async (job, options) => {
      const target = await services.lookup(job.payload.ref);
      if (!target) return { action: 'complete' };
      if (!identity.isDemo) return target.api[method](convScope, job, options);
      if (!inventory) return { action: 'complete' };
      return target.api[method](convScope, job, { guard: async session => {
        if (!await options.guard(session)) return false;
        const result = await connection.db.collection('demoPool').updateOne({ tenantId,
          conversationId: job.payload.ref, current: true, expires: { $gt: now() } },
        { $inc: { scheduledRevision: 1 } }, { session });
        return !!result.matchedCount;
      } });
    };
    const maintain = inventory && (() => maintainDemo({ connection, repo: inventory, sync, now,
      enabled: browser.replenish === true, create: reason => registration.createSynthetic(credentialScope, reason),
      read: awb => context(awb, { background: true }) }));
    return { facade, maintain, chat: services.chat, identity, engine, convScope,
      runner: createRunner({ jobs, scope: jobScope, limit, now, record: workerRecorder(connection.db, tenantId, now),
      handlers: {
        sync: sync.sync,
        ...createRecovery({...dispatch,reconcile}),
        reminder: scheduled('handleReminderJob'), handoff: scheduled('handleHandoffJob'),
      }, eligible: job => job.tenantId === tenantId }) };
  }

  const operator = role => [boundary.authentication, boundary.authorize('operator', role, [role]),
    boundary.bindTenant, async (req, res, next) => {
      const tenantId = boundary.tenantFor(res.locals.scope, 'operator', role);
      const bound = await bind(tenantId);
      if (!bound || bound.identity.isDemo !== (role === 'DEMO_OPERATOR')) return res.sendStatus(403);
      res.locals.services = bound.facade;
      next();
    }];
  async function evaluator(key, awb, deadlineMs) {
    if (stopped) throw Error('Runtime stopped');
    const identity = await registration.evaluator(key, awb, Math.min(deadlineMs ?? Infinity, now() + config.callerBudgetMs));
    return (await bind(identity.tenantId)).facade;
  }

  async function conversationStart({ awb, tmsApiKey, deadlineMs, signal, idempotencyKey } = {}) {
    if (stopped) throw Error('Runtime stopped');
    const budget = Math.min(deadlineMs ?? Infinity, now() + evalTurnBudgetMs);
    const identity = await registration.evaluator(tmsApiKey, awb, budget);
    const bound = await bind(identity.tenantId);
    const store=bound.engine().repo;
    const result=await store.request({endpoint:'start',resource:awb,key:idempotencyKey,input:awb,signal,deadline:budget}, async repo=>{
      const res = await bound.engine(0,null,repo).api.init(bound.convScope, { awb, mode: 'official', signal });
      return { conversation_id: res.conversationId, messages: res.messages };
    });
    if (idempotencyKey && result.messages.length) {
      const doc=await store.load(result.conversation_id);
      if (!doc || doc.suppressed || doc.takeover) return {...result,messages:[]};
    }
    return result;
  }

  async function conversationMessage({ conversationId, text, signal, idempotencyKey } = {}) {
    if (stopped) throw Error('Runtime stopped');
    const resolved = await convStore.resolve(conversationId);
    if (!resolved || resolved.tenantId === demo?.tenantId) throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
    const bound = await bind(resolved.tenantId);
    const current = bound && !bound.identity.isDemo && await bound.engine().repo.load(conversationId);
    if (current?.state?.mode !== 'official') {
      throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
    }
    const result=await bound.engine().repo.request({endpoint:'turn',resource:conversationId,key:idempotencyKey,input:text,
      signal,stateSeq:current.stateSeq,deadline:now()+evalTurnBudgetMs}, async (repo,checkpoint)=>{
      if (checkpoint) {
        const doc=await repo.load(conversationId);
        if (doc.takeover || doc.suppressed) return {messages:[]};
        const {state}=doc;
        if (state.step!==STATES.VERIFIED || state.execution?.actionId!==checkpoint.actionId ||
            state.execution.confirmationId!==checkpoint.confirmationId || state.execution.revision!==checkpoint.revision) {
          throw Object.assign(Error('Write unresolved'),{code:'EVAL_WRITE_UNRESOLVED'});
        }
        const message=assertSafeReply(renderTemplate('status_verified',state.language),state.language);
        await repo.appendMessage(conversationId,{role:'assistant',text:message,at:now()},{requestId:repo.requestId});
        return {messages:[message]};
      }
      const guarded={...repo,initialSeq:repo.initialSeq??current.stateSeq};
      const res=await bound.engine(0,null,guarded).api.turn(bound.convScope,{conversationId,text,signal,requestId:repo.requestId});
      return res.dispatch && !res.dispatch.ok ? {unresolved:true} : {messages:res.messages};
    });
    if (result.unresolved) throw Object.assign(Error('Write unresolved'), { code:'EVAL_WRITE_UNRESOLVED' });
    if (current.takeover || current.suppressed) return {messages:[]};
    return result;
  }

  let after, running, current;
  const failed = () => logger?.warn('drain_failed', { component: 'worker', event: 'drain_failed' });
  async function drain() {
    const ids = await registration.workers.activeTenantIds({ after, limit });
    for (const id of ids) {
      if (stopped) break;
      try {
        const bound = await bind(id);
        current = bound?.runner;
        if (bound?.maintain) await bound.maintain();
        if (!stopped && current && (await current.tick()).interrupted) failed();
      } catch { failed(); } finally { current = undefined; }
    }
    after = ids.length === limit ? ids.at(-1) : undefined;
  }
  function wake() {
    if (!stopped) running ??= drain().catch(failed).finally(() => { running = undefined; });
  }
  let timer;
  if (autoDrain) {
    connection.on('reconnected', wake);
    timer = setInterval(wake, intervalMs);
    timer.unref();
    wake();
  }
  async function stop() {
    stopped = true;
    clearInterval(timer);
    connection.off('reconnected', wake);
    current?.stop();
    await running;
  }
  const chat = pool ? Object.fromEntries(['start', 'message', 'history'].map(method => [method, async args => {
    const bound = await bind(demo.tenantId);
    if (!bound?.identity.isDemo) return null;
    return bound.chat[method](args);
  }])) : undefined;
  return Object.freeze({ evaluator, chat, tick: drain, demoTenantId: demo?.tenantId, consoleMiddleware: () => operator('PRIVATE_OPERATOR'),
    demoMiddleware: () => operator('DEMO_OPERATOR'),
    conversation: Object.freeze({ start: conversationStart, message: conversationMessage }), stop });
}
