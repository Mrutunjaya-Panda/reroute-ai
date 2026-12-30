import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { Types } from 'mongoose';
import { z } from 'zod';
import { createVault } from '../security/vault.js';
import { encodeRequest, reattemptNote, refusalReason } from '../tms/contracts.js';
import { createConversationCrypto } from '../security/conversationCrypto.js';
import { createTimeline } from './timeline.js';
import { linkAcknowledged, matchEvidence, snapshot } from '../actions/evidence.js';

const review = 'Requires human intervention';
const retry = 'Retry scheduled';
const allowed = new Map([
  ['Pending', [retry, 'Failed', review]],
  ['Submitted', ['Acknowledged', 'Uncertain', retry, 'Failed', review, 'Verified']],
  ['Acknowledged', ['Uncertain', review, 'Verified']],
  ['Uncertain', [retry, review, 'Verified', 'Uncertain']],
  [retry, ['Failed', review, 'Uncertain', 'Verified']],
]);
const reasons = new Map([['Acknowledged', 'ACCEPTED'], ['Failed', 'REJECTED'], [retry, 'BACKOFF'],
  ['Uncertain', 'UNKNOWN_OUTCOME'], [review, 'REVIEW_REQUIRED']]);

const ref = z.string().regex(/^[\w:-]{1,160}$/);
const deny = () => { throw new Error('Action denied'); };
const view = ({ _id, status, attempts, version, dueAt }) => ({ actionId: _id, status, attempts, version, dueAt });
const pack = value => Buffer.from(JSON.stringify(value)).toString('base64');
function canonical(input) {
  const wire = encodeRequest(input);
  if (wire.method !== 'POST') deny();
  return { operation: input.operation, awb: input.awb, body: wire.body };
}

// Project the encrypted approval independently of the adapter. A missing field
// is not a wildcard and protocol constants are not customer-provided fields.
function approvedBody(a) {
  if (a?.action==='UPDATE_ADDRESS') return {line1:`${a.house}, ${a.addressLine}`,landmark:a.landmark,city:a.city,pincode:a.pincode};
  if (a?.operation==='reattempt') return {date:a.date,slot:a.slot,note:reattemptNote};
  if (a?.operation==='rto') return {reason:refusalReason};
  if (a?.operation==='payment-mode') return {mode:'prepaid'};
  deny();
}

