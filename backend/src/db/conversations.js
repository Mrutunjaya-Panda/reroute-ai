import { randomUUID } from 'node:crypto';

export async function createConversationStore(connection, crypto, tenantFor, { now: clock = Date.now } = {}) {
  const now = () => new Date(clock());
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

  async function resolve(conversationId, source = 'official') {
    if (typeof conversationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(conversationId)) return null;
    const doc = await conversations.findOne({ conversationId, source }, { projection: { tenantId: 1, _id: 0 } });
    return doc ? { tenantId: doc.tenantId } : null;
  }

  function scoped(scope, source = 'official', generation = 0) {
    const tenantId = tenantFor(scope, 'conversation', 'write');
    const partition = { tenantId, source, generation };
    const digest = id => crypto.lookupDigest('ndr', JSON.stringify([source, generation, id]));

    async function create({ awb, ndrId, state, conversationId = randomUUID() }) {
      const awbHash = crypto.lookupDigest('awb', awb);
      const ndrHash = digest(ndrId);
      const createdAt = now();
      const stateSeq = 0;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'state', seq: stateSeq },
        state
      );
      await conversations.insertOne({
        ...partition, revision: 1,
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
      const ndrHash = digest(ndrId);
      const doc = await conversations.findOne({ ...partition, awbHash, ndrHash, active: true });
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
      const doc = await conversations.findOne({ ...partition, conversationId });
      if (!doc) return null;
      return {
        ...partition, revision: doc.revision, operatorId: doc.operatorId, createdAt: doc.createdAt, updatedAt: doc.updatedAt,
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

    async function saveState(conversationId, state, expectedStateSeq, owner) {
      const nextSeq = expectedStateSeq + 1;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'state', seq: nextSeq },
        state
      );
      const res = await conversations.updateOne(
        { ...partition, conversationId, stateSeq: expectedStateSeq, ...(!state.suppressed && { takeover: false }),
          ...(owner && { leaseOwner: owner, leaseExpiresAt: { $gt: now() } }) },
        { $inc: { revision: 1 }, $set: { stateSeq: nextSeq, envelope, updatedAt: now(), decisionAt: now(), step: state.step } }
      );
      if (res.matchedCount !== 1) throw new Error('Conversation state conflict');
      return nextSeq;
    }

    async function appendMessage(conversationId, message, { operatorId, requestId, owner, guard, reminder, ack } = {}) {
      const role = message.role;
      if (role === 'operator' && (!operatorId || !requestId)) throw Error('Owner required');
      const token = requestId && `${role}:${requestId}`;
      return connection.transaction(async session => {
      if (guard && !await guard(session)) return false;
      const updated = await conversations.findOneAndUpdate(
        { ...partition, conversationId, ...(token && { submissions: { $ne: token } }),
          ...(owner && { leaseOwner: owner, leaseExpiresAt: { $gt: now() } }),
          ...(role === 'assistant' && { takeover: false, suppressed: !!ack }),
          ...(reminder && { reminderSent: { $ne: true }, customerAt: { $exists: false } }),
          ...(role === 'operator' && { operatorId, takeover: true, suppressed: false }) },
        { $inc: { messageSeq: 1, revision: 1 }, ...(token && { $addToSet: { submissions: token } }),
          $set: { updatedAt: now(), ...(role === 'customer' && { customerAt: now() }),
            ...(reminder && { reminderSent: true }), ...(role === 'assistant' && !reminder && { contactAt: now() }) } },
        { returnDocument: 'after', session }
      );
      if (!updated) return false;
      const seq = updated.messageSeq;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'message', seq },
        message
      );
      await messages.insertOne({
        ...partition,
        conversationId,
        seq,
        envelope,
        createdAt: now(),
      }, { session });
      return seq;
      });
    }

    async function readMessages(conversationId) {
      const docs = await messages
        .find({ ...partition, conversationId })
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
          ...partition,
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
        { ...partition, conversationId, leaseOwner: owner },
        { $set: { leaseOwner: null, leaseExpiresAt: null, updatedAt: now() } }
      );
      return res.matchedCount === 1;
    }

    async function markSuppressed(conversationId, suppressed = true) {
      const res = await conversations.updateOne(
        { ...partition, conversationId },
        { $inc: { revision: 1 }, $set: { suppressed, active: !suppressed, updatedAt: now() } }
      );
      return res.matchedCount === 1;
    }

    async function markTakeover(conversationId, takeover = true, { operatorId = null, cancel, guard } = {}) {
      if (!takeover) return false;
      return connection.transaction(async session => {
        if (guard && !await guard(session)) return false;
        const res = await conversations.updateOne({ ...partition, conversationId, suppressed: false,
          operatorId: null, ...(guard && { customerAt: { $exists: false } }) },
        { $inc: { revision: 1 }, $set: { takeover, operatorId, updatedAt: now() } }, { session });
        if (!res.matchedCount) return false;
        await cancel?.(session);
        // Invalidate permits that have not crossed the Submitted transaction yet.
        await connection.db.collection('actions').updateMany({ tenantId, confirmationId: { $regex: `^confirm:${conversationId}:` },
          status: { $in: ['Pending', 'Retry scheduled'] } }, { $inc: { generation: 1 }, $set: { leaseUntil: null } }, { session });
        return true;
      });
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
