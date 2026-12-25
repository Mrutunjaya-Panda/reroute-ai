import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { createConversationCrypto } from '../src/security/conversationCrypto.js';
import { createConversationStore } from '../src/db/conversations.js';
import { withMongo } from './support/mongo.js';

it('partitions resolution, active reuse and history by channel and generation', () => withMongo(async connection => {
  const store = await createConversationStore(connection, createConversationCrypto(randomBytes(32)), () => 'a'.repeat(24));
  const input = { awb: 'A', ndrId: 'N', state: {} };
  const a = store.scoped('t', 'sandbox', 1);
  const { conversationId } = await a.create(input);
  await a.appendMessage(conversationId, { role: 'customer', text: 'Hello' });
  expect(await store.resolve(conversationId)).toBeNull();
  for (const other of [store.scoped('t'), store.scoped('t', 'sandbox', 2)]) {
    expect(await other.findActive(input)).toBeNull();
    expect(await other.readMessages(conversationId)).toEqual([]);
    await other.create(input);
  }
  expect((await a.load(conversationId)).revision).toBe(2);
}));
