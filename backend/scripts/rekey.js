import { createConversationCrypto } from '../src/security/conversationCrypto.js';
import { createVault } from '../src/security/vault.js';

const COLLECTIONS = Object.freeze({
  credentials: 'tms_credentials',
  actions: 'actions',
  conversations: 'conversations',
  messages: 'conversationMessages',
  budgets: 'tmsBudgets',
});

const canonical = value => Buffer.from(JSON.stringify(value)).toString('base64');

class RotationError extends Error {
  constructor(category) {
    super('Encrypted data cannot be rotated safely');
    this.category = category;
  }
}

function fail(category) {
  throw new RotationError(category);
}

function pair(keys) {
  if (!Buffer.isBuffer(keys?.encryptionKey) || !Buffer.isBuffer(keys?.fingerprintKey) ||
      keys.encryptionKey.length !== 32 || keys.fingerprintKey.length !== 32 ||
      keys.encryptionKey.equals(keys.fingerprintKey)) fail('INVALID_KEY_PAIR');
  return { encryptionKey: Buffer.from(keys.encryptionKey), fingerprintKey: Buffer.from(keys.fingerprintKey) };
}

function distinct(oldKeys, newKeys) {
  const oldPair = [oldKeys.encryptionKey, oldKeys.fingerprintKey];
  const newPair = [newKeys.encryptionKey, newKeys.fingerprintKey];
  if (newPair.some(key => oldPair.some(previous => key.equals(previous)))) fail('KEY_REUSE');
}

function vaultValue(vault, binding, envelope, category) {
  let value;
  try { value = vault.dispatch(binding, envelope, null); } catch { fail(category); }
  if (typeof value !== 'string') fail(category);
  return value;
}

function conversationValue(crypto, binding, envelope, category) {
  try { return crypto.open(binding, envelope); } catch { fail(category); }
}

