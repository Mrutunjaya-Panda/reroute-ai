import { allocate } from '../demo/allocation.js';
import { resolveBrandConfig } from '../config/brand.js';
import { evidenceFor, operations } from '../db/operations.js';
import { metrics } from './metrics.js';
import { dateWindow } from '../db/metrics.js';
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
// Only exact synthetic phrases, after safety/STOP checks. Keep the customer's
// original script in history. Never turn partial matches into confirmations.
const phrases = new Map([['हाँ','yes'],['ஆம்','yes'],['नहीं','no'],['வேண்டாம்','no'],
  ['कल सुबह','tomorrow morning'],['நாளை காலை','tomorrow morning'],['आज शाम','today evening'],['இன்று மாலை','today evening']]);
export const sandboxNlu = nlu => ({ interpret: args => nlu.interpret({ ...args, text: phrases.get(args.text.trim()) ?? args.text }) });
export function browserServices({ connection, tenantId, inventory, engine, read, limit, now, secret, meter, prices }) {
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
    const brand = resolveBrandConfig(state.context.brand);
    const pending = state.step === 'CONFIRMATION' && state.pendingAction;
    const evidence = await evidenceFor(connection.db, tenantId, state.context.awb, conversationId);
    const status = evidence.status ?? (state.confirmed ? 'PENDING' : null);
    return { conversationId, revision: doc.revision + evidence.sequence, decision: evidence.decision, timeline: evidence.timeline,
      ndrId: state.context.ndrId, attemptedAt: state.context.attemptedAt, brandId: brand.brandId,
      allowedLanguages: brand.allowedLanguages,
      intent: state.pendingAction?.action ?? actionName[state.pendingAction?.operation], pinState: state.proposal?.pin?.serviceable === true ? 'SERVICEABLE' : null,
      language: state.language, reason: state.reason, suppressed: doc.suppressed, takeover: doc.takeover,
      operatorId: doc.operatorId, status, shipment: state.context.shipmentStatus,
      allowedActions: doc.takeover || state.confirmed ? ['STOP'] : ['REATTEMPT', 'STOP',
        ...(state.reason === 'ADDRESS_ISSUE' ? ['UPDATE_ADDRESS'] : []), ...(state.reason === 'CUSTOMER_REFUSED' ? ['RTO'] : []),
        ...(state.reason === 'COD_NOT_READY' && state.context.paymentMode === 'COD' ? ['PREPAID'] : [])]
        .filter(action => brand.allowedActions.includes(action)),
      pendingAction: pending ? { date: pending.date, slot: pending.slot, action: pending.action ?? actionName[pending.operation] } : null,
      messages: await bound.repo.readMessages(conversationId) };
  }
  const ops = operations({ db: connection.db, tenantId, demo: !!inventory, secret, detail, now });
  const operator = { ...ops, detail, async health() {
    const health = await ops.health();
    return inventory?.capacity ? { ...health, demoCapacity: await inventory.capacity() } : health;
  }, async metrics(query) {
    const window = dateWindow(query, now());
    if (!window) return null;
    return metrics(await ops.cohort(window), window, await meter.totals(window), prices);
  }, async takeover(id, args) {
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
      if (addressDraft?.sameArea) {
        if (!inventory || doc.takeover || doc.suppressed || isStopCommand(text) || doc.state.reason !== 'ADDRESS_ISSUE') {
          addressDraft = null;
        } else {
          const shipment = await read({ operation: 'shipment', awb: row.awb });
          const data = shipment?.data;
          if (!shipment?.ok || data.awb !== row.awb || data.status !== 'NDR' || data.opted_out !== false ||
              data.next_attempt !== null || !data.address?.city || data.address.city !== doc.state.context.city) return null;
          addressDraft = { ...addressDraft, pin: data.address.pincode };
          delete addressDraft.sameArea;
        }
      }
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
