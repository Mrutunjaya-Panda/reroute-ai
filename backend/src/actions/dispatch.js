import { validateIntent } from '../tms/intent.js';
import { matchEvidence, snapshot } from './evidence.js';
import { loadTmsConfig } from '../config/tms.js';

const denied = { ok: false, status: 'Unavailable' };
const review = 'Requires human intervention';
const terminal = new Set(['Verified', 'Failed', review]);

// Normalize the local portion only. PIN and COD are checked against fresh GETs below.
function normalize(intent, now) {
  const result = validateIntent(intent, { now: () => new Date(now()) });
  if (result.ok) return result.body;
  if (result.code === 'INELIGIBLE') return { mode: 'prepaid' };
  if (result.code === 'PIN_UNVERIFIED') {
    const { house, line, city, landmark, pincode } = intent;
    return { line1: `${house.trim()}, ${line.trim()}`, city: city.trim(), landmark: landmark.trim(), pincode };
  }
  throw Error('Invalid intent');
}

// Pass authorizeWrite to the one shared adapter, then bind trusted per-tenant scopes.
export function createDispatch({ connection, tenantFor, actions, eligible, now = Date.now, config = loadTmsConfig() }) {
  const guards = new WeakMap();
  const rows = connection.db.collection('actions');
  async function authorizeWrite(request) {
    const guard = guards.get(request.permit);
    if (!guard || !await guard()) return null;
    return actions.authorizeWrite(request);
  }

  function bind({ registration, actionScope, credentialScope, jobScope }) {
    const tenantId = tenantFor(actionScope, 'actions', 'write');
    if (tenantFor(credentialScope, 'credentials', 'use') !== tenantId ||
        tenantFor(jobScope, 'jobs', 'write') !== tenantId) throw Error('Scope mismatch');
    // Only the evidence and lifecycle metadata omitted by the public action view.
    const inspect = _id => rows.findOne({ tenantId, _id }, { projection: {
      status: 1, dueAt: 1, leaseUntil: 1, baseline: 1, linkPresent: 1, attempts: 1, confirmationId: 1,
      link: 1, operation: 1, version: 1, awb: 1,
    } });

    async function process(actionId, { deadlineMs, signal, guard = () => true, final = false }) {
      const current = await inspect(actionId);
      if (!current || terminal.has(current.status) || current.dueAt > new Date(now())) return;
      const claim = await actions.claim(actionScope, actionId);
      if (!claim || claim.dueAt > new Date(now())) return;
      const { permit, input, version } = claim;
      const { operation, awb, body } = input;
      const stop = operation === 'opt-out';
      let status = claim.status;
      async function move(to, options) {
        await actions.transition(permit, status, to, options);
        status = to;
      }
      async function call(request) {
        if (signal?.aborted || now() >= deadlineMs || !await guard()) return denied;
        try {
          return await registration.dispatch(credentialScope, { tenantId, version }, {
            input: request, deadlineMs, signal, permit,
          });
        } catch { return { ...denied, unavailable: true }; }
      }
      const read = () => call({ operation: 'shipment', awb });
      async function allowed() {
        if (!await guard() || signal?.aborted) return false;
        if (!stop && await eligible({ tenantId, actionId, awb, operation }) !== true) return false;
        if (!stop && current.confirmationId?.startsWith('confirm:')) {
          const conversationId = current.confirmationId.split(':')[1];
          if (!await connection.db.collection('conversations').findOne({ tenantId, conversationId,
            takeover: false, suppressed: false, step: { $in: ['DISPATCH', 'PENDING'] } })) return false;
        }
        if (operation === 'reattempt' && !validateIntent({ operation, confirmed: true, date: body.date, slot: body.slot },
          { now: () => new Date(now()) }).ok) return false;
        return now() < deadlineMs;
      }

      const unavailable = result => {
        if (final || result.unavailable || [401, 404, 422].includes(result.status)) return move(review);
      };
      if (status === 'Pending' || status === 'Retry scheduled') {
        const baseline = await read();
        if (!baseline.ok) return unavailable(baseline);
        if (!claim.hasBaseline) await actions.captureBaseline(permit, baseline.data);
        else if ((await inspect(actionId)).baseline.hash !== snapshot(awb, baseline.data)?.hash) return move(review);
        if (!stop && (baseline.data.opted_out || baseline.data.status !== 'NDR' ||
            (operation === 'payment-mode' && baseline.data.payment_mode !== 'COD'))) return move('Failed');
        if (operation === 'address') {
          const pin = await call({ operation: 'pin', pincode: body.pincode });
          if (!pin.ok) return unavailable(pin);
          if (!pin.data.valid || !pin.data.serviceable || pin.data.pincode !== body.pincode) return move('Failed');
        }
        guards.set(permit, allowed);
        let result;
        try { result = await call(input); } finally { guards.delete(permit); }
        if ((await inspect(actionId)).status !== 'Submitted') return unavailable(result);
        status = 'Submitted';
        if (result.ok) await move('Acknowledged', { acknowledgement: result.data });
        else if (result.status === 429) {
          if (final || result.retry.action === 'stop' || (!stop && await actions.suppressed(actionScope, awb))) {
            return move(review);
          }
          return move('Retry scheduled', { dueAt: new Date(result.retry.notBeforeMs) });
        } else if ([401, 404, 422].includes(result.status)) return move('Failed');
        else await move('Uncertain');
      }

      const evidence = await read();
      const readBack = evidence.data;
      const row = await inspect(actionId);
      const suppressed = await actions.suppressed(actionScope, awb);
      const verified = matchEvidence(input, row.baseline, readBack, { suppressed, linkPresent: row.linkPresent });
      await move(verified ? 'Verified' : 'Uncertain', { readBack });
      if (!verified) await unavailable(evidence);
    }

    async function prepare({awb,intent,confirmationId,version,link,session}) {
      const input = { awb, operation: intent.operation, body: normalize(intent, now) };
      const {actionId}=await actions.confirm(actionScope,jobScope,{confirmationId,version,input,link,session});
      return {actionId,confirmationId,revision:link?.revision};
    }

    async function dispatch({ awb, intent, confirmationId, version, deadlineMs = Infinity, signal, execution }) {
      try {
        const end = Math.min(deadlineMs, now() + config.callerBudgetMs);
        const {actionId}=execution ?? await prepare({awb,intent,confirmationId,version});
        if (execution && (await inspect(actionId))?.confirmationId!==confirmationId) return denied;
        await process(actionId, { deadlineMs: end, signal });
        const { status } = await inspect(actionId);
        return { ok: status === 'Verified' && now() < end && !signal?.aborted, actionId, status };
      } catch { return { ...denied }; }
    }
    return { prepare, dispatch, process, inspect, now, config };
  }
  return { authorizeWrite, bind };
}
