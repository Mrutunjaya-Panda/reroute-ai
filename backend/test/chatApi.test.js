import { randomBytes, randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import request from 'supertest';
import { createRuntime } from '../src/runtime.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/index.js';
import { hashPassword } from '../src/security/browser.js';
import { reasons } from '../src/browser/input.js';
import { withMongo } from './support/mongo.js';
import { event, lookup, shipment } from './support/tms.js';

const config = loadConfig({ MONGODB_URI: 'mongodb://localhost/test', TMS_ENABLED: 'true', TMS_DEMO_ENABLED: 'true',
  TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'), TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64'),
  DEMO_TMS_API_KEY: 'synthetic', BROWSER_AUTH_ENABLED: 'true', BROWSER_SESSION_SECRET: randomBytes(32).toString('hex'),
  DEMO_OPERATOR_USER: 'demo', DEMO_OPERATOR_PASS_HASH: hashPassword('sample'), PRIVATE_OPERATOR_USER: 'private',
  PRIVATE_OPERATOR_PASS_HASH: hashPassword('second'), PRIVATE_TENANT_ACL: 'one' });

async function setup(connection, lost = false) {
  const data = reasons.map((reason_code, i) => ({ ...event, awb: `DEMO${i}`, ndr_id: `N${i}`, reason_code }));
  const posts = [];
  let at = Date.now();
  const fetchImpl = async (url, { method, headers, body }) => {
    if (headers.Authorization !== 'Bearer synthetic') throw Error('Wrong key');
    const row = data.find(d => url.includes(d.awb));
    if (!row) return Response.json({ data, total: 5, page: 1, per_page: 50, next_page: null });
    if (url.includes('?awb=')) return Response.json({ ...lookup, data: [{ ...row, status: 'open' }] });
    if (method === 'POST') {
      posts.push({ awb: row.awb, ...JSON.parse(body) });
      if (lost) throw Error('lost response');
    }
    const effect = posts.find(p => p.awb === row.awb);
    const state = { ...shipment, awb: row.awb, payment_link: null };
    if (effect && !lost) Object.assign(state, { status: 'REATTEMPT_SCHEDULED', next_attempt: { date: effect.date, slot: effect.slot },
      timeline: [...shipment.timeline, { at: '2026-12-25T10:00:00Z', event: 'REATTEMPT_SCHEDULED', detail: '' }] });
    return Response.json(state);
  };
  const runtime = await createRuntime({ connection, config: config.tms, browser: config.browser, bootstrapDemo: true,
    autoDrain: false, fetchImpl, now: () => at });
  await runtime.tick();
  return { runtime, posts, advance: ms => { at += ms; } };
}

it('syncs five reasons; denies cross-owner, stale generation, evaluator access and runs both silence jobs', () => withMongo(async c => {
  const { runtime, advance } = await setup(c);
  const args = { ownerHash: 'owner', ipHash: 'ip' };
  let current;
  for (const reasonCode of reasons) {
    const previous = current;
    current = await runtime.chat.start({ ...args, reasonCode, startOver: !!previous, conversationId: previous?.conversationId });
    expect(current.reason).toBe(reasonCode);
    if (previous) expect(await runtime.chat.history({ ...args, conversationId: previous.conversationId })).toBeNull();
  }
  const conversationId = current.conversationId;
  expect(await runtime.chat.history({ ownerHash: 'other', conversationId })).toBeNull();
  await expect(runtime.conversation.message({ conversationId, text: 'hello' })).rejects.toThrow();
  await expect(runtime.evaluator('synthetic', 'DEMO0')).rejects.toThrow();
  expect(await runtime.chat.start({ ...args, startOver: true, conversationId })).toEqual({ limited: true });
  advance(600001);
  await runtime.tick();
  expect((await runtime.chat.history({ ...args, conversationId })).messages).toHaveLength(2);
  advance(600001);
  await runtime.tick();
  expect((await runtime.chat.history({ ...args, conversationId })).takeover).toBe(true);
  await runtime.stop();
}), 15000);

it.each([false, true])('HTTP duplicate confirmation issues one write, lost=%s', lost => withMongo(async connection => {
  const { runtime, posts } = await setup(connection, lost);
  const app = createApp({ config, runtime, connection, db: { checkReadiness() {} }, logger: { info() {}, warn() {}, error() {} } });
  const agent = request.agent(app);
  const session = await agent.get('/api/chat/session').expect(200);
  const send = (path, body) => agent.post(`/api/chat/${path}`).set('Host', 'example.test').set('Origin', 'http://example.test')
    .set('X-CSRF-Token', session.body.csrfToken).send(body);
  await send('start', { reasonCode: reasons[0] }).expect(200);
  await send('start', { startOver: true, reasonCode: reasons[0] }).expect(409);
  const tomorrowSunday = new Date(Date.now() + 19800000).getUTCDay() === 6;
  const capture = await send('messages', { text: tomorrowSunday ? 'today morning' : 'tomorrow morning' }).expect(200);
  expect(capture.body.confirmation).toBeTruthy();
  const confirm = { text: 'yes', requestId: randomUUID() };
  const result = await send('messages', confirm).expect(200);
  expect(result.body.status).toBe(lost ? 'UNCERTAIN' : 'VERIFIED');
  const retry = await send('messages', confirm).expect(200);
  expect(retry.body.messages).toEqual(result.body.messages);
  expect(posts).toHaveLength(1);
  expect(await connection.db.collection('tmsBudgets').countDocuments()).toBe(1);
  await runtime.stop();
}), 15000);
