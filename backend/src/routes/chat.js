import express from 'express';
import { randomBytes } from 'node:crypto';
import { hashOwner } from '../security/browser.js';
import { startSchema, messageSchema, syntheticDraft } from '../browser/input.js';
import { customerView } from '../browser/projections.js';

export function createChatRouter({ browserSecurity, runtime }) {
  const router = express.Router();
  router.use(express.json({ limit: '8kb' }));
  const reject = res => res.status(400).json({ error: { code: 'INVALID_REQUEST' } });
  router.use((req, res, next) => Object.keys(req.query).length ? reject(res) : next());
  router.get('/session', (req, res) => res.json({ csrfToken: browserSecurity.generateToken(req),
    conversationId: req.session.alias ?? null }));

  function handle(operation) {
    return async (req, res) => {
      const { conversationId, alias } = req.session;
      const ownerHash = hashOwner(req.sessionID);
      const args = { ownerHash, ipHash: hashOwner(req.ip), conversationId: conversationId ?? null };
      const requestId = req.body?.requestId;
      if (requestId !== undefined) {
        if (typeof requestId !== 'string' || !/^[\w-]{8,80}$/.test(requestId)) return reject(res);
        args.requestId = requestId;
        delete req.body.requestId;
      }
      if (operation === 'start') {
        const parsed = startSchema.safeParse(req.body);
        if (!parsed.success) return reject(res);
        Object.assign(args, parsed.data);
      } else {
        if (!conversationId || !alias) return res.status(404).json({ error: { code: 'NOT_FOUND' } });
        if (operation === 'message') {
          const parsed = messageSchema.safeParse(req.body);
          if (!parsed.success) return reject(res);
          args.text = parsed.data.text;
          args.addressDraft = syntheticDraft(parsed.data.addressAlias);
        }
      }
      if (!runtime?.chat?.[operation]) return res.status(503).json({ error: { code: 'CHAT_UNAVAILABLE' } });
      const row = await runtime.chat[operation](args);
      if (row?.limited) return res.status(429).json({ error: { code: 'RATE_LIMITED' } });
      if (!row && operation === 'start') return res.status(409).json({ error: { code: 'POOL_UNAVAILABLE' } });
      if (!row || row.ownerHash !== ownerHash || typeof row.conversationId !== 'string' || !row.conversationId ||
          (operation !== 'start' && row.conversationId !== conversationId)) {
        return res.status(404).json({ error: { code: 'NOT_FOUND' } });
      }
      if (operation === 'start' && (!alias || conversationId !== row.conversationId)) {
        req.session.conversationId = row.conversationId;
        req.session.alias = randomBytes(32).toString('base64url');
      }
      res.json({ ...customerView(row, req.session.alias), ...(Number.isSafeInteger(row.revision) && {
        revision: row.revision, status: ['VERIFIED', 'FAILED', 'PENDING', 'UNCERTAIN'].includes(row.status) ? row.status : null,
      }) });
    };
  }
  router.post('/start', handle('start'));
  router.post('/messages', handle('message'));
  router.get('/messages', handle('history'));
  return router;
}
