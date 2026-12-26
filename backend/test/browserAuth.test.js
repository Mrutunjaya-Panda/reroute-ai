import { expect, it } from 'vitest';
import request from 'supertest';
import { randomBytes } from 'node:crypto';
import { withMongo } from './support/mongo.js';
import { createApp } from '../src/app.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { loadBrowserConfig } from '../src/config/browser.js';
import { hashPassword } from '../src/security/browser.js';

const env = { BROWSER_AUTH_ENABLED: 'true', BROWSER_SESSION_SECRET: randomBytes(32).toString('hex'),
  DEMO_OPERATOR_USER: 'demo', DEMO_OPERATOR_PASS_HASH: hashPassword('sample'), PRIVATE_OPERATOR_USER: 'private',
  PRIVATE_OPERATOR_PASS_HASH: hashPassword('second'), PRIVATE_TENANT_ACL: 'one,two' };
const config = { TRUST_PROXY_HOPS: 1, MONGODB_SERVER_SELECTION_TIMEOUT_MS: 1000, NODE_ENV: 'production' };
const deps = { db: { checkReadiness() {} }, logger: { info() {}, warn() {}, error() {} } };
const headers = { Host: 'example.test', 'X-Forwarded-Proto': 'https', Origin: 'https://example.test' };
const get = (app, path, cookie = '') => request(app).get('/api/' + path).set(headers).set('Cookie', cookie);
const cookie = response => response.headers['set-cookie'][0].split(';')[0];
const post = (app, session, path, body, extra = {}) => request(app).post('/api/ops/' + path).set(headers)
  .set('Cookie', cookie(session)).set('X-CSRF-Token', session.body.csrfToken).set(extra).send(body);

it('rejects invalid enabled settings without echo and disables both namespaces by default', async () => {
  for (const change of [{ PRIVATE_TENANT_ACL: '' }, { DEMO_OPERATOR_PASS_HASH: 'bad' }, { DEMO_OPERATOR_USER: 'PRIVATE' },
    { TMS_ENCRYPTION_KEY: env.BROWSER_SESSION_SECRET }, { CHAT_RATE_LIMIT: '0' }, { DEMO_POOL_SIZE: '10000' }]) {
    expect(() => loadBrowserConfig({ ...env, ...change })).toThrow('Invalid browser configuration');
  }
  for (const path of ['ops/evaluation', 'chat/session']) await get(createApp({ ...deps, config }), path).expect(404);
});

it('disables private login and revokes existing private sessions without a private profile', () => withMongo(async (a,b) => {
  const demoOnly = { ...env, PRIVATE_OPERATOR_USER: undefined, PRIVATE_OPERATOR_PASS_HASH: undefined, PRIVATE_TENANT_ACL: undefined };
  for (const key of ['PRIVATE_OPERATOR_USER','PRIVATE_OPERATOR_PASS_HASH','PRIVATE_TENANT_ACL']) {
    expect(() => loadBrowserConfig({ ...demoOnly, [key]: env[key] })).toThrow('Invalid browser configuration');
  }
  const make = (connection, settings) => createApp({ ...deps, connection,
    config: { ...config, browser: loadBrowserConfig(settings) }, runtime: { demoTenantId: 'public' } });
  const before = make(a, env), after = make(b, demoOnly);
  const priv = { username: 'private', password: 'second' };
  const old = await post(before, await get(before, 'ops/session'), 'login', priv).expect(200);
  await get(after, 'ops/overview', cookie(old)).expect(401);
  const anon = await get(after, 'ops/session');
  await post(after, anon, 'login', priv).expect(401);
  const demo = await post(after, anon, 'login', { username: 'demo', password: 'sample' }).expect(200);
  expect(demo.body.role).toBe('DEMO_OPERATOR');
  await post(after, demo, 'tenant', { tenant: old.body.tenant }).expect(403);
}));

it('binds both profiles, rotates cookies and rejects expired, forged and cross-session mutations on two apps', () => withMongo(async (a,b) => {
  let time = Date.now();
  const scope = createScopeBoundary({ authenticate: req => req.browserPrincipal, demoTenantId: 'public' });
  const bind = role => () => [scope.authentication, scope.authorize('operator', role, [role]), scope.bindTenant,
    (_req, res, next) => {
      res.locals.services = { overview: () => ({ selected: scope.tenantFor(res.locals.scope, 'operator', role) === 'two' }) };
      next();
    }];
  const apps = [a,b].map(connection => createApp({ ...deps, connection, now: () => time,
    config: { ...config, browser: loadBrowserConfig(env) }, runtime: { demoTenantId: 'public',
      demoMiddleware: bind('DEMO_OPERATOR'), consoleMiddleware: bind('PRIVATE_OPERATOR') } }));
  const [x,y] = apps;
  await get(x, 'ops/evaluation').expect(401);
  const chat = await get(x, 'chat/session').expect(200);
  const anon = await get(x, 'ops/session').expect('Cache-Control', 'no-store');
  expect(anon.headers['set-cookie'][0]).toMatch(/Path=\/api\/ops;.*HttpOnly; Secure; SameSite=Lax/);
  const demo = { username: 'demo', password: 'sample' };
  for (const extra of [{ Origin: 'https://other.test' }, { 'X-CSRF-Token': '' }, { 'X-CSRF-Token': chat.body.csrfToken }]) {
    await post(y, anon, 'login', demo, extra).expect(403);
  }
  const session = await post(y, anon, 'login', demo).expect(200);
  expect(session.body.role).toBe('DEMO_OPERATOR');
  expect(session.body.csrfToken !== anon.body.csrfToken).toBe(true);
  await get(x, 'ops/overview', cookie(anon)).expect(401);
  await get(x, 'ops/overview', cookie(session) + 'x').expect(401);
  await get(x, 'ops/overview', cookie(session)).expect(200);
  await get(x, 'ops/overview?tenantId=two', cookie(session)).expect(403);
  const priv = await post(x, await get(y, 'ops/session'), 'login', { username: 'private', password: 'second' }).expect(200);
  await post(y, priv, 'tenant', { tenant: session.body.tenant }).expect(403);
  const switched = await post(y, priv, 'tenant', { tenant: priv.body.tenants[1] }).expect(200);
  await get(x, 'ops/overview', cookie(switched)).expect(200, { selected: true });
  await post(x, switched, 'logout', {}).expect(200);
  await get(y, 'ops/overview', cookie(switched)).expect(401);
  expect((await get(y, 'chat/session', cookie(chat))).body.csrfToken === chat.body.csrfToken).toBe(true);
  time += 28799999;
  await get(x, 'ops/overview', cookie(session)).expect(200);
  time++;
  await get(y, 'ops/overview', cookie(session)).expect(401);
  const fresh = await get(x, 'ops/session');
  for (const byAccount of [true, false]) {
    const responses = await Promise.all(Array.from({ length: 6 }, (_, i) => post(apps[i%2], fresh, 'login',
      { username: byAccount ? 'demo' : `other${i}`, password: 'wrong' }, { 'X-Forwarded-For': `192.0.2.${byAccount ? i : 20}` })));
    expect(responses.map(r => r.status).sort()).toEqual([401,401,401,401,401,429]);
  }
  time += 900000;
  await post(y, fresh, 'login', demo).expect(200);
}), 15000);
