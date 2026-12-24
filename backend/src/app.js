import express from 'express';
import helmet from 'helmet';
import { createErrorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { createRequestLogger } from './middleware/requestLogger.js';
import { createHealthRouter } from './routes/health.js';

export function createApp({ config, db, logger, staticDir } = {}) {
  if (!Number.isInteger(config?.TRUST_PROXY_HOPS) || !(config.MONGODB_SERVER_SELECTION_TIMEOUT_MS > 0)) {
    throw new TypeError('Validated config is required');
  }
  if (typeof db?.checkReadiness !== 'function') throw new TypeError('db.checkReadiness is required');
  if (!['info', 'warn', 'error'].every(level => typeof logger?.[level] === 'function')) {
    throw new TypeError('logger with info, warn and error methods is required');
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.use(helmet());
  app.use(createRequestLogger({ logger }));
  app.use(createHealthRouter({ config, db, logger }));
  // Production staticDir middleware belongs here in Plan 1.5.
  app.use(notFound);
  app.use(createErrorHandler({ logger }));
  return app;
}
