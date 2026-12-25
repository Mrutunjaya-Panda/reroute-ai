import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { maintainDemo } from '../src/jobs/demo.js';
import { createTmsAdapter } from '../src/tms/adapter.js';
import { loadTmsConfig } from '../src/config/tms.js';
import { withMongo } from './support/mongo.js';
import { event, shipment } from './support/tms.js';

it('requires complete inventory, verifies synthetic result and freezes crash reservation', () => withMongo(async connection => {
  let page = 2;
  const sync = { checkpoint: () => ({ page }) };
  const repo = { tenantId: 'demo', count: () => 0, expire: vi.fn(), materialize: vi.fn() };
  const config = { ...loadTmsConfig(), demoApiKey: 'synthetic' };
  const fetchImpl = vi.fn((url, { body }) => Response.json({ ...event, ...JSON.parse(body) }, { status: 201 }));
  const adapter = createTmsAdapter(connection, { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) }, { config, fetchImpl });
  const create = reason => adapter.createSynthetic(config.demoApiKey, reason);
  const run = extra => maintainDemo({ connection, repo, sync, create, enabled: true,
    read: () => ({ event: { ...event, reason_code: 'CUSTOMER_NOT_REACHABLE', status: 'open' }, shipment }), ...extra });
  await run();
  page = null;
  await run({ repo: { ...repo, count: () => 2 } });
  await adapter.createSynthetic('private', event.reason_code);
  expect(fetchImpl).not.toHaveBeenCalled();
  expect(await run()).toBe(true);
  expect(repo.materialize).toHaveBeenCalledOnce();
  await expect(run({ read: () => { throw Error('crash'); } })).rejects.toThrow('crash');
  await Promise.all([run(), run()]);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
}));
