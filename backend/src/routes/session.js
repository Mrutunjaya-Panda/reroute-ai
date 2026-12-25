import express from 'express';
import { z } from 'zod';
import { verifyPassword } from '../security/browser.js';

const login = z.strictObject({ username: z.string().trim().min(1).max(128), password: z.string().min(1).max(256) });

export function createSessionRouter({ browserSecurity: security, browserConfig: config, now }) {
  const router = express.Router();
  router.use(express.json({ limit: '4kb' }));
  function describe(req) {
    const { role = null, tenant = null } = req.session;
    return { authenticated: Boolean(role), role, tenant, tenants: security.tenants(role).map(t => t.alias),
      csrfToken: security.generateToken(req) };
  }
  function rotate(req, res, next, role, tenant, absoluteExpiresAt) {
    req.session.regenerate(err => {
      if (err) return next(err);
      Object.assign(req.session, { authenticated: true, role, tenant, absoluteExpiresAt });
      res.json({ ok: true, ...describe(req) });
    });
  }
  router.get('/session', (req, res) => res.json(describe(req)));
  router.post('/login', async (req, res, next) => {
    const parsed = login.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: { code: 'INVALID_REQUEST' } });
    const { username, password } = parsed.data;
    const release = await security.reserve(username, req.ip);
    if (!release) return res.status(429).json({ error: { code: 'TOO_MANY_ATTEMPTS' } });
    const role = username === config.demoUser ? 'DEMO_OPERATOR' : username === config.privateUser ? 'PRIVATE_OPERATOR' : null;
    const valid = await verifyPassword(password, role === 'PRIVATE_OPERATOR' ? config.privatePassHash : config.demoPassHash);
    if (!valid || !role) return res.status(401).json({ error: { code: 'AUTH_FAILED' } });
    await release();
    const tenant = security.tenants(role)[0]?.alias;
    if (!tenant) return res.status(503).json({ error: { code: 'OPS_UNAVAILABLE' } });
    rotate(req, res, next, role, tenant, now() + config.sessionTtlMs);
  });
  router.post('/tenant', (req, res, next) => {
    const { role, absoluteExpiresAt } = req.session;
    const alias = z.strictObject({ tenant: z.string() }).safeParse(req.body).data?.tenant;
    if (role !== 'PRIVATE_OPERATOR' || !security.tenants(role).some(t => t.alias === alias)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN' } });
    }
    rotate(req, res, next, role, alias, absoluteExpiresAt);
  });
  router.post('/logout', (req, res, next) => req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie('reroute.ops', { path: '/api/ops' });
    res.json({ ok: true });
  }));
  return router;
}
