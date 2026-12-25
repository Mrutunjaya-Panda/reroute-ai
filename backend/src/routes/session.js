import express from 'express';
import { z } from 'zod';
import { verifyPassword } from '../security/browser.js';

const loginSchema = z.strictObject({
  username: z.string().trim().min(1).max(128),
  password: z.string().min(1).max(256),
});

export function createSessionRouter({ browserSecurity, browserConfig, now = Date.now } = {}) {
  const router = express.Router();
  router.use(express.json({ limit: '4kb', strict: true }));

  router.get('/session', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const authenticated = Boolean(req.session?.authenticated);
    const csrfToken = browserSecurity.generateToken(req);
    res.status(200).json({
      authenticated,
      role: authenticated ? req.session.role : null,
      csrfToken,
    });
  });

  router.post('/login', browserSecurity.csrfProtection, (req, res) => {
    if (!browserConfig?.enabled) {
      return res.status(503).json({ error: { code: 'AUTH_DISABLED', message: 'Browser auth disabled' } });
    }
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'INVALID_REQUEST', message: 'Invalid credentials' } });
    }

    const { username, password } = parsed.data;
    const acctKey = `acct:${username}`;
    const ipKey = `ip:${req.ip ?? 'unknown'}`;
    if (browserSecurity.isThrottled(acctKey) || browserSecurity.isThrottled(ipKey)) {
      return res.status(429).json({ error: { code: 'TOO_MANY_ATTEMPTS', message: 'Too many login attempts' } });
    }

    let role = null;
    if (username === browserConfig.demoUser && verifyPassword(password, browserConfig.demoPassHash)) {
      role = 'DEMO_OPERATOR';
    } else if (username === browserConfig.privateUser && verifyPassword(password, browserConfig.privatePassHash)) {
      role = 'PRIVATE_OPERATOR';
    }

    if (!role) {
      browserSecurity.recordFailure(acctKey);
      browserSecurity.recordFailure(ipKey);
      return res.status(401).json({ error: { code: 'AUTH_FAILED', message: 'Invalid credentials' } });
    }

    browserSecurity.clearThrottle(acctKey);
    browserSecurity.clearThrottle(ipKey);

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Session error' } });
      req.session.authenticated = true;
      req.session.role = role;
      req.session.absoluteExpiresAt = now() + browserConfig.sessionTtlMs;
      const csrfToken = browserSecurity.generateToken(req, true);
      res.status(200).json({ ok: true, role, csrfToken });
    });
  });

  router.post('/logout', browserSecurity.csrfProtection, (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('reroute.ops', { path: '/api/ops' });
      res.status(200).json({ ok: true });
    });
  });

  return router;
}
