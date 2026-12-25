import express from 'express';
import { z } from 'zod';

const takeoverSchema = z.strictObject({
  operatorMessage: z.string().trim().min(1).max(1000).optional(),
});

export function createOpsRouter({ browserSecurity, runtime } = {}) {
  const router = express.Router();
  router.use(express.json({ limit: '16kb', strict: true }));

  router.use((req, res, next) => {
    if (!req.session?.authenticated) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
    }
    next();
  });

  router.get('/overview', async (_req, res, next) => {
    try {
      const overview = runtime?.ops?.overview ? await runtime.ops.overview() : {
        activeConversations: 0,
        pendingActions: 0,
        verifiedActions: 0,
        demoPoolAvailable: 0,
      };
      res.status(200).json(overview);
    } catch (err) {
      next(err);
    }
  });

  router.get('/conversations', async (_req, res, next) => {
    try {
      const items = runtime?.ops?.listConversations ? await runtime.ops.listConversations() : [];
      res.status(200).json({ conversations: items });
    } catch (err) {
      next(err);
    }
  });

  router.post('/conversations/:id/takeover', browserSecurity.csrfProtection, async (req, res, next) => {
    try {
      const parsed = takeoverSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Invalid request' } });
      }
      if (!runtime?.ops?.takeover) {
        return res.status(503).json({ error: { code: 'OPS_UNAVAILABLE', message: 'Operations unavailable' } });
      }
      const result = await runtime.ops.takeover(req.params.id, parsed.data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
