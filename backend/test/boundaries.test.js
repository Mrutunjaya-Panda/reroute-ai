import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { Schema } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { createRuntime } from '../src/runtime.js';
import { loadTmsConfig } from '../src/config/tms.js';
import { scopedRepository } from '../src/db/scoped.js';
import { createScopeBoundary } from '../src/security/scope.js';
import { withMongo } from './support/mongo.js';
import { awb, lookup, shipment } from './support/tms.js';
import { request, intents } from './support/upstream.js';

// Tripwires for review, not a substitute for checking data flow. Keep exceptions
// local to the specific storage call shape (not entire repository directories).
function violations(file, source) {
  source = source.replace(/^\s*\/\/.*$/gm, '');
  const errors = [];
  const adapter = file === 'tms/adapter.js';
  const runtime = file === 'runtime.js';
  if (/(?:from|require|import)\s*\(?\s*['"](?:node:)?(?:https?|net|tls|axios|got|undici|node-fetch)['"]|\bXMLHttpRequest\b/.test(source) ||
      (!adapter && /\bfetch\b|\bfetchImpl\s*\(|cloudfront\.net/.test(source))) errors.push('transport');
  if (adapter && (!source.includes("const origin = 'https://d2fx6o52qv8n2b.cloudfront.net';") ||
      !source.includes('fetchImpl(origin + wire.path,') || !source.includes("redirect: 'manual'") ||
      source.match(/fetchImpl\s*\(/g)?.length !== 1)) errors.push('host');
  if (/\/v1\/tenants|\bprovisionTenant\b/.test(source) ||
      (file !== 'db/identity.js' && /tenants\.insert/.test(source))) errors.push('provisioning');
  if (/\.model\s*\(|(?<!ai)\.models\b|\.findById|\.deleteMany|\.updateMany|\.estimatedDocumentCount/.test(source) &&
      !(file === 'ai/gemini.js' && /\.models\.generateContent/.test(source))) errors.push('model');
  if (!/^db\/(actions|budget|conversations|jobs|identity|ndr|timeline)\.js$/.test(file) && file !== 'actions/dispatch.js' &&
      /\.collection\s*\(/.test(source)) errors.push('collection');
  if (!runtime && /\bcreateTmsAdapter\s*\(/.test(source) && !adapter) errors.push('composition');
  if (runtime && (source.match(/\bexport\b/g)?.length !== 1 || !source.includes('export async function createRuntime(') ||
      !source.includes('await registration.evaluator(') || !source.includes('boundary.authentication, boundary.authorize('))) errors.push('exports');
  for (const match of source.matchAll(/\b(\w+)\.(find(?:One(?:AndUpdate)?)?|updateOne|insertOne|bulkWrite|aggregate|countDocuments|deleteOne)\s*\(\s*/g)) {
    const [, object, method] = match;
    const arg = source.slice(match.index + match[0].length).trimStart();
    if (method === 'find' && /^\w+ =>/.test(arg)) continue;
    if (/^\{\s*tenantId\b/.test(arg)) continue;
    if (file === 'db/identity.js' && (
      (object === 'tenants' && /^(?:\{\s*_id\b|tenant,|filter, \{ projection: \{ _id: 1 \})/.test(arg)) ||
      (object === 'credentials' && /^(?:\{ keyFingerprint \},|\{\s*_id:[^\n]*tenantId:|record\((tenant|next),)/.test(arg)))) continue;
    if (file === 'db/budget.js' && object === 'ledger' && arg.startsWith('{ _id: token },')) continue;
    if (file === 'db/ndr.js' && ((object === 'checkpoints' && /^(filter,|\{ \.\.\.filter,)/.test(arg)) ||
        (method === 'bulkWrite' && arg.slice(0, 200).includes('filter: { tenantId,')))) continue;
    if (file === 'db/actions.js' && /^(?:key,|target,|filter[),]|fence,|\{ \.\.\.(?:row \}|fence,))/.test(arg)) continue;
    if (file === 'db/jobs.js' && /^(key,|\{ \.\.\.lease.parse\(job\), tenantId:)/.test(arg)) continue;
    if (file === 'db/scoped.js' && /^(match,|filter\(scope,|\[\{ \$match: \{ tenantId \})/.test(arg)) continue;
    if (file === 'db/conversations.js' && object === 'conversations' && method === 'findOne' &&
        arg.startsWith('{ conversationId }, { projection: { tenantId: 1')) continue;
    errors.push(`${object}.${method}`);
  }
  return errors;
}

it('audits production transport, runtime and persistence call sites', () => {
  for (const path of readdirSync('src', { recursive: true }).filter(p => /\.[cm]?js$/.test(p))) {
    expect(violations(path.split(sep).join('/'), readFileSync(join('src', path), 'utf8')), path).toEqual([]);
  }
});

it.each([
  ['routes/a.js', 'fetch(url)'], ['a.js', "import('node:https')"], ['a.js', "require('axios')"],
  ['tms/adapter.js', 'fetchImpl(request.url)'], ['runtime.js', 'export const admin = registration'],
  ['a.js', 'mongoose.model(name)'], ['db/jobs.js', 'rows.findOne({ _id })'],
  ['db/identity.js', 'credentials.find({})'], ['db/ndr.js', 'events.aggregate([])'],
  ['a.js', 'db.collection(name)'], ['a.js', 'POST /v1/tenants'], ['a.js', 'createTmsAdapter(db)'],
])('detects forbidden sample in %s: %s', (file, source) => expect(violations(file, source)).not.toHaveLength(0));

it('rejects foreign operator access before credential use, jobs, quota or shipment mutations', () => withMongo(async connection => {
  const config = loadTmsConfig({ TMS_ENABLED: 'true', TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64') });
  let principal;
  const fetchImpl = vi.fn(async url => Response.json(url.includes('ndr') ? lookup : shipment));
  const runtime = await createRuntime({ config, connection, fetchImpl, authenticate: () => principal, intervalMs: 60000 });
  try {
    expect(Object.keys(runtime).sort()).toEqual(['consoleMiddleware', 'conversation', 'demoMiddleware', 'evaluator', 'stop']);
    const a = await runtime.evaluator('synthetic-a', awb);
    const b = await runtime.evaluator('synthetic-b', awb);
    const [owner, foreign] = (await connection.db.collection('tenants').find().sort({ _id: 1 }).toArray()).map(t => String(t._id));
    expect(await a.refresh(awb)).toBe(true);
    expect(await a.startSync()).toBe(true);
    await a.dispatch({ ...request(intents[4]), signal: AbortSignal.abort() });
    expect((await a.history(awb)).length).toBeGreaterThan(0);
    expect(await b.history(awb)).toEqual([]);
    const snapshot = () => Promise.all(['jobs','actions','action_timeline','tms_credentials','ndrEvents','ndrSync','tmsBudgets']
      .map(name => connection.db.collection(name).find().sort({ _id: 1 }).toArray()));
    const before = await snapshot();
    expect(before.every(rows => rows.length > 0)).toBe(true);
    fetchImpl.mockClear();
    principal = { role: 'PRIVATE_OPERATOR', tenantId: owner, tenantIds: [foreign] };
    const req = { params: { tenantId: owner } }, res = { locals: {}, sendStatus: vi.fn() };
    for (const middleware of runtime.consoleMiddleware()) {
      const next = vi.fn();
      await middleware(req, res, next);
      if (!next.mock.calls.length) break;
    }
    expect(res.sendStatus).toHaveBeenCalledWith(403);
    expect(res.locals.services).toBeUndefined();
    expect(await snapshot()).toEqual(before);
    expect(fetchImpl).not.toHaveBeenCalled();
  } finally { await runtime.stop(); }
}), 10000);

it('scopes representative conversation and evaluation reads, updates and counts', () => withMongo(async connection => {
  const { workerScope, tenantFor } = createScopeBoundary({ demoTenantId: 'demo', resolveWorker: claim => claim });
  for (const resource of ['Conversation', 'Evaluation']) {
    const model = connection.model(resource, new Schema({ tenantId: String, localId: String, state: String }));
    const repo = scopedRepository({ model, tenantFor, resource, fields: ['state'] });
    const scope = (tenantId, action) => workerScope({ tenantId, resource, action });
    await repo.upsert(await scope('a', 'write'), 'one', { state: 'open' });
    expect(await repo.read(await scope('b', 'read'), 'one')).toBeNull();
    expect(await repo.update(await scope('b', 'write'), 'one', { state: 'closed' })).toBeNull();
    expect(await repo.count(await scope('b', 'aggregate'))).toBe(0);
    expect(await repo.read(await scope('a', 'read'), 'one')).toEqual({ localId: 'one', state: 'open' });
  }
}));
