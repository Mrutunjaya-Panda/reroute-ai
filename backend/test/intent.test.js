import { expect, it } from 'vitest';
import { validateIntent } from '../src/tms/intent.js';
import { encodeRequest } from '../src/tms/contracts.js';
import { awb, pin, writes } from './support/tms.js';

const evidence = { pin, paymentMode: 'COD', now: () => new Date('2026-12-24T18:29:59.999Z') };
const inputs = {
  address: { operation: 'address', confirmed: true, house: ' 42 ', line: 'Test Lane', landmark: 'Test Park', city: 'Test City', pincode: '123456' },
  reattempt: { operation: 'reattempt', confirmed: true, date: '2026-12-25', slot: 'morning' },
  'payment-mode': { operation: 'payment-mode', confirmed: true, mode: 'prepaid' },
  rto: { operation: 'rto', confirmed: true, reasonCode: 'CUSTOMER_REFUSED' },
  'opt-out': { operation: 'opt-out', trigger: 'STOP' },
};
const invalid = { ok: false, code: 'INVALID_INTENT' };

it.each(writes)('canonical %s has only approved wire fields', (operation, body) => {
  const input = inputs[operation];
  const { ok, ...request } = validateIntent(input, evidence);
  expect(ok).toBe(true);
  expect(request).toEqual({ operation, body });
  expect(encodeRequest({ ...request, awb }).body).toEqual(body);
  for (const key of Object.keys(input)) {
    const incomplete = { ...input };
    delete incomplete[key];
    expect(validateIntent(incomplete, evidence)).toEqual(invalid);
  }
  for (const key of ['note', 'reason', 'paymentMode', 'pin']) {
    expect(validateIntent({ ...input, [key]: 'CANARY' }, evidence)).toEqual(invalid);
  }
  expect(validateIntent({ ...input, confirmed: false }, evidence)).toEqual(invalid);
});

it.each([
  ['house', ' '], ['line', ''], ['landmark', '\n'], ['city', '  '], ['city', 'Test\nCANARY'],
  ['pincode', '12345'], ['pincode', '1234567'], ['pincode', '１２３４５６'], ['pincode', 123456],
])('rejects incomplete address %#', (key, value) => {
  expect(validateIntent({ ...inputs.address, [key]: value }, evidence)).toEqual(invalid);
});

it.each([
  [undefined, 'PIN_UNVERIFIED'], [{ ...pin, pincode: '111111' }, 'PIN_UNVERIFIED'],
  [{ ...pin, valid: 'true' }, 'PIN_UNVERIFIED'], [{ ...pin, serviceable: 1 }, 'PIN_UNVERIFIED'],
  [{ ...pin, valid: false, serviceable: false }, 'INVALID_PIN'], [{ ...pin, valid: false }, 'INVALID_PIN'],
  [{ ...pin, serviceable: false }, 'NOT_SERVICEABLE'],
])('distinguishes PIN failures %#', (pin, code) => {
  expect(validateIntent(inputs.address, { pin })).toEqual({ ok: false, code });
});

it('rechecks both inclusive limits across IST midnight', () => {
  const schedule = (date, context) => validateIntent({ ...inputs.reattempt, date }, context);
  const midnight = { now: () => new Date('2026-12-24T18:30:00Z') };
  expect(schedule('2026-12-24', evidence).ok).toBe(true);
  expect(schedule('2026-12-24', midnight).code).toBe('BAD_DATE');
  expect(schedule('2026-12-27', evidence).code).toBe('SUNDAY');
  expect(schedule('2026-12-28', evidence).code).toBe('BAD_DATE');
  expect(schedule('2026-12-28', midnight).ok).toBe(true);
});

it.each(['morning', 'afternoon', 'evening'])('allows %s across year end', slot => {
  const input = { ...inputs.reattempt, date: '2027-01-01', slot };
  expect(validateIntent(input, { now: () => new Date('2026-12-29T10:00:00Z') }).ok).toBe(true);
});

it.each([
  { ...inputs.reattempt, date: '2026-02-29' }, { ...inputs.reattempt, date: '2026-12-25T00:00Z' },
  { ...inputs.reattempt, slot: '9am' }, { ...inputs.rto, reasonCode: 'CANARY' },
  { ...inputs['opt-out'], trigger: 'pause' }, { ...inputs['payment-mode'], mode: 'cod' },
])('rejects invalid policy value %#', input => expect(validateIntent(input, evidence)).toEqual(invalid));

it.each(['PREPAID', 'PREPAID_PENDING', undefined])('blocks non-COD payment %#', paymentMode => {
  expect(validateIntent(inputs['payment-mode'], { paymentMode })).toEqual({ ok: false, code: 'INELIGIBLE' });
});
