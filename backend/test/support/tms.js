export const awb = 'TEST_00000001';
export const pin = { pincode: '123456', valid: true, serviceable: true };
export const address = { line1: '42, Test Lane', city: 'Test City', landmark: 'Test Park', pincode: '123456' };
const base = { awb, brand: 'Example', payment_mode: 'COD', cod_amount: 10,
  address: { line1: '1, Sample Road', city: 'Test City', pincode: '123456' } };
const at = '2026-12-20T12:00:00Z';
export const event = { ...base, ndr_id: 'TEST-1', reason_code: 'ADDRESS_ISSUE', courier_remark: '',
  attempt_no: 1, attempted_at: at, items: ['Sample'],
  customer: { name: 'Example', phone: '0000000000', preferred_language: null } };
export const lookup = { data: [{ ...event, status: 'open' }], page: 1, per_page: 1, total: 1, next_page: null };
export const shipment = { ...base, next_attempt: null, status: 'NDR', opted_out: false,
  timeline: [{ at, event: 'DELIVERY_FAILED', detail: 'CANARY' }] };
const echo = { awb, status: 'NDR', next_attempt: null, address: base.address,
  payment_mode: 'COD', payment_link: null, opted_out: false };
const attempt = { date: '2026-12-25', slot: 'morning' };
export const writes = [
  ['reattempt', { ...attempt, note: 'Customer confirmed reattempt' }, { ...echo, status: 'REATTEMPT_SCHEDULED', next_attempt: attempt }],
  ['address', address, { ...echo, address }],
  ['payment-mode', { mode: 'prepaid' }, { ...echo, payment_mode: 'PREPAID_PENDING', payment_link: 'https://example.invalid/CANARY' }],
  ['rto', { reason: 'Customer confirmed refusal' }, { ...echo, status: 'RTO_CONFIRMED' }],
  ['opt-out', {}, { ...echo, opted_out: true }],
];
