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

// Composition inputs are trusted server dependencies, never request options.
export async function createRuntime({ config, connection = mongoose.connection, logger, fetchImpl,
  authenticate = () => null, eligible = () => true, bootstrapDemo = false, intervalMs = 5000 }) {
  if (!config.enabled) return null;
  if (bootstrapDemo && !config.demoEnabled) throw Error('Demo disabled');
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
    return { facade, identity, runner: createRunner({ jobs, scope: jobScope, limit,
      handlers: { sync: sync.sync, ...createRecovery(dispatch) }, eligible: job => job.tenantId === tenantId }) };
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
    const identity = await registration.evaluator(key, awb, Math.min(deadlineMs ?? Infinity, Date.now() + config.callerBudgetMs));
    return (await bind(identity.tenantId)).facade;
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
  connection.on('reconnected', wake);
  const timer = setInterval(wake, intervalMs);
  timer.unref();
  wake();
  async function stop() {
    stopped = true;
    clearInterval(timer);
    connection.off('reconnected', wake);
    current?.stop();
    await running;
  }
  return Object.freeze({ evaluator, consoleMiddleware: () => operator('PRIVATE_OPERATOR'),
    demoMiddleware: () => operator('DEMO_OPERATOR'), stop });
}
