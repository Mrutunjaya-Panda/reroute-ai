import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { assertTestTarget, withMongo } from './support/mongo.js';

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
