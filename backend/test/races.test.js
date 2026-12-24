import { expect, it } from 'vitest';
import { createRunner } from '../src/jobs/runner.js';
import { createRecovery } from '../src/actions/recover.js';
import { intents, request, scenario } from './support/upstream.js';

const tick = api => createRunner({ ...api, scope: api.jobScope, handlers: createRecovery(api),
  eligible: () => true, limit: 1 }).tick();
const counts = remote => [remote.posts.length, remote.effects];
const rto = request(intents[3]);

it('races confirmations across clients without upstream deduplication', () =>
  scenario(async ({ first, restart, remote, history, reader }) => {
    const second = await restart();
    const results = await Promise.all([first.dispatch(rto), second.dispatch(rto)]);
    expect(results.some(result => result.ok)).toBe(true);
    expect(new Set(results.map(result => result.actionId)).size).toBe(1);
    expect((await second.dispatch(request())).ok).toBe(false);
    expect(counts(remote)).toEqual([1, 1]);
    expect(await reader.db.collection('jobs').countDocuments()).toBe(1);
    expect((await history()).map(row => row.status)).toEqual(['Pending', 'Submitted', 'Acknowledged', 'Verified']);
  }));

it('races evaluator and duplicate worker ticks on a pending confirmation', () =>
  scenario(async ({ first, restart, remote, history, queue }) => {
    const second = await restart();
    await first.dispatch({ ...rto, deadlineMs: remote.now() });
    remote.advance();
    const [, a, b] = await Promise.all([first.dispatch(rto), tick(second), tick(first)]);
    expect(a.claimed + b.claimed).toBe(1);
    remote.advance();
    await tick(second);
    expect((await queue()).status).toBe('completed');
    expect(counts(remote)).toEqual([1, 1]);
    expect((await history()).at(-1).status).toBe('Verified');
  }));

it('fences a delayed old owner after lease expiry and GET-only takeover', () =>
  scenario(async ({ first, restart, remote, history }) => {
    const second = await restart();
    const applied = Promise.withResolvers();
    const release = Promise.withResolvers();
    remote.respond = () => { applied.resolve(); return release.promise; };
    const old = first.dispatch(rto);
    await applied.promise;
    try {
      expect((await second.dispatch(request())).ok).toBe(false);
      remote.advance();
      expect((await tick(second)).completed).toBe(1);
    } finally { release.resolve(); }
    expect((await old).ok).toBe(false);
    expect(counts(remote)).toEqual([1, 1]);
    expect((await history()).map(row => row.status)).toEqual(['Pending', 'Submitted', 'Verified']);
  }));

it.each(['beforeSend', 'respond', 'afterRead'])('recreates service after disconnect at %s', point =>
  scenario(async ({ first, restart, remote, history, queue }) => {
    remote[point] = async () => {
      delete remote[point];
      await first.connection.close();
      throw Error('simulated crash');
    };
    expect((await first.dispatch(rto)).ok).toBe(false);
    const gap = point === 'beforeSend';
    expect((await history()).at(-1).status).toBe(point === 'afterRead' ? 'Acknowledged' : 'Submitted');
    const next = await restart();
    for (let i = 0; i < 5; i++) {
      remote.advance();
      await tick(next);
    }
    expect(counts(remote)).toEqual(gap ? [0, 0] : [1, 1]);
    expect((await queue()).status).toBe('completed');
    expect((await history()).at(-1).status).toBe(gap ? 'Requires human intervention' : 'Verified');
  }));
