import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import session from 'express-session';
import { csrfSync } from 'csrf-sync';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  const expected = Buffer.from(hex, 'hex');
  const actual = scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function hashOwner(rawId) {
  return createHash('sha256').update(`reroute:owner:v1:${rawId}`).digest('hex');
}

export function createBrowserSecurity({ browserConfig, isProduction = false, now = Date.now } = {}) {
  const secret = browserConfig?.enabled ? browserConfig.sessionSecret : randomBytes(32).toString('hex');
  const cookieBase = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
  };

  const chatSession = session({
    name: 'reroute.chat',
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: { ...cookieBase, path: '/api/chat', maxAge: 86400000 },
  });

  const opsSession = session({
    name: 'reroute.ops',
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: { ...cookieBase, path: '/api/ops', maxAge: browserConfig?.sessionTtlMs ?? 28800000 },
  });

  const { generateToken, csrfSynchronisedProtection } = csrfSync({
    getTokenFromRequest: (req) => req.headers['x-csrf-token'],
  });

  const failures = new Map();
  const maxAttempts = browserConfig?.maxLoginAttempts ?? 5;
  const windowMs = browserConfig?.lockoutWindowMs ?? 900000;

  function isThrottled(key) {
    const entry = failures.get(key);
    if (!entry) return false;
    if (now() - entry.firstAt > windowMs) {
      failures.delete(key);
      return false;
    }
    return entry.count >= maxAttempts;
  }

  function recordFailure(key) {
    const current = now();
    const entry = failures.get(key);
    if (!entry || current - entry.firstAt > windowMs) {
      failures.set(key, { count: 1, firstAt: current });
    } else {
      entry.count += 1;
    }
  }

  function clearThrottle(key) {
    failures.delete(key);
  }

  function enforceAbsoluteExpiry(req, _res, next) {
    if (req.session?.authenticated && req.session.absoluteExpiresAt && now() > req.session.absoluteExpiresAt) {
      req.session.destroy(() => next());
      return;
    }
    next();
  }

  return Object.freeze({
    chatSession,
    opsSession,
    generateToken,
    csrfProtection: csrfSynchronisedProtection,
    enforceAbsoluteExpiry,
    isThrottled,
    recordFailure,
    clearThrottle,
  });
}
