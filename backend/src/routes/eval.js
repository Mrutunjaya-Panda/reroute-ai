import express from 'express';
import { z } from 'zod';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const initSchema = z.strictObject({
  awb: z.string().trim().min(1).max(128),
  tms_api_key: z.string().trim().min(1).max(256),
  idempotency_key: z.string().trim().min(1).max(160).optional(),
});

const messageSchema = z.strictObject({
  text: z.string().trim().min(1).max(2000),
  idempotency_key: z.string().trim().min(1).max(160).optional(),
});

const RUNTIME_ERROR_MAP = new Map([
  ['INVALID_REQUEST', { status: 400, code: 'INVALID_REQUEST', message: 'Invalid request' }],
  ['EVAL_AUTH_FAILED', { status: 401, code: 'EVAL_AUTH_FAILED', message: 'Evaluator authentication failed' }],
  ['NOT_FOUND', { status: 404, code: 'NOT_FOUND', message: 'Not found' }],
  ['EVAL_WRITE_UNRESOLVED', { status: 503, code: 'EVAL_WRITE_UNRESOLVED', message: 'Required write unresolved' }],
  ['EVAL_UNAVAILABLE', { status: 503, code: 'EVAL_UNAVAILABLE', message: 'Evaluator unavailable' }],
  ['EVAL_DEADLINE_EXCEEDED', { status: 504, code: 'EVAL_DEADLINE_EXCEEDED', message: 'Evaluator deadline exceeded' }],
]);

function publicError(entry) {
  return Object.assign(new Error(entry.message), { ...entry, expose: true });
}

function mapRuntimeError(err) {
  const mapped = RUNTIME_ERROR_MAP.get(err?.code);
  return mapped ? publicError(mapped) : err;
}

export function createEvalRouter({ runtime } = {}) {
  const router = express.Router();
  router.use(express.json({ limit: '16kb', strict: true, type: 'application/json' }));

  router.use((err, _req, _res, next) => {
    if (err?.type === 'entity.too.large') {
      return next(publicError({ status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Payload too large' }));
    }
    if (err instanceof SyntaxError || err?.type === 'entity.parse.failed' || err?.type === 'charset.unsupported') {
      return next(publicError(RUNTIME_ERROR_MAP.get('INVALID_REQUEST')));
    }
    return next(err);
  });

  router.post('/conversations', async (req, res, next) => {
    try {
      const parsed = initSchema.safeParse(req.body);
      if (!parsed.success) throw publicError(RUNTIME_ERROR_MAP.get('INVALID_REQUEST'));
      if (!runtime?.conversation?.start) throw publicError(RUNTIME_ERROR_MAP.get('EVAL_UNAVAILABLE'));

      const result = await runtime.conversation.start({
        awb: parsed.data.awb,
        tmsApiKey: parsed.data.tms_api_key,
        idempotencyKey: parsed.data.idempotency_key,
      });

      res.status(200).json({
        conversation_id: result.conversation_id,
        messages: (result.messages ?? []).map((text) => ({ text })),
      });
    } catch (err) {
      next(mapRuntimeError(err));
    }
  });

  router.post('/conversations/:id/messages', async (req, res, next) => {
    try {
      if (!UUID_RE.test(req.params.id ?? '')) {
        throw publicError(RUNTIME_ERROR_MAP.get('INVALID_REQUEST'));
      }
      const parsed = messageSchema.safeParse(req.body);
      if (!parsed.success) throw publicError(RUNTIME_ERROR_MAP.get('INVALID_REQUEST'));
      if (!runtime?.conversation?.message) throw publicError(RUNTIME_ERROR_MAP.get('EVAL_UNAVAILABLE'));

      const result = await runtime.conversation.message({
        conversationId: req.params.id,
        text: parsed.data.text,
        idempotencyKey: parsed.data.idempotency_key,
      });

      res.status(200).json({
        messages: (result.messages ?? []).map((text) => ({ text })),
      });
    } catch (err) {
      next(mapRuntimeError(err));
    }
  });

  return router;
}
