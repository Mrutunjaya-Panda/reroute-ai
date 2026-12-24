import { expect, it } from 'vitest';
import { decodeResponse } from '../src/tms/contracts.js';
import { linkAcknowledged, matchEvidence, snapshot } from '../src/actions/evidence.js';

const awb = 'SYNTHETIC';
const address = { line1: 'Sample', landmark: 'Park', city: 'Test', pincode: '123456' };
const attempt = { date: '2026-12-25', slot: 'morning' };
const old = { at: '2026-12-24T00:00:00Z', event: 'DELIVERY_FAILED', detail: '' };
const base = { awb, status: 'NDR', timeline: [old], brand: 'Sample', payment_mode: 'COD', cod_amount: 100,
  address, next_attempt: null, opted_out: false };
const baseline = snapshot(awb, base);
const cases = [
  ['reattempt', attempt, 'REATTEMPT_SCHEDULED', { status: 'REATTEMPT_SCHEDULED', next_attempt: attempt }, { next_attempt: null }],
  ['address', address, 'ADDRESS_UPDATED', {}, { address: { ...address, landmark: 'Changed' } }],
  ['payment-mode', { mode: 'prepaid' }, 'PAYMENT_LINK_SENT', { payment_mode: 'PREPAID_PENDING' }, { payment_mode: 'PREPAID' }],
  ['rto', {}, 'RTO_CONFIRMED', { status: 'RTO_CONFIRMED' }, { status: 'NDR' }],
  ['opt-out', {}, 'CUSTOMER_OPTED_OUT', { opted_out: true }, { opted_out: false }],
];

it.each(cases)('matches only fresh, unambiguous decoded %s evidence', (operation, body, event, fields, contradiction) => {
  const input = { operation, body, awb };
  const next = { event, at: '2026-12-24T00:01:00Z', detail: 'ignored' };
  const { data } = decodeResponse({ operation: 'shipment', awb }, 200, { ...base, ...fields, timeline: [old, next] });
  const context = { suppressed: operation === 'opt-out', linkPresent: true };
  const matches = change => matchEvidence(input, baseline, { ...data, ...change }, context);
  expect(matches({})).toBe(true);
  expect(matches(contradiction)).toBe(false);
  expect(matches({ awb: 'OTHER' })).toBe(false);
  expect(matches({ timeline: [] })).toBe(false);
  expect(matches({ timeline: [old, { ...next, at: old.at }] })).toBe(false);
  expect(matches({ timeline: [old, next, next] })).toBe(false);
  expect(matches({ timeline: [next, next] })).toBe(false);
  expect(matchEvidence(input, snapshot(awb, data), data, context)).toBe(false);
  expect(matchEvidence(input, null, data, context)).toBe(false);
  if (['payment-mode', 'opt-out'].includes(operation)) expect(matchEvidence(input, baseline, data)).toBe(false);
});

it('requires same-target pending link acknowledgement, never payment completion', () => {
  const input = { operation: 'payment-mode', awb, body: { mode: 'prepaid' } };
  const { data } = decodeResponse(input, 200, { ...base, payment_mode: 'PREPAID_PENDING', payment_link: 'https://example.invalid/test' });
  expect(linkAcknowledged(input, data)).toBe(true);
  expect(linkAcknowledged(input, { ...data, awb: 'OTHER' })).toBe(false);
  expect(linkAcknowledged(input, { ...data, payment_link_present: false })).toBe(false);
  expect(linkAcknowledged(input, { ...data, payment_mode: 'PREPAID' })).toBe(false);
});
