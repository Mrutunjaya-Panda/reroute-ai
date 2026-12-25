import { allocate } from '../demo/allocation.js';
import { isStopCommand } from '../policies/stop.js';

export function confirmedIntent(intent) {
  if (intent.operation === 'opt-out') return intent;
  if (intent.action === 'UPDATE_ADDRESS') {
    const { house, addressLine: line, landmark, city, pincode } = intent;
    return { operation: 'address', confirmed: true, house, line, landmark, city, pincode };
  }
  return { ...intent, confirmed: true };
}

const actionName = { reattempt: 'REATTEMPT', rto: 'RTO', 'payment-mode': 'PREPAID' };
export function browserServices({ connection, tenantId, inventory, engine, read, limit, now }) {
  async function lookup(conversationId) {
    const doc = await connection.db.collection('conversations').findOne({ tenantId, conversationId,
      source: inventory ? 'sandbox' : 'official' });
    if (!doc || typeof conversationId !== 'string' || !/^[a-f\d-]{36}$/i.test(conversationId)) return null;
    return engine(doc.generation);
  }
  async function detail(conversationId) {
    const bound = await lookup(conversationId);
    if (!bound) return null;
    const doc = await bound.repo.load(conversationId);
    const { state } = doc;
    const pending = state.step === 'CONFIRMATION' && state.pendingAction;
    const evidence = await connection.db.collection('actions').findOne({ tenantId, awb: state.context.awb,
      confirmationId: { $regex: `^confirm:${conversationId}:` } }, { sort: { createdAt: -1 } });
    const status = evidence?.status === 'Verified' ? 'VERIFIED' : evidence?.status === 'Failed' ? 'FAILED'
      : ['Uncertain', 'Requires human intervention'].includes(evidence?.status) ? 'UNCERTAIN'
        : evidence || state.confirmed ? 'PENDING' : null;
    return { conversationId, revision: doc.revision + (evidence?.attempts ?? 0) + Number(status === 'VERIFIED'),
      language: state.language, reason: state.reason, suppressed: doc.suppressed, takeover: doc.takeover,
      operatorId: doc.operatorId, status, shipment: state.context.shipmentStatus,
      allowedActions: doc.takeover ? ['STOP'] : ['REATTEMPT', 'UPDATE_ADDRESS', 'PREPAID', 'RTO', 'STOP'],
      pendingAction: pending ? { date: pending.date, slot: pending.slot, action: pending.action ?? actionName[pending.operation] } : null,
      messages: await bound.repo.readMessages(conversationId) };
  }
  const operator = { detail, async takeover(id, args) {
    const bound = await lookup(id);
    return bound?.api.takeover(bound.scope, id, args);
  }, async reply(id, args) {
    const bound = await lookup(id);
    return bound?.api.reply(bound.scope, id, args);
  } };
  async function owned(row) {
    if (!row) return null;
    const result = await detail(row.conversationId);
    const live = await inventory.current(row.ownerHash);
    return live && live.generation === row.generation && live.conversationId === row.conversationId && result
      ? { ...result, ownerHash: row.ownerHash } : null;
  }
  async function start(args) {
    const row = await allocate(inventory, args, async allocation => {
      const { api, scope } = engine(allocation.generation, allocation);
      const result = await api.init(scope, { awb: allocation.awb, ndrId: allocation.ndrId, mode: 'sandbox' });
      return result.conversationId;
    });
    return owned(row);
  }
  async function history({ ownerHash, conversationId }) {
    const row = await inventory.current(ownerHash);
    return row?.conversationId === conversationId ? owned(row) : null;
  }
  async function message({ ownerHash, conversationId, text, requestId, addressDraft }) {
    const row = await inventory.begin(ownerHash, conversationId);
    if (!row) return null;
    let lifecycle = 'PENDING_RECONCILIATION';
    try {
      const { api, scope, repo } = engine(row.generation);
      const doc = await repo.load(conversationId);
      const pin = addressDraft && !doc.takeover && !doc.suppressed && !isStopCommand(text)
        ? await read({ operation: 'pin', pincode: addressDraft.pin }) : null;
      await api.turn(scope, { conversationId, text, requestId, addressDraft, serviceabilityEvidence: pin?.data });
      const result = await owned(row);
      if (result && pin) result.pinState = !pin.ok ? 'UNKNOWN' : pin.data.valid && pin.data.serviceable ? 'SERVICEABLE' : 'UNSERVICEABLE';
      if (result?.suppressed) lifecycle = 'RETIRED';
      else if (result?.status === 'VERIFIED') lifecycle = 'COMPLETED';
      else if (result?.status === 'FAILED') lifecycle = 'RETIRED';
      else if (result && !result.status) lifecycle = 'CLAIMED';
      return result;
    } finally { await inventory.end(row, lifecycle); }
  }
  const chat = Object.fromEntries(Object.entries({ start, history, message }).map(([kind, fn]) => [kind,
    async args => await limit(kind, args.ownerHash, args.ipHash) ? fn(args) : { limited: true }]));
  return { chat, operator, lookup };
}
