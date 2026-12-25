import express from 'express';
import { z } from 'zod';
import { hashOwner } from '../security/browser.js';

const startSchema = z.strictObject({
  reasonCode: z.enum([
    'CUSTOMER_NOT_REACHABLE',
    'ADDRESS_ISSUE',
    'FUTURE_DELIVERY_REQUESTED',
    'CUSTOMER_REFUSED',
    'COD_NOT_READY',
  ]).optional(),
  startOver: z.boolean().optional(),
});

const messageSchema = z.strictObject({
  text: z.string().trim().min(1).max(2000),
  addressDraft: z.record(z.string(), z.unknown()).optional(),
  serviceabilityEvidence: z.record(z.string(), z.unknown()).optional(),
});

export function createChatRouter({ browserSecurity, runtime } = {}) {
  const router = express.Router();
  router.use(express.json({ limit: '16kb', strict: true }));

  router.get('/session', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.status(200).json({
      csrfToken: browserSecurity.generateToken(req),
      conversationId: req.session?.conversationId ?? null,
    });
  });

  router.post('/start', browserSecurity.csrfProtection, async (req, res, next) => {
    try {
      const parsed = startSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Invalid request' } });
      }
      if (!runtime?.chat?.start) {
        return res.status(503).json({ error: { code: 'CHAT_UNAVAILABLE', message: 'Chat unavailable' } });
      }
      const ownerHash = hashOwner(req.sessionID);
      const result = await runtime.chat.start({
        ownerHash,
        conversationId: parsed.data.startOver ? null : (req.session.conversationId ?? null),
        reasonCode: parsed.data.reasonCode,
      });
      req.session.conversationId = result.conversationId;
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/messages', browserSecurity.csrfProtection, async (req, res, next) => {
    try {
      const parsed = messageSchema.safeParse(req.body);
      if (!parsed.success || !req.session?.conversationId) {
        return res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Invalid request' } });
      }
      if (!runtime?.chat?.message) {
        return res.status(503).json({ error: { code: 'CHAT_UNAVAILABLE', message: 'Chat unavailable' } });
      }
      const result = await runtime.chat.message({
        conversationId: req.session.conversationId,
        text: parsed.data.text,
        addressDraft: parsed.data.addressDraft,
        serviceabilityEvidence: parsed.data.serviceabilityEvidence,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/messages', async (req, res, next) => {
    try {
      if (!req.session?.conversationId || !runtime?.chat?.history) {
        return res.status(200).json({ conversationId: null, messages: [] });
      }
      const messages = await runtime.chat.history(req.session.conversationId);
      res.status(200).json({ conversationId: req.session.conversationId, messages });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
