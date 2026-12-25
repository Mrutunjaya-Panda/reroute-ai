import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { loadTmsConfig } from '../src/config/tms.js';
import { createActions } from '../src/db/actions.js';
import { createJobs } from '../src/db/jobs.js';
import { createDispatch } from '../src/actions/dispatch.js';
import { createRegistration } from '../src/security/registration.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { createTmsAdapter } from '../src/tms/adapter.js';
import { validateIntent } from '../src/tms/intent.js';

function check(ok) { if (!ok) throw Error('Stopped'); }

// Compose only the synchronous runtime services. Starting the server runtime
// would unconditionally wake its runner, including on a Mongo reconnect.
async function session(connection, config, fetchImpl, target, write, recover, counts) {
  const { awb, missing, pincode, intent } = target;
  const sign = value => createHmac('sha256', config.fingerprintKey).update(JSON.stringify(value)).digest('hex');
  const binding = sign([target, config.demoApiKey, config.encryptionKey]);
  const guard = connection.db.collection('smokeGuard', { writeConcern: { w: 'majority', j: true } });
  const _id = 'phase2';
  // Reserve the entire sequence before bootstrap. Neither reservation expires
  // or rolls back on failure. Only one process can consume each stage.
  let approved;
  if (write) {
    approved = await guard.findOneAndUpdate({ _id, binding, phase: 'ready', postReserved: { $exists: false },
      $or: [{ reserved: 5, recovered: { $exists: false } }, { reserved: 6, recovered: true }] },
      { $set: { phase: 'spent', postReserved: true }, $inc: { reserved: 4 } }, { includeResultMetadata: false });
    check(approved);
  } else if (recover) {
    // Only the legacy four-field guard is eligible. Its failure cause and
    // completed attempt count were not stored, so require owner attestation.
    await connection.transaction(async session => {
      const claim = await guard.updateOne({ _id, binding, phase: 'reading', reserved: 5,
        $expr: { $eq: [{ $size: { $objectToArray: '$$ROOT' } }, 4] } },
      { $set: { phase: 'recovering', recovered: true, reserved: 6 } }, { session });
      check(claim.modifiedCount === 1);
      for (const name of ['tenants', 'tms_credentials', 'actions']) {
        check(!await connection.db.collection(name).findOne({}, { session, projection: { _id: 1 } }));
      }
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority', j: true } });
  } else {
    await guard.insertOne({ _id, binding, phase: 'preflight', reserved: 5 });
  }

  const { tenantFor, workerScope } = createScopeBoundary({ demoTenantId: 'unused', resolveWorker: claim => claim });
  const common = { connection, tenantFor, leaseMs: config.leaseMs };
  const jobs = createJobs(common);
  await jobs.ensureIndexes();
  const actions = await createActions({ ...common, jobs, keys: config });
  const service = createDispatch({ ...common, actions, config,
    eligible: request => write && request.awb === awb && request.operation === 'reattempt' });
  const sequence = write ? ['GET', 'GET', 'POST', 'GET'] : Array(5).fill('GET');
  const adapter = createTmsAdapter(connection, config, { config, authorizeWrite: service.authorizeWrite,
    fetchImpl(url, options) {
      check(options.method === sequence[counts.attempts]);
      counts.attempts++;
      if (options.method === 'POST') counts.posts++;
      return fetchImpl(url, options);
    } });
  const registration = await createRegistration(connection, { adapter, tenantFor, DEMO_TMS_API_KEY: config.demoApiKey });
  const { tenantId, version, isDemo } = await registration.demo(); // one list per invocation
  check(isDemo && version === 1);
  const grant = (resource, action = 'write') => workerScope({ tenantId, resource, action });
  const credentialScope = await grant('credentials', 'use');
  const read = input => registration.dispatch(credentialScope, { tenantId, version }, { input });
  if (!write) {
    const lookup = await read({ operation: 'lookup', awb });
    const event = lookup.data?.data[0];
    check(lookup.ok && event.status.toLowerCase() === 'open' && event.address.pincode === pincode);
    const shipment = await read({ operation: 'shipment', awb });
    const row = shipment.data;
    check(shipment.ok && row.address.pincode === pincode && row.status === 'NDR' && !row.opted_out && !row.next_attempt);
    const pin = await read({ operation: 'pin', pincode });
    check(pin.ok && pin.data.valid && pin.data.serviceable);
    const absent = await read({ operation: 'shipment', awb: missing });
    check(absent.status === 404 && absent.code === 'NOT_FOUND' && counts.attempts === 5);
    const update = await guard.updateOne({ _id, binding, phase: recover ? 'recovering' : 'preflight' },
      { $set: { phase: 'ready', baseline: sign([tenantId, row]) } });
    check(update.modifiedCount === 1);
    return 'target-validated';
  }

  // Refuse drift before authorization; an ambiguous POST must not trigger
  // even a reconciliation read in this owner-only session.
  let acknowledged = false;
  const guarded = { async dispatch(scope, identity, request) {
    if (counts.posts) check(acknowledged);
    const result = await registration.dispatch(scope, identity, request);
    check(result.ok);
    if (request.input.operation === 'reattempt') acknowledged = true;
    else if (!counts.posts) check(sign([tenantId, result.data]) === approved.baseline);
    return result;
  } };
  const serviceForDemo = service.bind({ credentialScope, registration: guarded,
    actionScope: await grant('actions'), jobScope: await grant('jobs') });
  const result = await serviceForDemo.dispatch({ awb, intent, version, confirmationId: 'phase2-smoke' });
  check(result.ok && acknowledged && counts.posts === 1 && counts.attempts === 4);
  return 'verified';
}

export async function smoke(args, env, { connection, fetchImpl = globalThis.fetch } = {}) {
  const counts = { attempts: 0, posts: 0 };
  if (!args.length) return { category: 'offline', ...counts };
  let owned;
  let category = 'stopped';
  try {
    const write = args[0] === '--live-write';
    const recover = args[0] === '--recover-read';
    check(args.length === 1 && (write || recover || args[0] === '--live-read'));
    if (recover) check(env.SMOKE_RECOVERY_ATTESTATION === 'exclusive-same-binding-one-list-200-items-failure-zero-posts');
    check(env.SMOKE_APPROVAL === (write ? 'confirm-one-reattempt' : 'read-only'));
    const { SMOKE_AWB: awb, SMOKE_MISSING_AWB: missing, SMOKE_PIN: pincode } = env;
    const intent = { operation: 'reattempt', confirmed: true, date: env.SMOKE_DATE, slot: env.SMOKE_SLOT };
    check([awb, missing].every(value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value)));
    check(awb !== missing && /^[1-9]\d{5}$/.test(pincode) && validateIntent(intent).ok);
    const config = loadTmsConfig({ ...env, TMS_MAX_ATTEMPTS: '1' });
    check(config.demoEnabled && env.SMOKE_MONGODB_URI && !env.MONGODB_URI);
    if (!connection) {
      owned = mongoose.createConnection(env.SMOKE_MONGODB_URI, { dbName: 'reroute_phase2_smoke', serverSelectionTimeoutMS: 5000 });
      connection = await owned.asPromise();
    }
    category = await session(connection, config, fetchImpl, { awb, missing, pincode, intent }, write, recover, counts);
  } catch { category = 'stopped'; }
  finally { try { await owned?.close(); } catch { category = 'stopped'; } }
  return { category, ...counts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await smoke(process.argv.slice(2), process.env);
  console.log(JSON.stringify(result));
  if (result.category === 'stopped') process.exitCode = 1;
}
