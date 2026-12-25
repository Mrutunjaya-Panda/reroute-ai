import { randomUUID } from 'node:crypto';

export async function createConversationStore(connection, crypto, tenantFor, { now = () => new Date() } = {}) {
  const conversations = connection.db.collection('conversations');
  const messages = connection.db.collection('conversationMessages');

  async function ensureIndexes() {
    await conversations.createIndex({ conversationId: 1 }, { unique: true });
    await conversations.createIndex(
      { tenantId: 1, awbHash: 1, ndrHash: 1 },
      { unique: true, partialFilterExpression: { active: true } }
    );
    await messages.createIndex({ tenantId: 1, conversationId: 1, seq: 1 }, { unique: true });
  }

  await ensureIndexes();

  async function resolve(conversationId) {
    if (typeof conversationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(conversationId)) return null;
    const doc = await conversations.findOne({ conversationId }, { projection: { tenantId: 1, _id: 0 } });
    return doc ? { tenantId: doc.tenantId } : null;
  }

  function scoped(scope) {
    const tenantId = tenantFor(scope, 'conversation', 'write');

    async function create({ awb, ndrId, state, conversationId = randomUUID() }) {
      const awbHash = crypto.lookupDigest('awb', awb);
      const ndrHash = crypto.lookupDigest('ndr', ndrId);
      const createdAt = now();
      const stateSeq = 0;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'state', seq: stateSeq },
        state
      );
      await conversations.insertOne({
        tenantId,
        conversationId,
        awbHash,
        ndrHash,
        active: true,
        suppressed: false,
        takeover: false,
        stateSeq,
        messageSeq: 0,
        leaseOwner: null,
        leaseExpiresAt: null,
        envelope,
        createdAt,
        updatedAt: createdAt,
      });
      return { conversationId, stateSeq, messageSeq: 0 };
    }

    async function findActive({ awb, ndrId }) {
      const awbHash = crypto.lookupDigest('awb', awb);
      const ndrHash = crypto.lookupDigest('ndr', ndrId);
      const doc = await conversations.findOne({ tenantId, awbHash, ndrHash, active: true });
      if (!doc) return null;
      return {
        conversationId: doc.conversationId,
        active: doc.active,
        suppressed: doc.suppressed,
        takeover: doc.takeover,
        stateSeq: doc.stateSeq,
        messageSeq: doc.messageSeq,
        state: crypto.open(
          { tenantId, conversationId: doc.conversationId, recordType: 'state', seq: doc.stateSeq },
          doc.envelope
        ),
      };
    }

    async function load(conversationId) {
      const doc = await conversations.findOne({ tenantId, conversationId });
      if (!doc) return null;
      return {
        conversationId: doc.conversationId,
        active: doc.active,
        suppressed: doc.suppressed,
        takeover: doc.takeover,
        stateSeq: doc.stateSeq,
        messageSeq: doc.messageSeq,
        state: crypto.open(
          { tenantId, conversationId: doc.conversationId, recordType: 'state', seq: doc.stateSeq },
          doc.envelope
        ),
      };
    }

    async function saveState(conversationId, state, expectedStateSeq) {
      const nextSeq = expectedStateSeq + 1;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'state', seq: nextSeq },
        state
      );
      const res = await conversations.updateOne(
        { tenantId, conversationId, stateSeq: expectedStateSeq },
        { $set: { stateSeq: nextSeq, envelope, updatedAt: now() } }
      );
      if (res.matchedCount !== 1) throw new Error('Conversation state conflict');
      return nextSeq;
    }

    async function appendMessage(conversationId, message) {
      const updated = await conversations.findOneAndUpdate(
        { tenantId, conversationId },
        { $inc: { messageSeq: 1 }, $set: { updatedAt: now() } },
        { returnDocument: 'after' }
      );
      if (!updated) throw new Error('Conversation not found');
      const seq = updated.messageSeq;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'message', seq },
        message
      );
      await messages.insertOne({
        tenantId,
        conversationId,
        seq,
        envelope,
        createdAt: now(),
      });
      return seq;
    }

    async function readMessages(conversationId) {
      const docs = await messages
        .find({ tenantId, conversationId })
        .sort({ seq: 1 })
        .toArray();
      return docs.map((doc) => ({
        seq: doc.seq,
        ...crypto.open(
          { tenantId, conversationId, recordType: 'message', seq: doc.seq },
          doc.envelope
        ),
      }));
    }

    async function acquireTurn(conversationId, owner, leaseMs = 30000) {
      const current = now();
      const expiresAt = new Date(current.getTime() + leaseMs);
      const doc = await conversations.findOneAndUpdate(
        {
          tenantId,
          conversationId,
          $or: [
            { leaseOwner: null },
            { leaseExpiresAt: { $lte: current } },
            { leaseOwner: owner },
          ],
        },
        { $set: { leaseOwner: owner, leaseExpiresAt: expiresAt, updatedAt: current } },
        { returnDocument: 'after' }
      );
      return Boolean(doc);
    }

    async function releaseTurn(conversationId, owner) {
      const res = await conversations.updateOne(
        { tenantId, conversationId, leaseOwner: owner },
        { $set: { leaseOwner: null, leaseExpiresAt: null, updatedAt: now() } }
      );
      return res.matchedCount === 1;
    }

    async function markSuppressed(conversationId, suppressed = true) {
      const res = await conversations.updateOne(
        { tenantId, conversationId },
        { $set: { suppressed, active: !suppressed, updatedAt: now() } }
      );
      return res.matchedCount === 1;
    }

    async function markTakeover(conversationId, takeover = true) {
      const res = await conversations.updateOne(
        { tenantId, conversationId },
        { $set: { takeover, updatedAt: now() } }
      );
      return res.matchedCount === 1;
    }

    return Object.freeze({
      create,
      findActive,
      load,
      saveState,
      appendMessage,
      readMessages,
      acquireTurn,
      releaseTurn,
      markSuppressed,
      markTakeover,
    });
  }

  return Object.freeze({ ensureIndexes, resolve, scoped });
}
