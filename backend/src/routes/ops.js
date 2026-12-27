import express from 'express';
import { z } from 'zod';
import { reasons, browserText } from '../browser/input.js';
import { hashOwner } from '../security/browser.js';
import { report } from '../browser/report.js';
import { SUPPORTED_LANGUAGES } from '../conversation/language.js';

const filters = z.strictObject({ reason: z.enum(reasons).optional(), language: z.enum(SUPPORTED_LANGUAGES).optional(),
  page: z.coerce.number().int().min(1).max(150).default(1), inbox: z.literal('true').transform(() => true).optional(),
  status: z.enum(['WAITING','AUTOMATED','HUMAN','STOPPED','VERIFIED','UNCERTAIN','FAILED','PENDING','REQUIRES_HUMAN',
    'SUBMITTED','ACKNOWLEDGED','RETRY','RESOLVED']).optional() });
const fail = (res, status, code) => res.status(status).json({ error: { code } });

// Mounted only after the role-specific runtime has bound its tenant facade.
export function createOpsRouter() {
  const router = express.Router();
  router.use(express.json({ limit: '8kb' }));
  router.get(['/queue','/conversations'], async (req,res) => {
    const parsed = filters.safeParse(req.query);
    if (!parsed.success) return fail(res,400,'INVALID_REQUEST');
    res.json(await res.locals.services.queue({ ...parsed.data, ...(req.path === '/conversations' && { inbox: true }) }));
  });
  router.get('/health', async (_req,res) => res.json(await res.locals.services.health()));
  router.get('/metrics', async (req,res) => {
    const query = z.strictObject({ from:z.iso.date().optional(), to:z.iso.date().optional() }).safeParse(req.query);
    const result = query.success && await res.locals.services.metrics(query.data);
    if (!result) return fail(res,400,'INVALID_WINDOW');
    res.json(result);
  });
  router.get('/evaluation', async (_req,res) => {
    const aggregate = await report();
    if (!aggregate) return fail(res,503,'REPORT_UNAVAILABLE');
    res.json(aggregate);
  });
  function handle(method) {
    return async (req,res) => {
      const { services } = res.locals;
      const key = req.params.key;
      const operatorId = hashOwner(req.sessionID);
      const row = await services.view(key, operatorId);
      if (!row) return fail(res,404,'NOT_FOUND');
      if (!method) return res.json(row);
      const parsed = (method === 'reply' ? z.strictObject({ text: browserText, requestId: z.string().regex(/^[\w-]{8,80}$/) })
        : z.strictObject({})).safeParse(req.body);
      if (!parsed.success) return fail(res,400,'INVALID_REQUEST');
      if (row.stopped || (!row.mine && (row.assigned || method === 'reply'))) return fail(res,409,'OWNER_CONFLICT');
      const id = await services.resolve(key);
      if (!id) return fail(res,404,'NOT_FOUND');
      try { await services[method](id, { ...parsed.data, operatorId }); }
      catch (err) {
        if (['Owner conflict','Publication fenced'].includes(err.message)) return fail(res,409,'OWNER_CONFLICT');
        throw err;
      }
      const fresh = await services.view(key, operatorId);
      if (!fresh?.mine) return fail(res,409,'OWNER_CONFLICT');
      res.json(fresh);
    };
  }
  router.get('/conversations/:key', handle());
  router.post('/conversations/:key/takeover', handle('takeover'));
  router.post('/conversations/:key/reply', handle('reply'));
  router.get('/overview', async (_req, res) => {
    const { services } = res.locals;
    if (services.queue) return res.json(await services.queue({ page: 1 }));
    if (!services.overview) return res.status(503).json({ error: { code: 'OPS_UNAVAILABLE' } });
    res.json(await services.overview());
  });
  return router;
}
