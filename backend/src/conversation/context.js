import { normalizePreferredLanguage } from './language.js';

const VALID_NDR_REASONS = Object.freeze([
  'CUSTOMER_NOT_REACHABLE',
  'ADDRESS_ISSUE',
  'FUTURE_DELIVERY_REQUESTED',
  'CUSTOMER_REFUSED',
  'COD_NOT_READY',
]);

export class ContextUnavailableError extends Error {
  constructor(message = 'Shipment or NDR context unavailable') {
    super(message);
    this.name = 'ContextUnavailableError';
  }
}

export function createContextLoader(readTms) {
  if (typeof readTms !== 'function') {
    throw new Error('readTms callback is required');
  }

  async function load({ awb, ndrId = null, deadlineMs, signal } = {}) {
    if (typeof awb !== 'string' || !awb.trim()) {
      throw new ContextUnavailableError('Missing AWB');
    }

    const lookupRes = await readTms({ operation: 'ndr-lookup', awb, deadlineMs, signal });
    const events = Array.isArray(lookupRes?.events) ? lookupRes.events
      : Array.isArray(lookupRes?.data?.events) ? lookupRes.data.events
        : Array.isArray(lookupRes) ? lookupRes : [];

    const event = ndrId
      ? events.find((e) => e?.ndr_id === ndrId || e?.ndrId === ndrId)
      : events[0];

    if (!event) {
      throw new ContextUnavailableError('No matching NDR event');
    }

    const reasonCode = event.reason_code ?? event.reasonCode;
    if (!VALID_NDR_REASONS.includes(reasonCode)) {
      throw new ContextUnavailableError('Unsupported NDR reason code');
    }

    const shipmentRes = await readTms({ operation: 'shipment', awb, deadlineMs, signal });
    const shipment = shipmentRes?.shipment ?? shipmentRes?.data ?? shipmentRes ?? {};

    return Object.freeze({
      awb: awb.trim(),
      ndrId: String(event.ndr_id ?? event.ndrId),
      reasonCode,
      attemptedAt: event.attempted_at ?? event.attemptedAt ?? null,
      attemptNo: Number(event.attempt_no ?? event.attemptNo ?? 1),
      preferredLanguage: normalizePreferredLanguage(shipment.preferred_language ?? shipment.preferredLanguage),
      brand: shipment.brand ?? null,
      city: shipment.city ?? null,
      paymentMode: shipment.payment_mode ?? shipment.paymentMode ?? 'PREPAID',
      codAmount: Number(shipment.cod_amount ?? shipment.codAmount ?? 0),
      optedOut: Boolean(shipment.opted_out ?? shipment.optedOut ?? false),
      shipmentStatus: shipment.status ?? 'NDR',
    });
  }

  return Object.freeze({ load });
}
