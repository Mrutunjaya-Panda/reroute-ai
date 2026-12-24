import { expect, it } from 'vitest';
import { createRunner } from '../src/jobs/runner.js';
import { createRecovery } from '../src/actions/recover.js';
import { intents, request, scenario } from './support/upstream.js';
import { awb, shipment } from './support/tms.js';

function tick(api) {
  return createRunner({ ...api, scope: api.jobScope, handlers: createRecovery(api), eligible: () => true, limit: 1 }).tick();
}
const rate = () => Response.json({}, { status: 429, headers: { 'Retry-After': '10' } });
const review = 'Requires human intervention';

it.each(['lost', 'malformed'])('reconciles %s accepted response by GET alone', mode =>
  scenario(async ({ first, remote, history }) => {
    remote.respond = () => {
      if (mode === 'lost') throw Error('synthetic');
      return Response.json({});
    };
    expect((await first.dispatch(request())).ok).toBe(true);
    expect(remote.calls).toBe(3);
    expect(remote.posts).toHaveLength(1);
    expect((await history()).map(row => row.status)).toEqual(['Pending', 'Submitted', 'Uncertain', 'Verified']);
  }));

it('respects persisted Retry-After and original bytes/key after restart', () =>
  scenario(async ({ first, remote, restart, queue, history }) => {
    remote.reject = rate;
    expect((await first.dispatch(request(intents[3]))).status).toBe('Retry scheduled');
    remote.reject = null;
    const second = await restart();
    expect((await tick(second)).pending).toBe(1);
    expect(+(await queue()).dueAt).toBe(remote.now() + 10000);
    remote.advance(9999);
    expect((await tick(second)).claimed).toBe(0);
    remote.advance(1);
    expect((await tick(second)).completed).toBe(1);
    expect(remote.posts).toEqual([remote.posts[0], { ...remote.posts[0], attempts: 2 }]);
    expect(remote.effects).toBe(1);
    expect((await history()).at(-1).status).toBe('Verified');
  }));

it.each(['500', 'network', 'stale', 'missing link'])('escalates %s without replay', mode =>
  scenario(async ({ first, remote, history, queue }) => {
    if (mode === '500') remote.reject = () => Response.json({}, { status: 500 });
    if (mode === 'network') remote.reject = () => { throw Error('lost'); };
    if (mode === 'stale') remote.get = () => Response.json(shipment);
    if (mode === 'missing link') remote.respond = () => Response.json({});
    const output = await first.dispatch(request(intents[mode === 'missing link' ? 2 : 3]));
    expect(output).toMatchObject({ ok: false, status: 'Uncertain' });
    for (let i = 0; i < 5; i++) {
      remote.advance();
      await tick(first);
    }
    expect((await queue()).status).toBe('completed');
    expect((await history()).at(-1).status).toBe(review);
    expect(remote.posts).toHaveLength(1);
  }));

it('keeps acknowledgement on deadline and verifies later without replay', () =>
  scenario(async ({ first, remote, history, restart }) => {
    remote.respond = () => { remote.advance(9000); };
    expect((await first.dispatch({ ...request(), deadlineMs: remote.now() + 8500 })).ok).toBe(false);
    expect((await history()).map(row => row.status)).toContain('Acknowledged');
    remote.advance();
    expect((await tick(await restart())).completed).toBe(1);
    expect((await history()).at(-1).status).toBe('Verified');
    expect(remote.posts).toHaveLength(1);
  }));

it('never uses a revoked credential for replay', () => scenario(async ({ first, reader, remote, history }) => {
  remote.reject = rate;
  await first.dispatch(request(intents[3]));
  await reader.db.collection('tms_credentials').updateOne({}, { $set: { status: 'revoked' } });
  remote.advance();
  expect((await tick(first)).completed).toBe(1);
  expect(remote.posts).toHaveLength(1);
  expect((await history()).at(-1).status).toBe(review);
}));

it('caps persisted attempts at five and never unsuppresses failed STOP', () =>
  scenario(async ({ first, remote, history }) => {
    remote.reject = rate;
    await first.dispatch(request(intents[4]));
    for (let i = 0; i < 6; i++) {
      remote.advance();
      await tick(first);
    }
    expect(remote.posts).toHaveLength(5);
    expect(new Set(remote.posts.map(p => p.key)).size).toBe(1);
    expect((await history()).at(-1).status).toBe(review);
    expect(await first.actions.suppressed(first.actionScope, awb)).toBe(true);
  }));

it('does not retry a terminal rejection', () => scenario(async ({ first, remote }) => {
  remote.reject = () => Response.json({}, { status: 422 });
  expect((await first.dispatch(request())).status).toBe('Failed');
  expect((await tick(first)).completed).toBe(1);
  expect(remote.posts).toHaveLength(1);
}));
