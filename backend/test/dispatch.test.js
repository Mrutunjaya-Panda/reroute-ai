import { expect, it } from 'vitest';
import { scenario, intents, request } from './support/upstream.js';
import { shipment } from './support/tms.js';

it.each(intents)('persists $operation before transport and verifies only after GET', intent =>
  scenario(async ({ first, remote, history, queue }) => {
    const result = await first.dispatch(request(intent));
    expect(result).toMatchObject({ ok: true, status: 'Verified' });
    expect(remote.posts).toMatchObject([{ status: 'Submitted', attempts: 1 }]);
    expect((await history()).map(row => row.status)).toEqual(['Pending', 'Submitted', 'Acknowledged', 'Verified']);
    expect((await queue()).payload.ref).toBe(result.actionId);
    expect(await first.dispatch(request(intent))).toEqual(result);
    expect(remote.posts).toHaveLength(1);
  }));

it.each(intents)('rejects stale $operation read-back', intent => scenario(async ({ first, remote, queue }) => {
  remote.get = () => Response.json(shipment);
  expect(await first.dispatch(request(intent))).toMatchObject({ ok: false, status: 'Uncertain' });
  expect((await queue()).status).toBe('pending');
}));

it('does no upstream I/O on invalid or changed confirmation', () => scenario(async ({ first, remote }) => {
  expect((await first.dispatch(request({ ...intents[0], confirmed: false }))).ok).toBe(false);
  expect(remote.calls).toBe(0);
  expect((await first.dispatch(request())).ok).toBe(true);
  remote.calls = 0;
  expect((await first.dispatch(request(intents[3]))).ok).toBe(false);
  expect(remote.calls).toBe(0);
}));

it.each([{ valid: false }, { serviceable: false }, { pincode: '888888' }])('gates PIN %j', delta =>
  scenario(async ({ first, remote }) => {
    remote.pin = { ...remote.pin, ...delta };
    expect((await first.dispatch(request(intents[1]))).ok).toBe(false);
    expect(remote.posts).toHaveLength(0);
  }));

it.each(['midnight', 'takeover', 'STOP'])('fences %s after admission', change => scenario(async ({ first, remote }) => {
  remote.eligible = async () => {
    if (change === 'midnight') remote.advance(1001);
    if (change === 'STOP') await first.actions.confirm(first.actionScope, first.jobScope, {
      confirmationId: 'stop', version: 1, input: { operation: 'opt-out', awb: shipment.awb, body: {} },
    });
    return change !== 'takeover';
  };
  expect((await first.dispatch(request())).ok).toBe(false);
  expect(remote.posts).toHaveLength(0);
}));
