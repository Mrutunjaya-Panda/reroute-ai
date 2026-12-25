import request from 'supertest';
import { randomBytes, randomUUID } from 'node:crypto';
import { it, expect, vi } from 'vitest';
import { withMongo } from './support/mongo.js';
import { createApp } from '../src/app.js';
import { loadBrowserConfig } from '../src/config/browser.js';
import { hashPassword } from '../src/security/browser.js';

it('scopes aliases to the owner and blocks unsafe turns before dispatch without touching evaluator cookies', () => withMongo(async connection => {
  const browser = loadBrowserConfig({ BROWSER_AUTH_ENABLED: 'true', BROWSER_SESSION_SECRET: randomBytes(32).toString('hex'),
    DEMO_OPERATOR_USER: 'demo', DEMO_OPERATOR_PASS_HASH: hashPassword('sample'), PRIVATE_OPERATOR_USER: 'private',
    PRIVATE_OPERATOR_PASS_HASH: hashPassword('second'), PRIVATE_TENANT_ACL: 'one' });
  const data = { conversationId: randomUUID(), nested: { token: 'CANARY' }, messages: [{ role: 'assistant', text: 'CANARY' }] };
  const chat = { start: ({ ownerHash }) => ({ ...data, ownerHash }), message: vi.fn(({ ownerHash }) => ({ ...data, ownerHash })),
    history: () => ({ ...data, ownerHash: 'foreign' }) };
  const app = createApp({ config: { browser, TRUST_PROXY_HOPS: 0, EVAL_ROUTES_ENABLED: true, MONGODB_SERVER_SELECTION_TIMEOUT_MS: 1000 },
    db: { checkReadiness() {} }, logger: { info() {}, warn() {}, error() {} }, connection,
    runtime: { chat, conversation: { start: async () => ({ conversation_id: randomUUID(), messages: ['Hello'] }) } } });
  const agent = request.agent(app);
  const session = await agent.get('/api/chat/session').expect(200);
  const send = (path, body) => agent.post('/api/chat/' + path).set('Host', 'example.test').set('Origin', 'http://example.test')
    .set('X-CSRF-Token', session.body.csrfToken).send(body);
  const first = await send('start', {}).expect(200);
  expect(first.body.conversationId).not.toBe(data.conversationId);
  expect(first.text).not.toMatch(/CANARY|ownerHash|nested/);
  for (const body of [{ text: 'yes', serviceabilityEvidence: {} }, { text: 'yes', addressDraft: {} },
    { text: 'yes', conversationId: 'foreign' }, { text: '123456' }]) await send('messages', body).expect(400);
  expect(chat.message).not.toHaveBeenCalled();
  await send('messages', { text: 'STOP' }).expect(200);
  expect(chat.message).toHaveBeenCalledTimes(1);
  await agent.get('/api/chat/messages').expect(404);
  await request(app).get('/api/chat/messages?conversationId=' + first.body.conversationId).expect(400);
  const result = await agent.post('/api/eval/conversations').send({ awb: 'SYNTH-1', tms_api_key: 'SYNTH-KEY' }).expect(200);
  expect(result.headers['set-cookie']).toBeUndefined();
}));
