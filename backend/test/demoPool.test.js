import { describe, expect, it } from 'vitest';
import { createDemoPool } from '../src/db/demoPool.js';
import { createDemoAllocator } from '../src/demo/allocation.js';
import { withMongo } from './support/mongo.js';

const TENANT_A = 'a'.repeat(24);
const tenantFor = (scope) => scope.tenantId;

describe('demoPool & allocation', () => {
  it('materializes idempotently and enforces exclusive claims under contention', () =>
    withMongo(async (connection) => {
      const demoPool = await createDemoPool(connection, tenantFor);
      const allocator = createDemoAllocator({ demoPool });
      const scope = { tenantId: TENANT_A };
      const repo = demoPool.scoped(scope);

      const events = [
        { awb: 'SYNTH-D1', ndrId: 'NDR-D1', reasonCode: 'CUSTOMER_NOT_REACHABLE' },
        { awb: 'SYNTH-D2', ndrId: 'NDR-D2', reasonCode: 'ADDRESS_ISSUE' },
      ];
      expect(await repo.materialize(events)).toBe(2);
      expect(await repo.materialize(events)).toBe(0);

      const results = await Promise.all(
        Array.from({ length: 5 }, (_, i) => allocator.allocate(scope, { ownerHash: `owner-${i}` }))
      );
      const successes = results.filter((r) => r.ok);
      expect(successes).toHaveLength(2);
      expect(new Set(successes.map((r) => r.awb)).size).toBe(2);
    }));
});