async function plan({ db, oldKeys, newKeys, session }) {
  const findOptions = session ? { session } : {};
  const oldVault = createVault(oldKeys, value => value);
  const newVault = createVault(newKeys, value => value);
  const oldConv = createConversationCrypto(oldKeys.encryptionKey);
  const newConv = createConversationCrypto(newKeys.encryptionKey);
  const operations = [];
  const counts = { credentials: 0, actions: 0, conversations: 0, messages: 0, budgets: 0 };

  const tokenMap = new Map();
  const credentials = await db.collection(COLLECTIONS.credentials).find({}, findOptions).toArray();
  for (const row of credentials) {
    const binding = { tenantId: String(row.tenantId), credentialId: String(row._id), version: row.version };
    const key = vaultValue(oldVault, binding, row.envelope, 'CREDENTIAL_ENVELOPE_INVALID');
    if (oldVault.fingerprint(key) !== row.keyFingerprint) fail('CREDENTIAL_FINGERPRINT_MISMATCH');
    const oldToken = oldVault.budgetToken(key);
    const newToken = newVault.budgetToken(key);
    if (tokenMap.has(oldToken) && tokenMap.get(oldToken) !== newToken) fail('BUDGET_TOKEN_CONFLICT');
    tokenMap.set(oldToken, newToken);
    operations.push({
      collection: COLLECTIONS.credentials, id: row._id,
      set: { keyFingerprint: newVault.fingerprint(key), envelope: newVault.seal(binding, key) },
    });
    counts.credentials++;
  }

  const actions = await db.collection(COLLECTIONS.actions).find({}, findOptions).toArray();
  for (const row of actions) {
    const binding = { tenantId: row.tenantId, credentialId: row._id, version: row.version };
    const packed = vaultValue(oldVault, binding, row.payload, 'ACTION_PAYLOAD_INVALID');
    let input;
    try { input = JSON.parse(Buffer.from(packed, 'base64').toString()); } catch { fail('ACTION_PAYLOAD_INVALID'); }
    const digest = canonical(['action', row._id, row.tenantId, row.confirmationId, row.version,
      row.idempotencyKey, row.awb, row.operation, row.baseline, input]);
    if (oldVault.fingerprint(digest) !== row.digest) fail('ACTION_DIGEST_MISMATCH');
    operations.push({
      collection: COLLECTIONS.actions, id: row._id,
      set: { digest: newVault.fingerprint(digest), payload: newVault.seal(binding, packed) },
    });
    counts.actions++;
  }

  const conversations = await db.collection(COLLECTIONS.conversations).find({}, findOptions).toArray();
  for (const row of conversations) {
    const binding = {
      tenantId: row.tenantId, conversationId: row.conversationId,
      recordType: 'state', seq: row.stateSeq,
    };
    const state = conversationValue(oldConv, binding, row.envelope, 'CONVERSATION_STATE_INVALID');
    const awb = state?.context?.awb;
    const ndrId = state?.context?.ndrId;
    if (typeof awb !== 'string' || typeof ndrId !== 'string') fail('CONVERSATION_CONTEXT_MISSING');
    const ndrValue = JSON.stringify([row.source, row.generation, ndrId]);
    if (oldConv.lookupDigest('awb', awb) !== row.awbHash ||
        oldConv.lookupDigest('ndr', ndrValue) !== row.ndrHash) fail('CONVERSATION_HASH_MISMATCH');
    operations.push({
      collection: COLLECTIONS.conversations, id: row._id,
      set: {
        awbHash: newConv.lookupDigest('awb', awb),
        ndrHash: newConv.lookupDigest('ndr', ndrValue),
        envelope: newConv.seal(binding, state),
      },
    });
    counts.conversations++;
  }

  const messages = await db.collection(COLLECTIONS.messages).find({}, findOptions).toArray();
  for (const row of messages) {
    const binding = {
      tenantId: row.tenantId, conversationId: row.conversationId,
      recordType: 'message', seq: row.seq,
    };
    const message = conversationValue(oldConv, binding, row.envelope, 'CONVERSATION_MESSAGE_INVALID');
    operations.push({
      collection: COLLECTIONS.messages, id: row._id,
      set: { envelope: newConv.seal(binding, message) },
    });
    counts.messages++;
  }

  const budgets = await db.collection(COLLECTIONS.budgets).find({}, findOptions).toArray();
  for (const row of budgets) {
    const newId = tokenMap.get(row._id);
    if (typeof newId !== 'string') fail('BUDGET_TOKEN_UNKNOWN');
    if (newId === row._id) fail('BUDGET_TOKEN_UNCHANGED');
    operations.push({ collection: COLLECTIONS.budgets, oldId: row._id, newId, doc: { ...row, _id: newId } });
    counts.budgets++;
  }

  const all = await db.collection(COLLECTIONS.budgets)
    .find({ _id: { $in: [...new Set([...tokenMap.values()])] } }, { ...findOptions, projection: { _id: 1 } }).toArray();
  if (all.length) fail('BUDGET_COLLISION');

  return { operations, counts };
}

async function applyPlan(db, operations, { session } = {}) {
  const options = session ? { session } : {};
  // Updates first, then key moves; no later read depends on a moved key.
  for (const operation of operations) {
    if (operation.oldId === undefined) {
      const result = await db.collection(operation.collection).updateOne(
        { _id: operation.id }, { $set: operation.set }, options
      );
      if (result.matchedCount !== 1) fail('CONCURRENT_MODIFICATION');
    }
  }
  for (const operation of operations) {
    if (operation.oldId !== undefined) {
      const collection = db.collection(operation.collection);
      await collection.insertOne(operation.doc, options);
      const result = await collection.deleteOne({ _id: operation.oldId }, options);
      if (result.deletedCount !== 1) fail('CONCURRENT_MODIFICATION');
    }
  }
}

// Rekeys every stored encrypted TMS/conversation record atomically. Rate-budget
// tokens are moved to the equivalent HMAC under the new fingerprint key so an
// exposed key rotation cannot be used to reset rolling limits.
export async function rotateStoredTmsKeys({ connection, oldKeys, newKeys, apply = false }) {
  const previous = pair(oldKeys);
  const next = pair(newKeys);
  distinct(previous, next);
  const db = connection.db;

  if (!apply) {
    const { counts } = await plan({ db, oldKeys: previous, newKeys: next });
    return { applied: false, counts };
  }

  const { counts } = await connection.transaction(async session => {
    const planned = await plan({ db, oldKeys: previous, newKeys: next, session });
    await applyPlan(db, planned.operations, { session });
    return planned;
  });
  return { applied: true, counts };
}
