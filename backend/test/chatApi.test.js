import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { reasons } from '../src/browser/input.js';
import { withMongo } from './support/mongo.js';
import { config, setup } from './support/browser.js';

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
