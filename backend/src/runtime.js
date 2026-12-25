import mongoose from 'mongoose';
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

// Composition inputs are trusted server dependencies, never request options.
export async function createRuntime({ config, connection = mongoose.connection, logger, fetchImpl,
  authenticate = req => req.browserPrincipal, eligible = () => true, bootstrapDemo = false, intervalMs = 5000,
  now = Date.now, autoDrain = true, gemini = { enabled: false },
  conversation: conversationConfig = { reminderDelayMs: 600000, handoffDelayMs: 600000 },
  evalTurnBudgetMs = 25000 }) {
  if (!config.enabled) return null;
  if (bootstrapDemo && !config.demoEnabled) throw Error('Demo disabled');
  if (!Number.isInteger(evalTurnBudgetMs) || evalTurnBudgetMs < 1000 || evalTurnBudgetMs > 25000) {
    throw Error('Invalid eval turn budget');
  }
  const { batchSize: limit, leaseMs } = config;
  // Only verified identities and the active-tenant cursor can reach this private issuer.
  const { tenantFor, workerScope } = createScopeBoundary({ demoTenantId: 'unused', resolveWorker: claim => claim });
  const common = { connection, tenantFor, leaseMs };
  const jobs = createJobs(common);
  await jobs.ensureIndexes();
  const actions = await createActions({ ...common, jobs, keys: config });
  const service = createDispatch({ ...common, actions, eligible, config });
  const adapter = createTmsAdapter(connection, config, { fetchImpl, config, authorizeWrite: service.authorizeWrite });
  const registration = await createRegistration(connection, { adapter, tenantFor, DEMO_TMS_API_KEY: config.demoApiKey });
  const syncFor = await createSync({ ...common, jobs, registration });
  const demo = bootstrapDemo ? await registration.demo() : null;
  const boundary = createScopeBoundary({ authenticate, demoTenantId: demo?.tenantId ?? 'disabled' });
  const convCrypto = createConversationCrypto(config.encryptionKey);
  const convStore = await createConversationStore(connection, convCrypto, tenantFor, { now });
  const geminiAdapter = createGeminiAdapter({ config: gemini, now });
  const usage = createUsageRecorder();
  const nlu = createNlu({ adapter: geminiAdapter, usage });
  let stopped = false;

  async function bind(tenantId) {
    if (stopped) throw Error('Runtime stopped');
    const grant = (resource, action = 'write') => workerScope({ tenantId, resource, action });
    const credentialScope = await grant('credentials', 'use');
    const identity = await registration.reference(credentialScope);
    if (identity.isDemo && !config.demoEnabled) return null;
    const jobScope = await grant('jobs');
    const scopes = { credentialScope, jobScope };
    const sync = syncFor({ ...scopes, ndrScope: await grant('ndr') });
    const dispatch = service.bind({ ...scopes, registration, actionScope: await grant('actions') });
    const timeline = await grant('timeline', 'read');
    const facade = Object.freeze({ version: identity.version, refresh: sync.refresh,
      startSync: sync.start, dispatch: dispatch.dispatch, history: awb => actions.history(timeline, awb) });
    const convScope = await grant('conversation');
    const readTms = ({ operation, awb, deadlineMs, signal }) =>
      registration.dispatch(credentialScope, { operation, awb }, deadlineMs, signal);
    const orchestrator = createOrchestrator({
      conversations: convStore,
      contextLoader: createContextLoader(readTms),
      nlu,
      dispatch: ({ confirmationId, version, intent, deadlineMs, signal }) =>
        dispatch.dispatch({ confirmationId, version, intent, deadlineMs, signal }),
      jobs,
      conversationConfig,
      version: identity.version,
      now,
      deadlineMs: evalTurnBudgetMs,
    });
    return { facade, identity, orchestrator, convScope, runner: createRunner({ jobs, scope: jobScope, limit,
      handlers: {
        sync: sync.sync,
        ...createRecovery(dispatch),
        reminder: job => orchestrator.handleReminderJob(convScope, job),
        handoff: async () => ({ status: 'completed' }),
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

  async function conversationStart({ awb, tmsApiKey, deadlineMs, signal } = {}) {
    if (stopped) throw Error('Runtime stopped');
    const budget = Math.min(deadlineMs ?? Infinity, now() + evalTurnBudgetMs);
    const identity = await registration.evaluator(tmsApiKey, awb, budget);
    const bound = await bind(identity.tenantId);
    const res = await bound.orchestrator.init(bound.convScope, { awb, mode: 'official', signal });
    return { conversation_id: res.conversationId, messages: res.messages };
  }

  async function conversationMessage({ conversationId, text, signal } = {}) {
    if (stopped) throw Error('Runtime stopped');
    const resolved = await convStore.resolve(conversationId);
    if (!resolved || resolved.tenantId === demo?.tenantId) throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
    const bound = await bind(resolved.tenantId);
    if (!bound || bound.identity.isDemo || (await convStore.scoped(bound.convScope).load(conversationId))?.state?.mode !== 'official') {
      throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
    }
    const res = await bound.orchestrator.turn(bound.convScope, { conversationId, text, signal });
    return { messages: res.messages };
  }

  let after, running, current;
  const failed = () => logger?.warn('drain_failed', { component: 'worker', event: 'drain_failed' });
  async function drain() {
    const ids = await registration.workers.activeTenantIds({ after, limit });
    for (const id of ids) {
      if (stopped) break;
      try {
        current = (await bind(id))?.runner;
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
  return Object.freeze({ evaluator, demoTenantId: demo?.tenantId, consoleMiddleware: () => operator('PRIVATE_OPERATOR'),
    demoMiddleware: () => operator('DEMO_OPERATOR'),
    conversation: Object.freeze({ start: conversationStart, message: conversationMessage }), stop });
}
