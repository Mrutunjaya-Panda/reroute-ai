import { pathToFileURL } from 'node:url';
import { createApp } from './app.js';
import { loadConfig } from './config/index.js';
import { createMongoConnection } from './db/mongoose.js';
import { createLogger } from './utils/logger.js';
import { createRuntime } from './runtime.js';

export async function startServer({
  env = process.env, loggerStream = process.stdout, appFactory = createApp,
  mongoFactory = createMongoConnection, runtimeFactory = createRuntime,
  registerSignals = true, processLike = process,
  shutdownTimeoutMs = 5000, staticDir,
} = {}) {
  const config = loadConfig(env);
  const logger = createLogger({ level: config.LOG_LEVEL, stream: loggerStream });
  const db = mongoFactory({ config, logger });
  let runtime;
  if (config.tms.enabled) {
    try {
      await db.connect();
      runtime = await runtimeFactory({
        config: config.tms,
        browser: config.browser,
        bootstrapDemo: config.browser.enabled && config.tms.demoEnabled,
        gemini: config.gemini,
        conversation: config.conversation,
        evalTurnBudgetMs: config.EVAL_TURN_BUDGET_MS,
        logger,
      });
    } catch {
      await db.disconnect();
      throw Error('Runtime startup failed');
    }
  }
  const app = appFactory({ config, db, logger, staticDir, runtime });
  const server = app.listen(config.PORT, config.HOST, () => {
    // The shared request logger excludes runtime fields. Allow only these startup fields.
    if (!['debug', 'info'].includes(config.LOG_LEVEL)) return;
    loggerStream.write(JSON.stringify({
      time: new Date().toISOString(), level: 'info', message: 'listening',
      component: 'server', event: 'listening', port: config.PORT,
      host: /^[a-zA-Z0-9.:-]+$/.test(config.HOST) ? config.HOST : 'redacted',
      nodeEnv: config.NODE_ENV, nodeVersion: process.version,
    }) + '\n');
  });

  function fatal(event) {
    logger.error(event, { component: 'server', event });
    processLike.exit(1);
  }
  server.on('error', () => fatal('listen_failed'));
  async function connect() {
    try {
      await db.connect();
    } catch {
      logger.error('connect_failed', { component: 'db', event: 'connect_failed' });
    }
  }
  if (!runtime) void connect();

  async function closeWithinLimit(component, close) {
    let timer;
    try {
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(reject, shutdownTimeoutMs);
      });
      await Promise.race([close(), deadline]);
    } catch {
      logger.error('close_failed', { component, event: 'close_failed' });
      return false;
    } finally {
      clearTimeout(timer);
    }
    return true;
  }

  async function stop(signal) {
    const reason = ['SIGTERM', 'SIGINT'].includes(signal) ? signal : 'manual';
    logger.info(`shutdown: ${reason}`, { component: 'server', event: 'shutdown' });
    const drained = await closeWithinLimit('http', () => new Promise((resolve, reject) => {
      server.close(err => err ? reject(err) : resolve());
    }));
    if (!drained) server.closeAllConnections?.();
    const stopped = !runtime || await closeWithinLimit('server', runtime.stop);
    const disconnected = await closeWithinLimit('db', () => db.disconnect());
    if (!drained || !stopped || !disconnected) processLike.exitCode = 1;
  }
  let stopping;
  function shutdown(signal) {
    return stopping ??= stop(signal);
  }
  if (registerSignals) {
    for (const signal of ['SIGTERM', 'SIGINT']) {
      processLike.on(signal, async () => {
        await shutdown(signal);
        if (processLike.exitCode === 1) processLike.exit(1);
      });
    }
    processLike.on('unhandledRejection', () => fatal('unhandled_rejection'));
    processLike.on('uncaughtException', () => fatal('uncaught_exception'));
  }
  return { server, shutdown };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  startServer().catch(error => {
    console.error(error?.message?.startsWith('Invalid configuration:\n')
      ? error.message : 'Server startup failed');
    process.exitCode = 1;
  });
}
