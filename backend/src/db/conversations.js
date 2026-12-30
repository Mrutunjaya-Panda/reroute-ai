import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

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

    async function create({ awb, ndrId, state, conversationId = randomUUID() }, session) {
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
      }, { session });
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

    async function saveState(conversationId, state, expectedStateSeq, owner, session) {
      const nextSeq = expectedStateSeq + 1;
      const envelope = crypto.seal(
        { tenantId, conversationId, recordType: 'state', seq: nextSeq },
        state
      );
      const res = await conversations.updateOne(
        { ...partition, conversationId, stateSeq: expectedStateSeq, ...(!state.suppressed && { takeover: false, suppressed:false, stopping:{$ne:true} }),
          ...(owner && { leaseOwner: owner, leaseExpiresAt: { $gt: now() } }) },
        { $inc: { revision: 1 }, $set: { stateSeq: nextSeq, envelope, updatedAt: now(), decisionAt: now(), step: state.step } }, { session }
      );
      if (res.matchedCount !== 1) throw new Error('Conversation state conflict');
      return nextSeq;
    }

    async function appendMessage(conversationId, message, { operatorId, requestId, owner, guard, reminder, ack } = {}, tx) {
      const role = message.role;
      if (role === 'operator' && (!operatorId || !requestId)) throw Error('Owner required');
      const token = requestId && `${role}:${requestId}`;
      const append = async session => {
      if (guard && !await guard(session)) return false;
      const updated = await conversations.findOneAndUpdate(
        { ...partition, conversationId, ...(token && { submissions: { $ne: token } }),
          ...(owner && { leaseOwner: owner, leaseExpiresAt: { $gt: now() } }),
          ...(role === 'assistant' && { takeover: false, suppressed: !!ack, ...(!ack && {stopping:{$ne:true}}) }),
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
      };
      return tx ? append(tx) : connection.transaction(append);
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

    async function acquireTurn(conversationId, owner, leaseMs = 30000, stop = false) {
      const current = now();
      const expiresAt = new Date(current.getTime() + leaseMs);
      const doc = await conversations.findOneAndUpdate(
        {
          ...partition,
          conversationId,
          ...(stop ? {suppressed:false} : {stopping:{$ne:true}}),
          $or: [
            ...(stop ? [{stopping:{$ne:true},suppressed:false}] : []),
            { leaseOwner: null },
            { leaseExpiresAt: { $lte: current } },
            { leaseOwner: owner },
          ],
        },
        { $set: { leaseOwner: owner, leaseExpiresAt: expiresAt, updatedAt: current, ...(stop && {stopping:true}) } },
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

    async function markSuppressed(conversationId, suppressed = true, session) {
      const res = await conversations.updateOne(
        { ...partition, conversationId },
        { $inc: { revision: 1 }, $set: { suppressed, stopping:false, active: !suppressed, updatedAt: now() } }, { session }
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

    // The same transaction owns the guarded state transition, action, job,
    // and (when keyed) the request's checkpoint. Carrier I/O follows commit.
    async function approve(id,state,seq,owner,prepare,flush) {
      const write=async session=>{
        const link={conversationId:id,source,generation,revision:seq};
        const execution=await prepare(link,session);
        const next={...state,execution};
        await saveState(id,next,seq,owner,session);
        if (next.suppressed) await markSuppressed(id,true,session);
        return execution;
      };
      state.execution=flush ? await flush(null,write) : await connection.transaction(write);
      return seq+1;
    }

    // Receipts occupy a separate source and sequence zero in the encrypted
    // message ledger. The unique _id is keyed; neither request keys nor text
    // are stored in plaintext. Reserve the original revision before waiting.
    async function request({ endpoint, resource, key, input, stateSeq, signal, deadline }, run) {
      if (!key) return run(api);
      const _id = crypto.lookupDigest('receipt', JSON.stringify([tenantId,source,generation,endpoint,resource,key]));
      const fingerprint = crypto.lookupDigest('input',JSON.stringify([_id,input]));
      const owner = randomUUID();
      const error = code => Object.assign(Error('Request unavailable'),{code});
      let row;
      while (!signal?.aborted && clock()<deadline) {
        try {
          row = await messages.findOneAndUpdate({tenantId,_id,source:'receipt', result:{$exists:false}, until:{$lte:now()}},
            {$setOnInsert:{conversationId:randomUUID(),seq:0,fingerprint,stateSeq:stateSeq??null},
              $set:{owner,until:new Date(clock()+30000)}}, {upsert:true,returnDocument:'after'});
        } catch (e) {
          if (e.code!==11000) throw e;
          row=await messages.findOne({tenantId,_id,source:'receipt'});
        }
        if (row?.fingerprint!==fingerprint) {
          await messages.updateOne({tenantId,_id,source:'receipt',owner},{$set:{until:now()}});
          throw error('INVALID_REQUEST');
        }
        if (row.result) return crypto.open({...row,recordType:'receipt'},row.result);
        if (row.owner===owner) break;
        await wait(40,undefined,{signal});
      }
      if (row?.owner!==owner) throw error('EVAL_DEADLINE_EXCEEDED');

      // Stage only local writes. Commit a whole turn with its response, or
      // checkpoint before carrier I/O; never hold a transaction over inference.
      const writes=[];
      let release;
      async function flush(response,checkpoint) {
        const result=await connection.transaction(async session=>{
          for (const write of writes) await write(session);
          const execution=await checkpoint?.(session);
          // A 503 is not a completed reply. Keep the original action checkpoint
          // so a retry can consult its evidence without interpreting text again.
          const changes=execution ? {submitted:execution} : response.unresolved ? {unresolved:true}
            : {result:crypto.seal({...row,recordType:'receipt'},response)};
          const fence=await messages.updateOne({tenantId,_id,source:'receipt',owner,until:{$gt:now()}},{$set:changes},{session});
          if (!fence.matchedCount) throw error('EVAL_UNAVAILABLE');
          return execution;
        });
        writes.length=0;
        return result;
      }
      const staged={...api, flush, requestId:_id, initialSeq:row.stateSeq,
        stage(write) { writes.push(write); },
        create(args) {
          const data={...args,conversationId:randomUUID()};
          writes.push(tx=>create(data,tx));
          return data;
        },
        appendMessage(id,msg,opts) {
          writes.push(async tx=>{ if (!await appendMessage(id,msg,opts,tx)) throw error('EVAL_UNAVAILABLE'); });
        },
        saveState(id,state,seq,lease) {
          const snapshot=structuredClone(state);
          writes.push(tx=>saveState(id,snapshot,seq,lease,tx));
          return seq+1;
        },
        markSuppressed(id,value) { writes.push(tx=>markSuppressed(id,value,tx)); },
        releaseTurn(...args) { release=()=>releaseTurn(...args); },
      };
      try {
        const response=await run(staged,row.submitted);
        await flush(response);
        return response;
      } finally {
        await release?.();
        await messages.updateOne({tenantId,_id,source:'receipt',owner,result:{$exists:false}},{$set:{until:now()}});
      }
    }

    const api = Object.freeze({
      approve,
      request,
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
    return api;
  }

  return Object.freeze({ ensureIndexes, resolve, scoped });
}
