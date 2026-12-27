import { Types } from 'mongoose';
import { randomBytes, randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createConversationCrypto } from '../src/security/conversationCrypto.js';
import { rotateStoredTmsKeys } from '../scripts/rekey.js';
import { createVault } from '../src/security/vault.js';
import { withMongo } from './support/mongo.js';

const keys = () => ({
  encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32),
});
const pack = value => Buffer.from(JSON.stringify(value)).toString('base64');
const id = () => randomBytes(12).toString('hex');

async function seed(db, oldKeys) {
  const vault = createVault(oldKeys, value => value);
  const conv = createConversationCrypto(oldKeys.encryptionKey);
  const apiKey = `sandbox-${randomUUID()}`;
  const tenantId = id();
  const credentialId = id();
  const credential = {
    _id: new Types.ObjectId(credentialId), tenantId: new Types.ObjectId(tenantId), version: 1, status: 'active',
    keyFingerprint: vault.fingerprint(apiKey),
    envelope: vault.seal({ tenantId, credentialId, version: 1 }, apiKey),
  };
  await db.collection('tms_credentials').insertOne(credential);

  const actionId = id();
  const input = {
    operation: 'reattempt', awb: 'AWB-SYNTHETIC',
    body: { date: '2026-12-28', slot: 'morning', note: 'Customer confirmed reattempt' },
  };
  const action = {
    _id: actionId, tenantId, confirmationId: `confirm:${randomUUID()}`, version: 1,
    idempotencyKey: randomUUID(), awb: input.awb, operation: input.operation,
    baseline: { status: 'NDR' }, status: 'Pending', attempts: 0,
  };
  const binding = idValue => ({ tenantId, credentialId: idValue, version: 1 });
  const digest = vault.fingerprint(pack(['action', actionId, tenantId, action.confirmationId,
    1, action.idempotencyKey, action.awb, action.operation, action.baseline, input]));
  action.digest = digest;
  action.payload = vault.seal(binding(actionId), pack(input));
  await db.collection('actions').insertOne(action);

  const conversationId = randomUUID();
  const state = { context: { awb: 'AWB-SYNTHETIC', ndrId: 'NDR-SYNTHETIC' }, version: 2 };
  const awbHash = conv.lookupDigest('awb', state.context.awb);
  const ndrHash = conv.lookupDigest('ndr', JSON.stringify(['official', 0, state.context.ndrId]));
  const conversation = {
    _id: id(), tenantId, source: 'official', generation: 0, conversationId,
    stateSeq: 0, awbHash, ndrHash, revision: 2, active: true,
    envelope: conv.seal({ tenantId, conversationId, recordType: 'state', seq: 0 }, state),
  };
  await db.collection('conversations').insertOne(conversation);

  const message = {
    _id: id(), tenantId, source: 'official', generation: 0, conversationId, seq: 1,
    envelope: conv.seal({ tenantId, conversationId, recordType: 'message', seq: 1 },
      { role: 'assistant', text: 'Synthetic greeting' }),
  };
  await db.collection('conversationMessages').insertOne(message);

  const budget = {
    _id: vault.budgetToken(apiKey), time: 1000, queue: [], sends: [], cooldown: 0,
  };
  await db.collection('tmsBudgets').insertOne(budget);
  return { vault, conv, apiKey, tenantId, credential, action, input, conversation, state, message, budget };
}