export async function createActions({ connection, tenantFor, jobs, keys, now = Date.now, leaseMs = 30000 }) {
  const timeline = await createTimeline({ connection, tenantFor, now });
  const rows = connection.db.collection('actions');
  const heads = connection.db.collection('action_heads');
  const credentials = connection.db.collection('tms_credentials');
  await rows.createIndex({ tenantId: 1, confirmationId: 1 }, { unique: true });
  await rows.createIndex({ idempotencyKey: 1 }, { unique: true });
  await heads.createIndex({ tenantId: 1, awb: 1 }, { unique: true });
  const tenant = scope => tenantFor(scope, 'actions', 'write');
  const permits = new WeakMap();
  const vault = createVault(keys, data => JSON.parse(Buffer.from(data, 'base64').toString()));
  const crypto = createConversationCrypto(keys.encryptionKey);
  const binding = row => ({ tenantId: row.tenantId, credentialId: row._id, version: row.version });
  const digest = (row, input) => vault.fingerprint(pack(['action', row._id, row.tenantId, row.confirmationId,
    row.version, row.idempotencyKey, row.awb, row.operation, row.baseline, input, ...(row.link ? [row.link] : [])]));
  function open(row) {
    const input = vault.dispatch(binding(row), row.payload);
    if (digest(row, input) !== row.digest) deny();
    return input;
  }

  async function confirm(scope, jobScope, { confirmationId, version, input, baseline, link, session }) {
    const tenantId = tenant(scope);
    if (tenantFor(jobScope, 'jobs', 'write') !== tenantId) deny();
    ref.parse(confirmationId);
    z.int().positive().parse(version);
    const request = canonical(input);
    const { operation, awb } = request;
    const stop = operation === 'opt-out';
    const target = { tenantId, awb };
    const key = { tenantId, confirmationId };
    const persist = async tx => {
      const options = { session: tx };
      const previous = await rows.findOne(key, options);
      if (previous) {
        if (previous.version !== version || previous.digest !== digest(previous, request) || !isDeepStrictEqual(link,previous.link)) deny();
        open(previous);
        return view(previous);
      }
      const row = { ...key, _id: new Types.ObjectId().toHexString(), operation, awb, version, ...(link && {link}),
        idempotencyKey: randomUUID(), status: 'Pending', attempts: 0, generation: 0,
        createdAt: new Date(now()), leaseUntil: null, baseline: snapshot(awb, baseline) };
      row.digest = digest(row, request);
      row.payload = vault.seal(binding(row), pack(request));
      const head = await heads.findOneAndUpdate(target, { $inc: { revision: 1 } },
        { ...options, upsert: true, returnDocument: 'after' });
      if (head.suppressed) {
        if (!stop) deny();
        return view(await rows.findOne({ tenantId, _id: head.stopId }, options));
      }
      if (head.activeId) {
        if (!stop) deny();
        const prior = await rows.findOneAndUpdate({ tenantId, _id: head.activeId, attempts: 0 },
          { $set: { status: 'Failed', reason: 'SUPERSEDED', leaseUntil: null } }, { ...options, returnDocument: 'after' });
        if (prior) await timeline.append(tx, prior, 'SUPERSEDED');
      }
      await heads.updateOne(target, { $set: stop ? { suppressed: true, stopId: row._id } : { activeId: row._id } }, options);
      await rows.insertOne({ ...row }, options);
      await timeline.append(tx, row, stop ? 'STOP' : 'CONFIRMED');
      if (!await jobs.enqueue(jobScope, { jobType: stop ? 'optOut' : 'reconcile', deduplicationKey: row._id,
        payload: { ref: row._id }, dueAt: row.createdAt }, options)) deny();
      return view(row);
    };
    if (session) return persist(session);
    const create = () => connection.transaction(persist);
    try { return await create(); } catch (error) {
      // A concurrent first insert can win the unique index before our snapshot sees it.
      if (error.code !== 11000) throw error;
      return create();
    }
  }

  async function claim(scope, actionId) {
    const tenantId = tenant(scope);
    const at = now();
    const row = await rows.findOneAndUpdate({ tenantId, _id: ref.parse(actionId),
      status: { $nin: ['Verified', 'Failed', 'Requires human intervention'] },
      $or: [{ leaseUntil: null }, { leaseUntil: { $lte: new Date(at) } }] },
    { $inc: { generation: 1 }, $set: { leaseUntil: new Date(at + leaseMs) } }, { returnDocument: 'after' });
    if (!row) return null;
    const permit = Object.freeze({});
    permits.set(permit, { tenantId, _id: actionId, generation: row.generation });
    return { ...view(row), tenantId, permit, input: open(row), hasBaseline: !!row.baseline };
  }

  // STOP must commit before any remote read. Bind a baseline once, before first dispatch only.
  async function captureBaseline(permit, shipment) {
    const fence = permits.get(permit);
    if (!fence) deny();
    const filter = { ...fence, leaseUntil: { $gt: new Date(now()) }, attempts: 0, baseline: null };
    const row = await rows.findOne(filter);
    if (!row) deny();
    const input = open(row);
    const baseline = snapshot(row.awb, shipment);
    if (!baseline) deny();
    const changes = { baseline, digest: digest({ ...row, baseline }, input) };
    if (!(await rows.updateOne(filter, { $set: changes })).matchedCount) deny();
  }

  async function checkApproval(row, input, session) {
    const {conversationId,source,generation,revision}=row.link;
    const stop=row.operation==='opt-out';
    const target={tenantId:row.tenantId,conversationId,source,generation,suppressed:stop,
      ...(!stop && {takeover:false,stopping:{$ne:true}})};
    // Write the conversation fence so STOP, takeover and edits conflict with
    // the same transaction that crosses the Submitted boundary.
    const doc=await connection.db.collection('conversations').findOneAndUpdate(target,
      {$inc:{dispatchFence:1}},{session,returnDocument:'after'});
    if (!doc) deny();
    const state=crypto.open({...doc,recordType:'state',seq:doc.stateSeq},doc.envelope);
    if (state.context.awb!==row.awb || state.execution?.actionId!==row._id ||
        state.execution.confirmationId!==row.confirmationId || state.execution.revision!==revision) deny();
    if (stop) {
      if (doc.stateSeq!==revision+1 || !state.suppressed || row.confirmationId!==`optout:${conversationId}:${row.version}`) deny();
      return;
    }
    const a=state.pendingAction;
    if (!state.confirmed || state.proposal?.revision!==revision || state.proposal.version!==row.version ||
        state.step!==doc.step || !['DISPATCH','PENDING'].includes(state.step) ||
        doc.stateSeq!==revision+(state.step==='DISPATCH'?1:2) || !isDeepStrictEqual(a,state.proposal.payload) ||
        row.confirmationId!==`confirm:${conversationId}:${a.operation??'action'}:${revision}` ||
        row.operation!==(a.action==='UPDATE_ADDRESS'?'address':a.operation) || !isDeepStrictEqual(input.body,approvedBody(a))) deny();
  }

  async function authorizeWrite({ permit, input, fingerprint }) {
    const fence = permits.get(permit);
    if (!fence || typeof fingerprint !== 'string') deny();
    return connection.transaction(async session => {
      const row = await rows.findOne({ ...fence, leaseUntil: { $gt: new Date(now()) },
        status: { $in: ['Pending', 'Retry scheduled'] }, attempts: { $lt: 5 } }, { session });
      if (!row || row.dueAt > new Date(now()) || digest(row, canonical(input)) !== row.digest) deny();
      open(row);
      const active = await credentials.findOne({ tenantId: new Types.ObjectId(row.tenantId), version: row.version,
        status: 'active', keyFingerprint: fingerprint }, { session, projection: { _id: 1 } });
      if (!active) deny();
      if (row.link) await checkApproval(row,input,session);
      else if (/^(confirm|optout):/.test(row.confirmationId)) deny();
      const guard = row.operation === 'opt-out' ? { stopId: row._id, suppressed: true }
        : { activeId: row._id, suppressed: { $ne: true } };
      if (!(await heads.updateOne({ tenantId: row.tenantId, awb: row.awb, ...guard },
        { $inc: { revision: 1 } }, { session })).matchedCount) deny();
      const sent = await rows.findOneAndUpdate(fence, { $inc: { attempts: 1 }, $set: { status: 'Submitted' } },
        { session, returnDocument: 'after' });
      await timeline.append(session, sent, 'DISPATCH');
      return { persisted: true, idempotencyKey: row.idempotencyKey, previousAttempts: row.attempts };
    });
  }

  async function transition(permit, from, to, { readBack, dueAt, acknowledgement } = {}) {
    const fence = permits.get(permit);
    if (!fence || !allowed.get(from)?.includes(to)) deny();
    return connection.transaction(async session => {
      const row = await rows.findOne({ ...fence, status: from, leaseUntil: { $gt: new Date(now()) } }, { session });
      if (!row) deny();
      const input = open(row);
      const target = { tenantId: row.tenantId, awb: row.awb };
      const head = await heads.findOne(target, { session });
      const changes = { status: to, reason: reasons.get(to), updatedAt: new Date(now()) };
      if (to === 'Acknowledged' && linkAcknowledged(input, acknowledgement)) changes.linkPresent = true;
      if (to === 'Verified') {
        if (!row.attempts || !matchEvidence(input, row.baseline, readBack,
          { suppressed: head.suppressed, linkPresent: row.linkPresent })) deny();
        changes.reason = 'READ_BACK_MATCH';
      } else if (to === 'Uncertain' && readBack !== undefined) changes.reason = 'READ_BACK_MISMATCH';
      if (to === retry) {
        if (row.attempts >= 5 || (head.suppressed && row.operation !== 'opt-out')) deny();
        changes.dueAt = z.date().parse(dueAt);
        changes.leaseUntil = null;
      }
      if (['Verified', 'Failed'].includes(to) && head.activeId === row._id) {
        await heads.updateOne(target, { $unset: { activeId: '' } }, { session });
      }
      const result = await rows.findOneAndUpdate(fence, { $set: changes }, { session, returnDocument: 'after' });
      await timeline.append(session, result, changes.reason);
      return view(result);
    });
  }

  async function suppressed(scope, awb) {
    return !!await heads.findOne({ tenantId: tenant(scope), awb: ref.parse(awb), suppressed: true });
  }
  return Object.freeze({ confirm, claim, captureBaseline, authorizeWrite, suppressed, transition, history: timeline.list });
}
