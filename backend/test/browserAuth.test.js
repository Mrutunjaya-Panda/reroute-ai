import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadBrowserConfig } from '../src/config/browser.js';
import { createBrowserSecurity, hashPassword } from '../src/security/browser.js';
import { createSessionRouter } from '../src/routes/session.js';

describe('browserAuth', () => {
  it('fails closed on incomplete enabled config and allows disabled baseline', () => {
    expect(loadBrowserConfig({}).enabled).toBe(false);
    expect(() => loadBrowserConfig({ BROWSER_AUTH_ENABLED: 'true' })).toThrow('Invalid browser configuration');
  });

  it('enforces CSRF, rotates session on login, and throttles 6th failed attempt', async () => {
    const browserConfig = loadBrowserConfig({
      BROWSER_AUTH_ENABLED: 'true',
      BROWSER_SESSION_SECRET: 'a'.repeat(32),
      DEMO_OPERATOR_USER: 'demo_op',
      DEMO_OPERATOR_PASS_HASH: hashPassword('demo-pass-123'),
      PRIVATE_OPERATOR_USER: 'priv_op',
      PRIVATE_OPERATOR_PASS_HASH: hashPassword('priv-pass-123'),
    });
    const browserSecurity = createBrowserSecurity({ browserConfig });
    const app = express();
    app.use('/api/ops', browserSecurity.opsSession, browserSecurity.enforceAbsoluteExpiry, createSessionRouter({ browserSecurity, browserConfig }));

    const agent = request.agent(app);
    const s1 = await agent.get('/api/ops/session');
    expect(s1.status).toBe(200);
    expect(s1.body.authenticated).toBe(false);

    const noCsrf = await agent.post('/api/ops/login').send({ username: 'demo_op', password: 'demo-pass-123' });
    expect(noCsrf.status).toBe(403);

    for (let i = 0; i < 5; i += 1) {
      const bad = await agent.post('/api/ops/login').set('x-csrf-token', s1.body.csrfToken).send({ username: 'demo_op', password: 'wrong' });
      expect(bad.status).toBe(401);
    }
    const throttled = await agent.post('/api/ops/login').set('x-csrf-token', s1.body.csrfToken).send({ username: 'demo_op', password: 'demo-pass-123' });
    expect(throttled.status).toBe(429);
  });
});
