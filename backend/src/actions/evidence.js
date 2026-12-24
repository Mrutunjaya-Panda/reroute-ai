import { createHash } from 'node:crypto';
import { z } from 'zod';

const events = z.array(z.object({ at: z.iso.datetime({ offset: true }), event: z.enum([
  'DELIVERY_FAILED', 'REATTEMPT_SCHEDULED', 'ADDRESS_UPDATED', 'PAYMENT_LINK_SENT',
  'RTO_CONFIRMED', 'CUSTOMER_OPTED_OUT',
]) }));

// Hash only the decoded event/time prefix. No detail strings, addresses or links.
export function snapshot(awb, shipment) {
  if (!shipment || shipment.awb !== awb) return null;
  const parsed = events.safeParse(shipment.timeline);
  if (!parsed.success) return null;
  const timeline = parsed.data;
  return { count: timeline.length, last: timeline.at(-1)?.at ?? null,
    hash: createHash('sha256').update(JSON.stringify(timeline)).digest('hex') };
}

// Plan 6 exposes link presence on the POST result, not on shipment GET.
export function linkAcknowledged(input, result) {
  return input.operation === 'payment-mode' && result?.awb === input.awb
    && result.payment_mode === 'PREPAID_PENDING' && result.payment_link_present === true;
}

export function matchEvidence(input, baseline, shipment, { suppressed, linkPresent } = {}) {
  const { operation, awb, body } = input;
  const current = snapshot(awb, shipment);
  if (!baseline || !current || current.count !== baseline.count + 1) return false;
  const prefix = snapshot(awb, { awb, timeline: shipment.timeline.slice(0, -1) });
  if (prefix.hash !== baseline.hash || (baseline.last && Date.parse(current.last) <= Date.parse(baseline.last))) return false;
  const event = shipment.timeline.at(-1).event;
  switch (operation) {
    case 'reattempt': return event === 'REATTEMPT_SCHEDULED' && shipment.status === event
      && shipment.next_attempt?.date === body.date && shipment.next_attempt?.slot === body.slot;
    case 'address': return event === 'ADDRESS_UPDATED' && shipment.status === 'NDR'
      && ['line1', 'landmark', 'city', 'pincode'].every(key => typeof body[key] === 'string' && shipment.address?.[key] === body[key]);
    case 'payment-mode': return event === 'PAYMENT_LINK_SENT' && shipment.status === 'NDR'
      && shipment.payment_mode === 'PREPAID_PENDING' && (shipment.payment_link_present ?? linkPresent) === true;
    case 'rto': return event === 'RTO_CONFIRMED' && shipment.status === event;
    case 'opt-out': return event === 'CUSTOMER_OPTED_OUT' && shipment.opted_out === true && suppressed === true;
    default: return false;
  }
}
