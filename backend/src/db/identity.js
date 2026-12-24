import { Types } from 'mongoose';

function deny() { throw new Error('Credential unavailable'); }

function objectId(id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{24}$/.test(id)) deny();
  return new Types.ObjectId(id);
}

function project(tenant) {
  return Object.freeze({ tenantId: tenant._id.toHexString(), version: tenant.version, isDemo: tenant.isDemo });
}

function binding(tenant) {
  return { ...project(tenant), credentialId: tenant.credentialId.toHexString() };
}

// Internal composition root only. Hand out bootstrap, workers and scoped access separately.
export async function createIdentityRegistry(connection, { tenantFor, vault, verify }) {
  const tenants = connection.db.collection('tenants');
  const credentials = connection.db.collection('tms_credentials');
  await tenants.createIndex({ status: 1, _id: 1 });
  await credentials.createIndex({ keyFingerprint: 1 }, { unique: true });
  await credentials.createIndex({ tenantId: 1, version: 1 }, { unique: true });
  await credentials.createIndex({ tenantId: 1, status: 1 }, {
    unique: true, partialFilterExpression: { status: 'active' },
  });

  async function verified(key, role, tenantId) {
    // A valid key alone cannot establish association for rotation.
    let proof;
    try { proof = await verify(key, { role, tenantId }); } catch { deny(); }
    if (proof?.verified !== true || proof.role !== role || proof.tenantId !== tenantId) deny();
  }

  function record(tenant, key, keyFingerprint) {
    return {
      _id: tenant.credentialId, tenantId: tenant._id, version: tenant.version,
      status: 'active', verifiedAt: tenant.updatedAt, keyFingerprint,
      envelope: vault.seal(binding(tenant), key),
    };
  }

  async function lookup(keyFingerprint, isDemo, session) {
    const row = await credentials.findOne({ keyFingerprint }, { session, projection: {
      tenantId: 1, version: 1, status: 1,
    } });
    if (!row) return null;
    if (row.status !== 'active') deny();
    const tenant = await tenants.findOne({
      _id: row.tenantId, credentialId: row._id, version: row.version, status: 'active', isDemo,
    }, { session });
    if (!tenant) deny();
    return project(tenant);
  }

  async function register(key, role) {
    if (!['DEMO', 'EVALUATOR'].includes(role)) deny();
    const isDemo = role === 'DEMO';
    const fingerprint = vault.fingerprint(key);
    await verified(key, role, undefined);
    try {
      return await connection.transaction(async session => {
        const existing = await lookup(fingerprint, isDemo, session);
        if (existing) return existing;
        const now = new Date();
        const tenant = {
          _id: new Types.ObjectId(), credentialId: new Types.ObjectId(), version: 1,
          isDemo, status: 'active', createdAt: now, updatedAt: now,
        };
        await tenants.insertOne(tenant, { session });
        await credentials.insertOne(record(tenant, key, fingerprint), { session });
        return project(tenant);
      });
    } catch (error) {
      // A simultaneous insert can lose the unique-index race. Never surface driver key values.
      if (error.code === 11000) return (await lookup(fingerprint, isDemo)) ?? deny();
      deny();
    }
  }

  async function reference(scope) {
    const _id = objectId(tenantFor(scope, 'credentials', 'use'));
    const tenant = await tenants.findOne({ _id, status: 'active' });
    if (!tenant) deny();
    return project(tenant);
  }

  async function current(scope, action, expected) {
    const _id = objectId(tenantFor(scope, 'credentials', action));
    if (expected.tenantId !== _id.toHexString() || !Number.isSafeInteger(expected.version)) deny();
    const tenant = await tenants.findOne({ _id, status: 'active', version: expected.version });
    if (!tenant) deny();
    return tenant;
  }

  async function rotate(scope, expected, key) {
    const old = await current(scope, 'rotate', expected);
    const fingerprint = vault.fingerprint(key);
    await verified(key, old.isDemo ? 'DEMO' : 'EVALUATOR', old._id.toHexString());
    const next = { ...old, credentialId: new Types.ObjectId(), version: old.version + 1, updatedAt: new Date() };
    try {
      return await connection.transaction(async session => {
        const changed = await tenants.updateOne({
          _id: old._id, status: 'active', credentialId: old.credentialId, version: old.version,
        }, { $set: { credentialId: next.credentialId, version: next.version, updatedAt: next.updatedAt } }, { session });
        if (!changed.modifiedCount) deny();
        const revoked = await credentials.updateOne({
          _id: old.credentialId, tenantId: old._id, version: old.version, status: 'active',
        }, { $set: { status: 'revoked', revokedAt: next.updatedAt } }, { session });
        if (!revoked.modifiedCount) deny();
        await credentials.insertOne(record(next, key, fingerprint), { session });
        return project(next);
      });
    } catch { deny(); }
  }

  async function dispatch(scope, expected, request) {
    const tenant = await current(scope, 'use', expected);
    const row = await credentials.findOne({
      _id: tenant.credentialId, tenantId: tenant._id, version: tenant.version, status: 'active',
    }, { projection: { envelope: 1 } });
    if (!row) deny();
    return vault.dispatch(binding(tenant), row.envelope, request);
  }

  async function activeTenantIds({ after, limit = 25 } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) deny();
    const filter = { status: 'active' };
    if (after !== undefined) filter._id = { $gt: objectId(after) };
    const rows = await tenants.find(filter, { projection: { _id: 1 } }).sort({ _id: 1 }).limit(limit).toArray();
    return rows.map(row => row._id.toHexString());
  }

  return {
    bootstrap: { register, resolve: (key, isDemo = false) => {
      if (typeof isDemo !== 'boolean') deny();
      return lookup(vault.fingerprint(key), isDemo);
    } },
    workers: { activeTenantIds }, scoped: { reference, rotate, dispatch },
  };
}
