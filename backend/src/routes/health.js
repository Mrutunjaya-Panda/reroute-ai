import { Router } from 'express';

export function createHealthRouter({ config, db, logger }) {
  const router = Router();
  router.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

  router.get('/ready', async (req, res) => {
    let timer;
    const timeout = new Promise(resolve => {
      timer = setTimeout(resolve, config.MONGODB_SERVER_SELECTION_TIMEOUT_MS, false);
    });
    let ready;
    try {
      ready = await Promise.race([db.checkReadiness(), timeout]);
    } catch {
      ready = false;
    } finally {
      clearTimeout(timer);
    }
    if (ready === true) return res.status(200).json({ status: 'ready' });
    logger.warn('readiness_failed', { component: 'http', event: 'readiness_failed' });
    return res.status(503).json({ error: { code: 'NOT_READY', message: 'Service is not ready' } });
  });
  return router;
}
