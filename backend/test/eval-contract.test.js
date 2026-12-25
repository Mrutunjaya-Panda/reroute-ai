import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/index.js';

function makeApp({ enabled = true, runtime } = {}) {
  const config = loadConfig({
    MONGODB_URI: 'mongodb://127.0.0.1:27017/reroute_test',
    EVAL_ROUTES_ENABLED: enabled ? 'true' : 'false',
  });
  const db = { checkReadiness: async () => true };
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return createApp({ config, db, logger, runtime });
}

describe('routes/eval contract', () => {
  it('returns 404 when EVAL_ROUTES_ENABLED is false', async () => {
    const app = makeApp({ enabled: false });
    const res = await request(app).post('/api/eval/conversations').send({ awb: 'A1', tms_api_key: 'K1' });
    expect(res.status).toBe(404);
  });

  it('validates init and message contracts without cookies/sessions', async () => {
    const convId = randomUUID();
    const runtime = {
      conversation: {
        start: vi.fn(async () => ({ conversation_id: convId, messages: ['Hello'] })),
        message: vi.fn(async () => ({ messages: ['Confirmed'] })),
      },
    };
    const app = makeApp({ enabled: true, runtime });

    const initRes = await request(app)
      .post('/api/eval/conversations')
      .send({ awb: 'SYNTH-1', tms_api_key: 'SYNTH-KEY' });
    expect(initRes.status).toBe(200);
    expect(initRes.body).toEqual({ conversation_id: convId, messages: [{ text: 'Hello' }] });
    expect(initRes.headers['set-cookie']).toBeUndefined();

    const msgRes = await request(app)
      .post(`/api/eval/conversations/${convId}/messages`)
      .send({ text: 'YES' });
    expect(msgRes.status).toBe(200);
    expect(msgRes.body).toEqual({ messages: [{ text: 'Confirmed' }] });

    const badInit = await request(app)
      .post('/api/eval/conversations')
      .send({ awb: 'SYNTH-1', tms_api_key: 'SYNTH-KEY', extra: 'nope' });
    expect(badInit.status).toBe(400);
    expect(badInit.body.error.code).toBe('INVALID_REQUEST');
  });

  it('maps runtime error codes to sanitized HTTP statuses without leaking secrets', async () => {
    const convId = randomUUID();
    const runtime = {
      conversation: {
        start: vi.fn().mockRejectedValueOnce(Object.assign(new Error('bad key'), { code: 'EVAL_AUTH_FAILED' })),
        message: vi.fn().mockRejectedValueOnce(Object.assign(new Error('timeout'), { code: 'EVAL_DEADLINE_EXCEEDED' })),
      },
    };
    const app = makeApp({ enabled: true, runtime });

    const authErr = await request(app)
      .post('/api/eval/conversations')
      .send({ awb: 'SYNTH-1', tms_api_key: 'SECRET-KEY' });
    expect(authErr.status).toBe(401);
    expect(authErr.body).toEqual({ error: { code: 'EVAL_AUTH_FAILED', message: 'Evaluator authentication failed' } });

    const timeoutErr = await request(app)
      .post(`/api/eval/conversations/${convId}/messages`)
      .send({ text: 'YES' });
    expect(timeoutErr.status).toBe(504);
    expect(timeoutErr.body).toEqual({ error: { code: 'EVAL_DEADLINE_EXCEEDED', message: 'Evaluator deadline exceeded' } });
  });
});
