import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { loadTmsConfig } from '../config/tms.js';
import { createBudget } from '../db/budget.js';

export function createScheduler(connection, { dbNow, now = Date.now, wait = sleep, config = loadTmsConfig() } = {}) {
  const budget = createBudget(connection, { dbNow });
  return async function schedule({ token, bulk = false, latestMs, signal, guard }, send) {
    const id = randomUUID();
    const valid = () => !signal?.aborted && now() <= latestMs;
    if (!token || typeof token !== 'string' || !Number.isSafeInteger(latestMs) || !valid()) throw Error('Admission denied');
    let queued = false;
    let held = false;
    let delay = 0;
    try {
      while (valid()) {
        const state = await budget.poll(token, id, bulk, latestMs - now() + 1, config, !queued);
        held = state.sends.some(item => item.id === id);
        queued = state.queue.some(item => item.id === id);
        if (held) break;
        if (!queued || now() >= latestMs || state.cooldown - state.time > latestMs - now()) throw Error();
        await wait(Math.min(500, latestMs - now()), undefined, { signal });
      }
      if (!held || !valid() || (guard && await guard() !== true)) throw Error();
      const start = now();
      const state = await budget.confirm(token);
      const permit = state.sends.find(item => item.id === id);
      if (!permit || state.cooldown > state.time || !valid() ||
          state.time + (now() - start) >= permit.dispatchBy) throw Error();
      // No await between final lease check and synchronous initiation of fetch.
      return await send(ms => { delay = Math.max(delay, ms); });
    } catch {
      throw Error('Admission denied');
    } finally {
      try {
        if (held) await budget.finish(token, id, delay);
        else if (queued) await budget.cancel(token, id);
      } catch { throw Error('Admission unavailable'); }
    }
  };
}
