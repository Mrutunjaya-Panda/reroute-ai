import express from 'express';
import helmet from 'helmet';
import { createErrorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { createRequestLogger } from './middleware/requestLogger.js';
import { createHealthRouter } from './routes/health.js';
import { createEvalRouter } from './routes/eval.js';
import { createBrowserSecurity } from './security/browser.js';
import { createSessionRouter } from './routes/session.js';
import { createChatRouter } from './routes/chat.js';
import { createOpsRouter } from './routes/ops.js';
import { createLabRouter } from './routes/lab.js';

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDist = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

export function createApp({ config, db, logger, staticDir = frontendDist, runtime } = {}) {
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
  if (config.EVAL_ROUTES_ENABLED) {
    app.use('/api/eval', createEvalRouter({ runtime }));
  }
  const browserSecurity = createBrowserSecurity({
    browserConfig: config.browser,
    isProduction: config.NODE_ENV === 'production',
  });
  app.use('/api/chat', browserSecurity.chatSession, createChatRouter({ browserSecurity, runtime }));
  app.use(
    '/api/ops',
    browserSecurity.opsSession,
    browserSecurity.enforceAbsoluteExpiry,
    createSessionRouter({ browserSecurity, browserConfig: config.browser }),
    createLabRouter(),
    createOpsRouter({ browserSecurity, runtime })
  );
  if (config.NODE_ENV === 'production') {
    const index = resolve(staticDir, 'index.html');
    app.use(express.static(staticDir, { redirect: false }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (/^\/(api|health|ready|assets)(\/|$)/i.test(req.path)) return next();
      if (/\.[^/]*\/?$/.test(req.path)) return next();

      const accept = req.get('Accept') ?? '';
      if (!/(?:^|,)\s*text\/html\s*(?:;|,|$)/i.test(accept) || !req.accepts('html')) return next();
      res.sendFile(index, err => {
        if (err) next(err);
      });
    });
  }
  app.use(notFound);
  app.use(createErrorHandler({ logger }));
  return app;
}
