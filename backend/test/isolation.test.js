import mongoose from 'mongoose';
import express from 'express';
import request from 'supertest';
import { createScopeBoundary } from '../src/security/scope.js';
import { scopedRepository } from '../src/db/scoped.js';
import { describe, expect, it } from 'vitest';
import { assertTestTarget, withMongo } from './support/mongo.js';

function register(client) {
  for (const resource of ['conversation', 'evaluation']) {
    const schema = new mongoose.Schema({ tenantId: String, localId: String, state: String, internal: String });
    schema.index({ tenantId: 1, localId: 1 }, { unique: true });
    client.model(resource, schema);
  }
}

function fixture(client) {
  const principals = new Map([
    ['demo', { role: 'DEMO_OPERATOR', tenantId: 'demo' }],
    ['eval', { role: 'EVALUATOR', tenantId: 'eval' }],
    ['private', { role: 'PRIVATE_OPERATOR', tenantId: 'eval', tenantIds: ['eval'] }],
    ['revoked', { role: 'PRIVATE_OPERATOR', tenantId: 'eval', tenantIds: [] }],
    ['misbound', { role: 'DEMO_OPERATOR', tenantId: 'eval' }],
  ]);
  const boundary = createScopeBoundary({
    demoTenantId: 'demo', authenticate: req => principals.get(req.get('actor')),
    resolveWorker: claim => claim === 'leased' && { tenantId: 'demo', resource: 'conversation', action: 'read' },
  });
  const app = express();
  app.use(express.json(), boundary.authentication);
  const repos = {};
  for (const resource of ['conversation', 'evaluation']) {
    const roles = ['PRIVATE_OPERATOR', 'EVALUATOR'];
    if (resource === 'conversation') roles.push('DEMO_OPERATOR');
    const repo = scopedRepository({ model: client.models[resource], resource, fields: ['state'], tenantFor: boundary.tenantFor });
    repos[resource] = repo;
    const url = `/:tenantId/${resource}`;
    const guard = action => [boundary.authorize(resource, action, roles), boundary.bindTenant];
    app.get(url, ...guard('aggregate'), async (_, res) => res.json(await repo.count(res.locals.scope)));
    app.get(`${url}/:id`, ...guard('read'), async (req, res) => res.json(await repo.read(res.locals.scope, req.params.id)));
    app.put(`${url}/:id`, ...guard('write'), async (req, res) => res.json(await repo.upsert(res.locals.scope, req.params.id, req.body)));
    app.patch(`${url}/:id`, ...guard('write'), async (req, res) => res.json(await repo.update(res.locals.scope, req.params.id, req.body)));
  }
  app.get('/missing', boundary.bindTenant, (_, res) => res.sendStatus(200));
  app.use((err, req, res, next) => res.sendStatus(err.message === 'Invalid update' ? 400 : 500));
  return { app: request(app), boundary, ...repos };
}

