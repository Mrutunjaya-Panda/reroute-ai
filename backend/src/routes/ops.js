import express from 'express';

// Mounted only after the role-specific runtime has bound its tenant facade.
export function createOpsRouter() {
  const router = express.Router();
  router.get('/overview', async (_req, res) => {
    const { services } = res.locals;
    if (!services.overview) return res.status(503).json({ error: { code: 'OPS_UNAVAILABLE' } });
    res.json(await services.overview());
  });
  return router;
}
