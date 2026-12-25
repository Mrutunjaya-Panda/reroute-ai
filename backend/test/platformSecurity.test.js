import { it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { config, setup } from './support/browser.js';
import { withMongo } from './support/mongo.js';

it('denied cross-surface requests have no write or disclosure', () => withMongo(async connection => {
  const { runtime, posts } = await setup(connection);
  const values = ['planted-invalid-secret',config.browser.sessionSecret,config.browser.privatePassHash];
  const leaks = rows => rows.filter(row => values.some(v => JSON.stringify(row).includes(v))).length;
  expect(leaks(values)).toBe(3);
  const seen = [], record = (...args) => seen.push(args);
  const app = createApp({connection,config,runtime,db:{checkReadiness(){}},logger:{info:record,warn:record,error:record}});
  try {
    for (const path of ['evaluation','metrics','conversations','queue','health']) {
      seen.push((await request(app).get('/api/ops/'+path).expect(401)).body);
    }
    const forged = { conversationId: values[0], ownerHash: values[0] };
    seen.push((await request(app).post('/api/chat/messages').send(forged).expect(403)).body);
    seen.push((await request(app).post('/api/eval/conversations').send(forged).expect(404)).body);
    expect(leaks(seen)).toBe(0);
    expect(posts).toHaveLength(0);
    expect(await connection.db.collection('actions').countDocuments()).toBe(0);
  } finally { await runtime.stop(); }
}));
