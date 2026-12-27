import { opaqueAlias, operatorView } from '../browser/projections.js';
import { reasons } from '../browser/input.js';

const badges = new Map([['Failed','FAILED'], ['Uncertain','UNCERTAIN'], ['Retry scheduled','RETRY'],
  ['Requires human intervention','REQUIRES_HUMAN'], ['Submitted','SUBMITTED'], ['Acknowledged','ACKNOWLEDGED']]);
export const verified = row => row.status === 'Verified' && row.reason === 'READ_BACK_MATCH' && row.attempts > 0;
const badge = row => verified(row) ? 'VERIFIED' : badges.get(row.status) ?? (row.status === 'Verified' ? 'UNCERTAIN' : 'PENDING');
const operation = op => ['reattempt','address','payment-mode','rto','opt-out'].includes(op) ? op : 'unknown';
export async function evidenceFor(db, tenantId, awb, conversationId) {
  const filter = { tenantId, awb };
  const actions = await db.collection('actions').find({ ...filter, confirmationId: { $regex: `^confirm:${conversationId}:` } })
    .sort({ createdAt: -1 }).limit(20).toArray();
  const events = actions.length ? await db.collection('action_timeline').find({ ...filter, actionId: { $in: actions.map(a => a._id) } })
    .sort({ sequence: 1 }).toArray() : [];
  const timeline = events.map(e => ({ at: e.at, attempts: e.attempts, operation: operation(e.operation),
    status: verified(e) && !actions.some(a => a._id === e.actionId && verified(a)) ? 'UNCERTAIN' : badge(e) }));
  const decision = actions.length ? badge(actions[0]) : null;
  const status = ['FAILED','VERIFIED','UNCERTAIN'].includes(decision) ? decision : decision === 'REQUIRES_HUMAN' ? 'UNCERTAIN' : decision && 'PENDING';
  return { timeline, status, decision, sequence: events.at(-1)?.sequence ?? 0 };
}

export function workerRecorder(db, tenantId, now) {
  return async ok => {
    const at = new Date(now());
    await db.collection('workerHealth').updateOne({ _id: tenantId }, { $set: { lastRun: at,
      state: ok ? 'OK' : 'INTERRUPTED', [ok ? 'lastSuccess' : 'lastFailure']: at } }, { upsert: true });
  };
}
export async function health(db, tenantId, now) {
  const worker = await db.collection('workerHealth').findOne({ _id: tenantId }, { projection: { _id: 0 } });
  const jobs = db.collection('jobs');
  const sync = await jobs.findOne({ tenantId, status: 'completed', jobType: 'sync' }, { sort: { updatedAt: -1 } });
  const count = filter => jobs.countDocuments({ tenantId, ...filter });
  return { scheduler: worker?.state ?? 'UNKNOWN', lastRun: worker?.lastRun ?? null, lastSuccess: worker?.lastSuccess ?? null,
    lastFailure: worker?.lastFailure ?? null, lastSync: sync?.updatedAt ?? null,
    pending: await count({ status: 'pending' }), failed: await count({ status: 'exhausted' }),
    overdue: await count({ status: 'pending', dueAt: { $lt: new Date(now()) } }),
    retrying: await count({ status: 'pending', attempts: { $gt: 0 } }) };
}

export function operations({ db, tenantId, demo, secret, detail, now }) {
  const alias = id => opaqueAlias(secret, tenantId, id);
  const scope = { tenantId, source: demo ? 'sandbox' : 'official', active: true };
  // Bound decryption work; never present a partial queue as complete.
  async function active(history = false) {
    const ids = demo && !history ? await db.collection('demoPool').distinct('conversationId', { tenantId, current: true, expires: { $gt: now() } }) : null;
    const rows = await db.collection('conversations').find({ ...scope, ...(ids && { conversationId: { $in: ids } }) },
      { projection: { conversationId: 1 } }).limit(501).toArray();
    if (rows.length > 500) throw Error('Queue capacity');
    return rows.map(r => r.conversationId);
  }
  async function resolve(key) { return (await active()).find(id => alias(id) === key); }
  async function view(key, owner) {
    const id = await resolve(key);
    if (!id) return null;
    const row = await detail(id);
    if (!row) return null;
    return { ...operatorView(row, key), status: row.status, decision: row.decision, revision: row.revision,
      timeline: row.timeline, mine: owner === row.operatorId, assigned: !!row.operatorId };
  }
  async function cohort(window) {
    const cases = new Map();
    const range = window ? { attempted_at: { $gte: new Date(window.start - 86400000).toISOString(),
      $lt: new Date(window.end + 86400000).toISOString() } } : {};
    // Accommodate the full 2,000-event sandbox plus new reports. Keep the
    // stricter cap on decrypted conversations separate from event metadata.
    const events = await db.collection('ndrEvents').find({ tenantId, ...range }, {
      projection: { _id: 0, ndr_id: 1, attempted_at: 1, reason_code: 1, shipmentStatus: 1, status: 1 },
    }).sort({ attempted_at: 1, ndr_id: 1 }).limit(2501).toArray();
    if (events.length > 2500) throw Error('Queue capacity');
    for (const e of events) cases.set(e.ndr_id, { ndrId: e.ndr_id, attemptedAt: e.attempted_at, reason: e.reason_code,
      shipment: e.shipmentStatus, resolved: e.status === 'resolved', key: alias(`event:${e.ndr_id}`) });
    for (const id of await active(!!window)) {
      const row = await detail(id);
      if (!row) continue;
      const event = cases.get(row.ndrId);
      cases.set(row.ndrId, { ...event, ...row, key: alias(id), shipment: event?.shipment ?? row.shipment,
        contactedAt: row.messages.find(m => m.role === 'assistant')?.at });
    }
    return [...cases.values()];
  }
  async function queue(filters) {
    const items = (await cohort()).map(row => {
      const { key, reason, contactedAt, attemptedAt } = row;
      const deadline = Date.parse(attemptedAt) + 1800000;
      const status = row.suppressed ? 'STOPPED' : row.takeover ? 'HUMAN' : row.decision ?? row.status ??
        (row.resolved ? 'RESOLVED' : row.conversationId ? 'AUTOMATED' : 'WAITING');
      return { key, reason: reasons.includes(reason) ? reason : null, language: row.conversationId ? operatorView(row, key).language : null,
        status, inbox: !!row.conversationId, deadline: Number.isFinite(deadline) ? deadline : null,
        overdue: contactedAt || !Number.isFinite(deadline) ? 0 : Math.max(0, now() - deadline) };
    }).filter(item => ['language','reason','status','inbox'].every(k => filters[k] == null || filters[k] === item[k]))
      .sort((a,b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity) || a.key.localeCompare(b.key));
    const start = (filters.page - 1) * 20;
    return { items: items.slice(start, start + 20), total: items.length, asOf: now() };
  }
  return { queue, resolve, view, cohort, health: () => health(db, tenantId, now) };
}
