import { createHash, createHmac, randomBytes, scryptSync, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import MongoStore from 'connect-mongo';
import session from 'express-session';
import { csrfSync } from 'csrf-sync';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  const expected = Buffer.from(hex, 'hex');
  const actual = await promisify(scrypt)(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function hashOwner(rawId) {
  return createHash('sha256').update(`reroute:owner:v1:${rawId}`).digest('hex');
}

export function createBrowserSecurity({ browserConfig, connection, demoTenantId, isProduction = false, now = Date.now } = {}) {
  const key = value => createHmac('sha256', browserConfig.sessionSecret).update(value).digest('base64url');
  const store = collectionName => MongoStore.create({ client: connection.getClient(), dbName: connection.db.databaseName, collectionName });
  const cookieBase = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
  };

  const chatSession = session({
    name: 'reroute.chat',
    secret: key('chat'), store: store('chatSessions'),
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: { ...cookieBase, path: '/api/chat', maxAge: 86400000 },
  });

  const opsSession = session({
    name: 'reroute.ops',
    secret: key('ops'), store: store('opsSessions'),
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: { ...cookieBase, path: '/api/ops', maxAge: browserConfig?.sessionTtlMs ?? 28800000 },
  });

  const { generateToken, csrfSynchronisedProtection } = csrfSync({
    getTokenFromRequest: (req) => req.headers['x-csrf-token'],
  });

  const failures = connection.db.collection('loginAttempts');
  let index;
  // Reserve before expensive work; release only this attempt, never another client's failures.
  async function reserve(username, ip) {
    await (index ??= failures.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }));
    const tickets = [];
    const release = () => Promise.all(tickets.map(({ _id, expires }) =>
      failures.updateOne({ _id, expires }, { $inc: { count: -1 } })));
    for (const _id of [key(`ip:${ip}`), key(`acct:${username}`)]) {
      const time = now();
      const reset = { $lte: [{ $ifNull: ['$expires', new Date(0)] }, new Date(time)] };
      const row = await failures.findOneAndUpdate({ _id }, [{ $set: {
        expires: { $cond: [reset, new Date(time + browserConfig.lockoutWindowMs), '$expires'] },
        count: { $cond: [reset, 1, { $add: ['$count', 1] }] },
      } }], { upsert: true, returnDocument: 'after', includeResultMetadata: false });
      tickets.push(row);
      if (row.count > browserConfig.maxLoginAttempts) { await release(); return null; }
    }
    return release;
  }

  function tenants(role) {
    if (!demoTenantId) return [];
    const ids = role === 'DEMO_OPERATOR' ? [demoTenantId] : role === 'PRIVATE_OPERATOR'
      ? browserConfig.privateTenantAcl.filter(id => id !== demoTenantId) : [];
    return ids.map(id => ({ id, alias: key(`tenant:${role}:${id}`) }));
  }

  function enforceAbsoluteExpiry(req, res, next) {
    if (!req.session?.authenticated) return next();
    const { role, tenant, absoluteExpiresAt } = req.session;
    const choices = tenants(role);
    const active = choices.find(t => t.alias === tenant);
    if (!active || !(now() < absoluteExpiresAt)) {
      return req.session.destroy(err => {
        if (err) return next(err);
        res.clearCookie('reroute.ops', { path: '/api/ops' });
        res.status(401).json({ error: { code: 'SESSION_EXPIRED' } });
      });
    }
    req.browserPrincipal = Object.freeze({ role, tenantId: active.id, tenantIds: Object.freeze(choices.map(t => t.id)) });
    next();
  }

  function protect(req, res, next) {
    res.set('Cache-Control', 'no-store');
    if (['GET', 'HEAD'].includes(req.method)) return next();
    const deny = () => res.status(403).json({ error: { code: 'FORBIDDEN' } });
    if (req.get('Origin') !== `${req.protocol}://${req.get('Host')}` || !req.is('application/json')) return deny();
    csrfSynchronisedProtection(req, res, err => err ? deny() : next());
  }

  return Object.freeze({
    chatSession,
    opsSession,
    generateToken,
    protect, tenants, reserve,
    enforceAbsoluteExpiry,
  });
}
