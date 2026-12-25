import { z } from 'zod';

const text = z.string().trim().min(1);
const awb = z.string().regex(/^[A-Za-z0-9_-]+$/);
const pin = z.string().regex(/^[0-9]{6}$/);
const timestamp = z.iso.datetime({ offset: true });
const attempt = z.strictObject({ date: z.iso.date(), slot: z.enum(['morning', 'afternoon', 'evening']) });
const address = z.strictObject({ line1: text, landmark: text, city: text, pincode: pin });
const existingAddress = z.object({ ...address.shape, landmark: z.string().nullish(), city: z.string().nullable() });
const payment = z.enum(['COD', 'PREPAID', 'PREPAID_PENDING']);
const common = { awb, brand: text, payment_mode: payment, cod_amount: z.number().nonnegative(), address: existingAddress };
// Object items are opaque. Accept only nonempty flat records and keep no fields.
const itemObject = z.custom(value => {
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const fields = Object.entries(value);
  return fields.length > 0 && fields.every(([key, field]) =>
    /^[A-Za-z][A-Za-z0-9_-]*$/.test(key) && !['constructor', 'prototype'].includes(key)
    && (typeof field === 'string' ? field.trim().length > 0 : Number.isFinite(field) || typeof field === 'boolean'));
}).transform(() => null);
const event = z.object({
  ...common, ndr_id: text, attempt_no: z.int().positive(), attempted_at: timestamp,
  reason_code: z.enum(['CUSTOMER_NOT_REACHABLE', 'ADDRESS_ISSUE', 'FUTURE_DELIVERY_REQUESTED', 'CUSTOMER_REFUSED', 'COD_NOT_READY']),
  courier_remark: z.string(), customer: z.object({ name: text, phone: text, preferred_language: text.nullable() }),
  items: z.array(z.union([text, itemObject])).transform(items => items.filter(item => item !== null)),
});
const page = z.int().positive();
export const syntheticReason = event.shape.reason_code;
export const syntheticEvent = event;
const list = z.object({ data: z.array(event).max(50), page, per_page: z.literal(50), total: z.int().nonnegative(), next_page: page.nullable() })
  .refine(row => {
    const remaining = row.total - (row.page - 1) * 50;
    return remaining >= 0 && row.data.length === Math.min(remaining, 50)
      && row.next_page === (remaining > 50 ? row.page + 1 : null);
  });
const lookup = z.object({
  data: z.tuple([event.extend({ status: text })]), page: z.literal(1), per_page: z.literal(1),
  total: z.literal(1), next_page: z.null(),
});
const state = {
  awb, status: z.enum(['NDR', 'REATTEMPT_SCHEDULED', 'RTO_CONFIRMED']),
  payment_mode: payment, address: existingAddress, next_attempt: attempt.nullable(), opted_out: z.boolean(),
};
const timelineEntry = z.object({
  at: timestamp, detail: z.string(), event: z.enum(['DELIVERY_FAILED', 'REATTEMPT_SCHEDULED',
    'ADDRESS_UPDATED', 'PAYMENT_LINK_SENT', 'RTO_CONFIRMED', 'CUSTOMER_OPTED_OUT']),
}).transform(({ at, event }) => ({ at, event }));
const shipment = z.object({ ...common, ...state, timeline: z.array(timelineEntry) });
const pinResult = z.object({ pincode: pin, valid: z.boolean(), serviceable: z.boolean() });
const result = z.object({ ...state, payment_link: z.url({ protocol: /^https$/ }).nullable() })
  .transform(({ payment_link, ...rest }) => ({ ...rest, payment_link_present: payment_link !== null }));

export const reattemptNote = 'Customer confirmed reattempt';
export const refusalReason = 'Customer confirmed refusal';
const bodies = {
  reattempt: attempt.extend({ note: z.literal(reattemptNote) }), address,
  'payment-mode': z.strictObject({ mode: z.literal('prepaid') }),
  rto: z.strictObject({ reason: z.literal(refusalReason) }), 'opt-out': z.strictObject({}),
};
const request = z.discriminatedUnion('operation', [
  z.strictObject({ operation: z.literal('open'), page }),
  z.strictObject({ operation: z.literal('lookup'), awb }),
  z.strictObject({ operation: z.literal('shipment'), awb }),
  z.strictObject({ operation: z.literal('pin'), pincode: pin }),
  ...Object.entries(bodies).map(([name, body]) => z.strictObject({ operation: z.literal(name), awb, body })),
]);

const failure = code => ({ ok: false, code });
export function encodeRequest(input) {
  const parsed = request.safeParse(input);
  if (!parsed.success) return failure('INVALID_REQUEST');
  const { operation, page, awb, pincode, body } = parsed.data;
  const path = `/v1/shipments/${encodeURIComponent(awb)}`;
  switch (operation) {
    case 'open': return { ok: true, method: 'GET', path: `/v1/ndr?status=open&page=${page}&per_page=50` };
    case 'lookup': return { ok: true, method: 'GET', path: `/v1/ndr?awb=${encodeURIComponent(awb)}` };
    case 'shipment': return { ok: true, method: 'GET', path };
    case 'pin': return { ok: true, method: 'GET', path: `/v1/pincodes/${pincode}` };
    default: return { ok: true, method: 'POST', path: `${path}/${operation}`, body };
  }
}

const errors = new Map([
  [401, ['UNAUTHORIZED']], [404, ['NOT_FOUND']], [500, ['INTERNAL']],
  [422, ['SUNDAY', 'BAD_DATE', 'BAD_SLOT', 'NOT_SERVICEABLE', 'BAD_MODE']],
]);
const envelope = z.object({ error: z.object({ code: z.string(), message: text }) });
const schemas = { open: list, lookup, shipment, pin: pinResult };

function matches({ operation, awb, page, pincode, body }, value) {
  if (operation === 'open') return value.page === page;
  if (operation === 'lookup') return value.data[0].awb === awb;
  if (operation === 'pin') return value.pincode === pincode;
  if (value.awb !== awb) return false;
  switch (operation) {
    case 'shipment': return true;
    case 'address': return Object.keys(body).every(key => body[key] === value.address[key]);
    case 'reattempt': return value.status === 'REATTEMPT_SCHEDULED' && value.next_attempt?.date === body.date && value.next_attempt.slot === body.slot;
    case 'payment-mode': return value.payment_mode === 'PREPAID_PENDING' && value.payment_link_present;
    case 'rto': return value.status === 'RTO_CONFIRMED';
    case 'opt-out': return value.opted_out;
    default: return false;
  }
}

// Success data is tenant-private. A POST echo is not read-back verification.
export function decodeResponse(input, status, json) {
  const parsed = request.safeParse(input);
  if (!parsed.success) return failure('INVALID_REQUEST');
  if (status !== 200) {
    const error = envelope.safeParse(json);
    const code = error.success && error.data.error.code;
    return failure(errors.get(status)?.includes(code) ? code : 'UNKNOWN_ERROR');
  }
  const decoded = (schemas[parsed.data.operation] ?? result).safeParse(json);
  return decoded.success && matches(parsed.data, decoded.data)
    ? { ok: true, data: decoded.data } : failure('MALFORMED_SUCCESS');
}
