import mongoose from 'mongoose';
import { parseTmsKey } from '../src/config/tms.js';
import { rotateStoredTmsKeys } from './rekey.js';

// Owner only. Supply keys only through a private ignored env file or host secret
// store. Check is read-only; --apply is one all-or-nothing transaction. Stop app
// writers and old-key processes before --apply, then restart with the new pair.
const args = process.argv.slice(2);
const apply = args.includes('--apply');
const unknown = args.filter(arg => arg !== '--apply');
if (unknown.length) {
  console.error(JSON.stringify({ ok: false, error: 'INVALID_ARGUMENT' }));
  process.exit(1);
}

function diagnostic(error, stage) {
  const causes = [error, error?.cause, ...Array.from(error?.reason?.servers?.values?.() ?? [], s => s.error)].filter(Boolean);
  if (causes.some(e => e.code === 18 || e.codeName === 'AuthenticationFailed' || /authentication failed|bad auth/i.test(e.message))) return 'MONGODB_AUTH_FAILED';
  if (causes.some(e => e.code === 13 || e.codeName === 'Unauthorized' || /not authorized/i.test(e.message))) return 'MONGODB_PERMISSION_DENIED';
  if (causes.some(e => ['MongoParseError','MongoInvalidArgumentError'].includes(e.name))) return 'INVALID_MONGODB_URI';
  if (causes.some(e => ['ENOTFOUND','EAI_AGAIN','ENODATA'].includes(e.code))) return 'MONGODB_DNS_FAILED';
  if (stage === 'connect' || causes.some(e => /Network|ServerSelection|Timeout/.test(e.name))) return 'MONGODB_CONNECTION_FAILED';
  if (stage === 'environment') return error?.category === 'MISSING_OR_INVALID_MONGODB_URI' ? error.category : 'INVALID_TMS_KEY';
  if (error?.constructor?.name === 'RotationError') return error.category;
  return stage === 'validation' ? 'MIGRATION_VALIDATION_FAILED' : 'ROTATION_FAILED';
}

let connection;
let stage = 'environment';
try {
  const uri = process.env.MONGODB_URI;
  if (typeof uri !== 'string' || !/^mongodb(\+srv)?:\/\/\S+$/.test(uri)) {
    throw Object.assign(new Error(), { category: 'MISSING_OR_INVALID_MONGODB_URI' });
  }
  const oldKeys = {
    encryptionKey: parseTmsKey(process.env.OLD_TMS_ENCRYPTION_KEY),
    fingerprintKey: parseTmsKey(process.env.OLD_TMS_FINGERPRINT_KEY),
  };
  const newKeys = {
    encryptionKey: parseTmsKey(process.env.NEW_TMS_ENCRYPTION_KEY),
    fingerprintKey: parseTmsKey(process.env.NEW_TMS_FINGERPRINT_KEY),
  };
  stage = 'connect';
  connection = mongoose.createConnection();
  await connection.openUri(uri, {
    serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, autoIndex: false, autoCreate: false,
  });
  stage = apply ? 'migration' : 'validation';
  const result = await rotateStoredTmsKeys({ connection, oldKeys, newKeys, apply });
  console.log(JSON.stringify({ ok: true, mode: apply ? 'apply' : 'check', applied: result.applied, counts: result.counts }));
} catch (error) {
  console.error(JSON.stringify({ ok: false, stage, error: diagnostic(error, stage) }));
  process.exitCode = 1;
} finally {
  await connection?.close().catch(() => {});
}
