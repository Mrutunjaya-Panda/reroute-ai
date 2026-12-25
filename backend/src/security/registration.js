import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';
import { createIdentityRegistry } from '../db/identity.js';

// Caller supplies trusted configuration, never request-derived demo credentials.
export async function createRegistration(connection, { adapter, tenantFor, DEMO_TMS_API_KEY, authorizeRotation }) {
  const { vault } = adapter;
  // Keep the AWB/deadline specific to this invocation even for simultaneous uses of one key.
  const context = new AsyncLocalStorage();
  async function verify(key, { role, tenantId }) {
    const { awb, deadlineMs, owner, version } = context.getStore();
    if ((role === 'DEMO') !== (key === DEMO_TMS_API_KEY)) return;
    if (tenantId && await authorizeRotation?.(owner, {
      tenantId, version, role, fingerprint: vault.fingerprint(key),
    }) !== true) return;

    let verified;
    if (role === 'DEMO') verified = await adapter.bootstrap(key, deadlineMs);
    else {
      // Non-persistent envelope: use the same validated dispatch and quota as a bound read.
      const id = () => randomBytes(12).toString('hex');
      const transient = { tenantId: id(), credentialId: id(), version: 1 };
      const result = await vault.dispatch(transient, vault.seal(transient, key), {
        input: { operation: 'shipment', awb }, deadlineMs,
      });
      verified = result.ok;
    }
    return { verified, role, tenantId };
  }

  const { bootstrap, workers, scoped } = await createIdentityRegistry(connection, { tenantFor, vault, verify });
  return Object.freeze({
    async createSynthetic(scope, reason) {
      if (!(await scoped.reference(scope)).isDemo) throw Error('Demo only');
      return adapter.createSynthetic(DEMO_TMS_API_KEY, reason);
    },
    evaluator: (key, awb, deadlineMs) => context.run({ awb, deadlineMs }, () => bootstrap.register(key, 'EVALUATOR')),
    demo: deadlineMs => context.run({ deadlineMs }, () => bootstrap.register(DEMO_TMS_API_KEY, 'DEMO')),
    rotate(scope, { tenantId, version }, { key, owner, awb, deadlineMs }) {
      return context.run({ owner, version, awb, deadlineMs }, () => scoped.rotate(scope, { tenantId, version }, key));
    },
    workers, reference: scoped.reference, dispatch: scoped.dispatch,
  });
}
