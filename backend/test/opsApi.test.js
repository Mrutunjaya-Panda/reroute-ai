import { it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { withMongo } from './support/mongo.js';
import { setup, config } from './support/browser.js';

it('only the authenticated owner can send, one revision per reply', () => withMongo(async connection => {
  const { runtime } = await setup(connection);
  const app = createApp({ config, runtime, connection, db: { checkReadiness() {} }, logger: { info() {}, warn() {}, error() {} } });
  const args = { ownerHash:'sample',ipHash:'ip',reasonCode:'ADDRESS_ISSUE' };
  const { conversationId } = await runtime.chat.start(args);
  const agent = request.agent(app);
  const path = '/api/ops/conversations';
  for (const route of ['queue','conversations','health','metrics','evaluation']) await agent.get('/api/ops/'+route).expect(401);
  let session = await agent.get('/api/ops/session').expect(200);
  const send = (url,body) => agent.post(url).set('Host','example.test').set('Origin','http://example.test')
    .set('X-CSRF-Token',session.body.csrfToken).send(body);
  session = await send('/api/ops/login',{username:'demo',password:'sample'}).expect(200);
  const list = await agent.get(path).expect(200);
  expect((await agent.get('/api/ops/metrics').expect(200)).body.sample).toBe(5);
  await agent.get('/api/ops/metrics?from=invalid').expect(400);
  expect((await agent.get('/api/ops/evaluation').expect(200)).body.publicDeterministic.totalTurns).toBeGreaterThan(3);
  expect(list.text).not.toContain(conversationId);
  expect(list.body.total).toBe(1);
  await agent.get(path+'?page=0').expect(400);
  await agent.get(path+'/foreign').expect(404);
  const url = path+'/'+list.body.items[0].key;
  const msg = { text:'I can help',requestId:'synthetic' };
  await send(url+'/reply',msg).expect(409);
  const claim = await send(url+'/takeover',{}).expect(200);
  await send(url+'/reply',msg).expect(200);
  await send(url+'/reply',msg).expect(200);
  const after = await runtime.chat.history({ ...args, conversationId });
  expect(after.revision).toBe(claim.body.revision+1);
  expect(after.messages.filter(m=>m.text===msg.text)).toHaveLength(1);
  await runtime.stop();
}),15000);
