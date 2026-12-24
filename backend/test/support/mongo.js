import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

const address = '127.0.0.1:37127';
const member = 'localhost:37127';

export function assertTestTarget(name, hello) {
  if (!/^reroute_test_[a-f0-9]{32}$/.test(name) || hello.setName !== 'rerouteTest'
    || !hello.isWritablePrimary || hello.me !== member || hello.hosts?.length !== 1
    || hello.hosts[0] !== member || hello.passives?.length || hello.arbiters?.length) {
    throw new Error('Unsafe test MongoDB target');
  }
}

async function check(connection, name) {
  if (connection.db.databaseName !== name) throw new Error('Unexpected database');
  assertTestTarget(name, await connection.db.command({ hello: 1 }));
}

export async function withMongo(run, register = () => {}) {
  const name = `reroute_test_${randomUUID().replaceAll('-', '')}`;
  const clients = [mongoose.createConnection(), mongoose.createConnection()];
  let owned = false;
  try {
    for (const client of clients) {
      try {
        await client.openUri(`mongodb://${address}/${name}`, {
          directConnection: true, replicaSet: 'rerouteTest', autoIndex: false, autoCreate: false,
          serverSelectionTimeoutMS: 2000, connectTimeoutMS: 2000, socketTimeoutMS: 5000,
        });
      } catch (cause) {
        throw new Error('Disposable rerouteTest unavailable; see docs/test-storage.md', { cause });
      }
      await check(client, name);
    }
    if (await clients[0].db.listCollections().hasNext()) throw new Error('Database already in use');
    owned = true;
    for (const client of clients) {
      await register(client);
      for (const model of Object.values(client.models)) await model.createIndexes();
    }
    return await run(...clients);
  } finally {
    try {
      if (owned) {
        await check(clients[0], name);
        await clients[0].db.dropDatabase();
      }
    } finally {
      await Promise.all(clients.map(client => client.destroy()));
    }
  }
}