describe('owner TMS key rotation', () => {
  it('rekeys credentials, actions, conversations, messages and budget tokens atomically', () => withMongo(async connection => {
    const oldKeys = keys(); const newKeys = keys();
    const seeded = await seed(connection.db, oldKeys);

    const checked = await rotateStoredTmsKeys({ connection, oldKeys, newKeys });
    expect(checked).toEqual({
      applied: false,
      counts: { credentials: 1, actions: 1, conversations: 1, messages: 1, budgets: 1 },
    });
    expect(await connection.db.collection('tms_credentials').findOne({ _id: seeded.credential._id }))
      .toEqual(seeded.credential);

    const applied = await rotateStoredTmsKeys({ connection, oldKeys, newKeys, apply: true });
    expect(applied.applied).toBe(true);
    expect(applied.counts).toEqual(checked.counts);

    const oldVault = createVault(oldKeys, value => value);
    const newVault = createVault(newKeys, value => value);
    const oldConv = createConversationCrypto(oldKeys.encryptionKey);
    const newConv = createConversationCrypto(newKeys.encryptionKey);

    const credential = await connection.db.collection('tms_credentials').findOne({ _id: seeded.credential._id });
    expect(credential.keyFingerprint).toBe(newVault.fingerprint(seeded.apiKey));
    expect(newVault.dispatch({ tenantId: seeded.tenantId, credentialId: String(credential._id), version: 1 },
      credential.envelope, null)).toBe(seeded.apiKey);
    expect(() => oldVault.dispatch({ tenantId: seeded.tenantId, credentialId: String(credential._id), version: 1 },
      credential.envelope, null)).toThrow();

    const action = await connection.db.collection('actions').findOne({ _id: seeded.action._id });
    const actionBinding = { tenantId: seeded.tenantId, credentialId: action._id, version: 1 };
    const packed = newVault.dispatch(actionBinding, action.payload, null);
    expect(JSON.parse(Buffer.from(packed, 'base64').toString())).toEqual(seeded.input);
    const digest = pack(['action', action._id, seeded.tenantId, seeded.action.confirmationId,
      1, seeded.action.idempotencyKey, seeded.action.awb, seeded.action.operation,
      seeded.action.baseline, seeded.input]);
    expect(action.digest).toBe(newVault.fingerprint(digest));
    expect(() => oldVault.dispatch(actionBinding, action.payload, null)).toThrow();

    const conversation = await connection.db.collection('conversations').findOne({ _id: seeded.conversation._id });
    const stateBinding = { tenantId: seeded.tenantId, conversationId: conversation.conversationId, recordType: 'state', seq: 0 };
    expect(newConv.open(stateBinding, conversation.envelope)).toEqual(seeded.state);
    expect(conversation.awbHash).toBe(newConv.lookupDigest('awb', seeded.state.context.awb));
    expect(conversation.ndrHash).toBe(newConv.lookupDigest('ndr', JSON.stringify(['official', 0, seeded.state.context.ndrId])));
    expect(() => oldConv.open(stateBinding, conversation.envelope)).toThrow();

    const message = await connection.db.collection('conversationMessages').findOne({ _id: seeded.message._id });
    const messageBinding = { tenantId: seeded.tenantId, conversationId: message.conversationId, recordType: 'message', seq: 1 };
    expect(newConv.open(messageBinding, message.envelope)).toEqual({ role: 'assistant', text: 'Synthetic greeting' });
    expect(() => oldConv.open(messageBinding, message.envelope)).toThrow();

    const budgets = await connection.db.collection('tmsBudgets').find({}).toArray();
    expect(budgets).toEqual([{ ...seeded.budget, _id: newVault.budgetToken(seeded.apiKey) }]);

    await expect(rotateStoredTmsKeys({ connection, oldKeys, newKeys: oldKeys, apply: true }))
      .rejects.toMatchObject({ category: 'KEY_REUSE' });
  }));

  it('aborts before any write when one stored record cannot be verified', () => withMongo(async connection => {
    const oldKeys = keys(); const newKeys = keys();
    const seeded = await seed(connection.db, oldKeys);
    await connection.db.collection('actions').updateOne(
      { _id: seeded.action._id }, { $set: { digest: '0'.repeat(64) } }
    );
    await expect(rotateStoredTmsKeys({ connection, oldKeys, newKeys, apply: true }))
      .rejects.toMatchObject({ category: 'ACTION_DIGEST_MISMATCH' });
    expect(await connection.db.collection('tms_credentials').findOne({ _id: seeded.credential._id }))
      .toEqual(seeded.credential);
    expect(await connection.db.collection('tmsBudgets').findOne({ _id: seeded.budget._id }))
      .toEqual(seeded.budget);
  }));
});
