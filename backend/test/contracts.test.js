import { expect, it } from 'vitest';
import { encodeRequest, decodeResponse } from '../src/tms/contracts.js';
import { awb, event, lookup, pin, shipment, writes } from './support/tms.js';

const open = { operation: 'open', page: 1 };
const read = { operation: 'shipment', awb };
const find = { operation: 'lookup', awb };
const check = { operation: 'pin', pincode: pin.pincode };
const last = { ...lookup, data: [event], per_page: 50 };
const malformed = { ok: false, code: 'MALFORMED_SUCCESS' };

it.each([
  [open, '/v1/ndr?status=open&page=1&per_page=50', last], [find, `/v1/ndr?awb=${awb}`, lookup],
  [check, '/v1/pincodes/123456', pin], [read, `/v1/shipments/${awb}`, shipment],
])('encodes fixed GET and projects private state for %j', (input, path, json) => {
  expect(encodeRequest(input)).toEqual({ ok: true, method: 'GET', path });
  const expected = json === shipment ? { ...shipment, timeline: [{ at: event.attempted_at, event: 'DELIVERY_FAILED' }] } : json;
  expect(decodeResponse(input, 200, json)).toEqual({ ok: true, data: expected });
});

it.each([[open, last], [find, lookup]])('validates and discards opaque items for %j', (input, response) => {
  const decode = item => decodeResponse(input, 200, { ...response,
    data: [{ ...response.data[0], items: ['text', item] }] });
  expect(decode({ name: 'CANARY', quantity: 2 })).toEqual({ ok: true, data: { ...response,
    data: [{ ...response.data[0], items: ['text'] }] } });
  for (const item of [{}, [], null, false, 1, ' ', { name: ' ' }, { nested: {} }, { qty: Infinity },
    { constructor: 'x' }, { ['__proto__']: 'x' }, { '$key': 1 }]) expect(decode(item)).toEqual(malformed);
});

it('checks continuation metadata', () => {
  const first = { ...last, total: 51, next_page: 2, data: Array.from({ length: 50 }, (_, i) => ({ ...event, ndr_id: `N${i}` })) };
  expect(decodeResponse(open, 200, first).data).toEqual(first);
  expect(decodeResponse(open, 200, { ...first, next_page: null })).toEqual(malformed);
});

it.each(writes)('checks %s body and matching echo without payment URL', (operation, body, echo) => {
  const request = { operation, awb, body };
  expect(encodeRequest(request)).toEqual({ ok: true, method: 'POST', path: `/v1/shipments/${awb}/${operation}`, body });
  expect(encodeRequest({ ...request, body: { ...body, extra: 'CANARY' } }).ok).toBe(false);
  const { payment_link, ...safe } = echo;
  expect(decodeResponse(request, 200, echo)).toEqual({ ok: true, data: { ...safe, payment_link_present: Boolean(payment_link) } });
  expect(decodeResponse(request, 200, { ...echo, awb: 'OTHER' })).toEqual(malformed);
  expect(decodeResponse(request, 200, { ...shipment, payment_link: null })).toEqual(malformed);
});

it.each([
  { ...open, page: 0 }, { ...open, cursor: 'CANARY' }, { ...open, method: 'POST' }, { operation: 'webhooks' },
  { operation: 'constructor' }, { ...check, pincode: '12345' }, { operation: 'rto', awb, body: {} },
  ...['../a', '%2f', 'x?a', 'x#', 'x\\y', 'a&b', ''].map(awb => ({ ...read, awb })),
])('rejects unsafe request %#', input => {
  expect(encodeRequest(input)).toEqual({ ok: false, code: 'INVALID_REQUEST' });
});

it.each([
  [open, { ...last, data: [] }], [find, { ...lookup, data: [event] }], [find, { ...lookup, data: [{ ...lookup.data[0], awb: 'OTHER' }] }],
  [read, { ...shipment, timeline: [{ event: 'CANARY' }] }], [read, { ...shipment, awb: 'OTHER' }],
  [check, { ...pin, serviceable: 'true' }], [check, { ...pin, pincode: '654321' }], [read, null],
])('rejects malformed success %#', (input, json) => expect(decodeResponse(input, 200, json)).toEqual(malformed));

it.each([[401, 'UNAUTHORIZED'], [404, 'NOT_FOUND'], [500, 'INTERNAL'],
  ...['SUNDAY', 'BAD_DATE', 'BAD_SLOT', 'NOT_SERVICEABLE', 'BAD_MODE'].map(code => [422, code])])(
  'projects %i %s only', (status, code) => {
    expect(decodeResponse(read, status, { error: { code, message: 'CANARY' } })).toEqual({ ok: false, code });
    for (const error of [null, { code }, { code: 'CANARY', message: 'CANARY' }]) {
      expect(decodeResponse(read, status, { error })).toEqual({ ok: false, code: 'UNKNOWN_ERROR' });
    }
  });