describe('tenant isolation', () => {
  it('requires authentication, role authorization and a trusted tenant for every operation', () => withMongo(async client => {
    const { app } = fixture(client);
    await app.get('/missing').set('actor', 'demo').expect(403);
    for (const [actor, path, status] of [
      ['unknown', '/demo/conversation', 401], ['demo', '/demo/evaluation', 403],
      ['demo', '/eval/conversation', 403], ['eval', '/demo/conversation', 403],
      ['revoked', '/eval/evaluation', 403], ['misbound', '/eval/conversation', 403],
    ]) {
      await app.get(path).set('actor', actor).expect(status);
      await app.get(`${path}/same`).set('actor', actor).expect(status);
      await app.put(`${path}/same`).set('actor', actor).send({ state: 'forged' }).expect(status);
    }
  }, register));

  it('isolates reads, writes, counts and projections with identical local IDs', () => withMongo(async client => {
    const { app } = fixture(client);
    for (const actor of ['demo', 'eval']) {
      await app.put(`/${actor}/conversation/same`).set('actor', actor).send({ state: actor })
        .expect(200, { localId: 'same', state: actor });
    }
    await client.models.conversation.create({ tenantId: 'eval', localId: 'other', state: 'new', internal: 'hidden' });
    await app.get('/eval/conversation/other').set('actor', 'private').expect(200, { localId: 'other', state: 'new' });
    await app.get('/demo/conversation/other').set('actor', 'demo').expect(200, 'null');
    await app.patch('/demo/conversation/other').set('actor', 'demo').send({ state: 'bad' }).expect(200, 'null');
    await app.patch('/demo/conversation/same').set('actor', 'demo').send({ state: 'done' })
      .expect(200, { localId: 'same', state: 'done' });
    await app.get('/eval/conversation/same').set('actor', 'eval').expect(200, { localId: 'same', state: 'eval' });
    await app.get('/demo/conversation?tenantId=eval').set('actor', 'demo').expect(200, '1');
    await app.get('/eval/conversation').set('actor', 'eval').expect(200, '2');
    await app.put('/eval/evaluation/same').set('actor', 'eval').send({ state: 'open' }).expect(200);
    await app.get('/eval/evaluation').set('actor', 'private').expect(200, '1');
  }, register));

  it('rejects protected fields and operator injection on updates and upserts', () => withMongo(async client => {
    const { app } = fixture(client);
    for (const bad of [{ tenantId: 'eval' }, { localId: 'other' }, { _id: 'id' }, { internal: 'bad' },
      { $set: { state: 'bad' } }, { 'state.key': 'bad' }, { state: { $ne: null } }, [{ $unset: 'tenantId' }]]) {
      for (const method of ['patch', 'put']) {
        await app[method]('/demo/conversation/id').set('actor', 'demo').send(bad).expect(400);
      }
    }
    expect(await client.models.conversation.countDocuments()).toBe(0);
  }, register));

  it('rejects missing, forged and foreign scopes and limits worker grants', () => withMongo(async client => {
    const { boundary, conversation, evaluation } = fixture(client);
    await expect(boundary.workerScope({ tenantId: 'eval' })).rejects.toThrow('Invalid worker');
    const worker = await boundary.workerScope('leased');
    const foreign = await fixture(client).boundary.workerScope('leased');
    for (const scope of [undefined, { tenantId: 'demo' }, { ...worker }, foreign]) {
      await expect(conversation.read(scope, 'same')).rejects.toThrow('Forbidden');
      await expect(conversation.upsert(scope, 'same', { state: 'bad' })).rejects.toThrow('Forbidden');
      await expect(conversation.count(scope)).rejects.toThrow('Forbidden');
    }
    await client.models.conversation.create({ tenantId: 'eval', localId: 'same' });
    expect(await conversation.read(worker, 'same')).toBeNull();
    await expect(conversation.read(worker, { $ne: null })).rejects.toThrow('Invalid local ID');
    await expect(evaluation.read(worker, 'same')).rejects.toThrow('Forbidden');
    await expect(conversation.update(worker, 'same', { state: 'bad' })).rejects.toThrow('Forbidden');
    await expect(conversation.count(worker)).rejects.toThrow('Forbidden');
  }, register));
});

describe('harness', () => {
  it('rejects unsafe database names and replica identities', () => {
    const member = 'localhost:37127';
    const hello = { me: member, hosts: [member], isWritablePrimary: true, setName: 'rerouteTest' };
    expect(() => assertTestTarget('app', hello)).toThrow('Unsafe');
    for (const change of [{ setName: 'other' }, { hosts: ['localhost:27017'] }, { isWritablePrimary: false }]) {
      expect(() => assertTestTarget(`reroute_test_${'a'.repeat(32)}`, { ...hello, ...change })).toThrow('Unsafe');
    }
  });

  it('shares indexed records across clients and rolls back aborted transactions', async () => {
    await withMongo(async (a, b) => {
      expect(a.getClient()).not.toBe(b.getClient());
      await a.models.Item.create({ key: 'one' });
      expect(await b.models.Item.countDocuments()).toBe(1);
      await expect(b.models.Item.create({ key: 'one' })).rejects.toMatchObject({ code: 11000 });
      await expect(a.transaction(async session => {
        await a.models.Item.create([{ key: 'two' }], { session });
        throw new Error('abort');
      })).rejects.toThrow('abort');
      expect(await b.models.Item.countDocuments()).toBe(1);
    }, client => client.model('Item', new mongoose.Schema({ key: { type: String, unique: true } })));
  });

  it('drops only the owned DB and closes both clients on failure', async () => {
    await withMongo(async sibling => {
      await sibling.db.collection('items').insertOne({ keep: true });
      let clients;
      await expect(withMongo(async (a, b) => {
        clients = [a, b];
        await a.db.collection('items').insertOne({ keep: false });
        throw new Error('fixture failure');
      })).rejects.toThrow('fixture failure');
      expect(clients.map(client => client.readyState)).toEqual([0, 0]);
      expect(await sibling.getClient().db(clients[0].name).listCollections().toArray()).toEqual([]);
      expect(await sibling.db.collection('items').countDocuments()).toBe(1);
    });
  });
});
