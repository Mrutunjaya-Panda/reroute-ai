import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createConversationCrypto } from '../src/security/conversationCrypto.js';
import { createConversationStore } from '../src/db/conversations.js';
import { withMongo } from './support/mongo.js';

const TENANT_A = 'a'.repeat(24);
const TENANT_B = 'b'.repeat(24);

function tenantFor(scope) {
  return scope.tenantId;
}

describe('conversationCrypto & conversationStore', () => {
  it('encrypts state and messages at rest without leaking sentinels in raw Mongo docs', () =>
    withMongo(async (connection) => {
      const masterKey = randomBytes(32);
      const crypto = createConversationCrypto(masterKey);
      const store = await createConversationStore(connection, crypto, tenantFor);
      const repoA = store.scoped({ tenantId: TENANT_A });
      const repoB = store.scoped({ tenantId: TENANT_B });

      const sentinelAwb = 'SYNTH-AWB-998877';
      const sentinelName = 'Synthetic Customer Alpha';
      const sentinelPin = '560001';
      const sentinelText = 'Deliver to gate 3 near synthetic park';

      const created = await repoA.create({
        awb: sentinelAwb,
        ndrId: 'SYNTH-NDR-1',
        state: { awb: sentinelAwb, customerName: sentinelName, pin: sentinelPin, turn: 1 },
      });

      await repoA.appendMessage(created.conversationId, { role: 'user', text: sentinelText });

      const rawConv = await connection.db.collection('conversations').findOne({ conversationId: created.conversationId });
      const rawMsg = await connection.db.collection('conversationMessages').findOne({ conversationId: created.conversationId });
      const rawDump = JSON.stringify({ rawConv, rawMsg });

      for (const sentinel of [sentinelAwb, sentinelName, sentinelPin, sentinelText]) {
        expect(rawDump).not.toContain(sentinel);
      }

      const resolved = await store.resolve(created.conversationId);
      expect(resolved).toEqual({ tenantId: TENANT_A });
      expect(Object.keys(resolved)).toEqual(['tenantId']);

      expect(await repoB.load(created.conversationId)).toBeNull();
      expect(await repoB.findActive({ awb: sentinelAwb, ndrId: 'SYNTH-NDR-1' })).toBeNull();

      const loaded = await repoA.load(created.conversationId);
      expect(loaded.state.customerName).toBe(sentinelName);
      const msgs = await repoA.readMessages(created.conversationId);
      expect(msgs).toHaveLength(1);
      expect(msgs[0].text).toBe(sentinelText);
    }));

  it('rejects tampered envelopes and enforces concurrent turn leases', () =>
    withMongo(async (connection) => {
      const masterKey = randomBytes(32);
      const crypto = createConversationCrypto(masterKey);
      let clock = 1000;
      const store = await createConversationStore(connection, crypto, tenantFor, {
        now: () => new Date(clock),
      });
      const repo = store.scoped({ tenantId: TENANT_A });
      const { conversationId } = await repo.create({
        awb: 'SYNTH-AWB-1',
        ndrId: 'SYNTH-NDR-2',
        state: { step: 'init' },
      });

      expect(await repo.acquireTurn(conversationId, 'worker-1', 5000)).toBe(true);
      expect(await repo.acquireTurn(conversationId, 'worker-2', 5000)).toBe(false);
      clock += 6000;
      expect(await repo.acquireTurn(conversationId, 'worker-2', 5000)).toBe(true);
      expect(await repo.releaseTurn(conversationId, 'worker-2')).toBe(true);

      await connection.db.collection('conversations').updateOne(
        { conversationId },
        { $set: { 'envelope.tag': randomBytes(16).toString('base64') } }
      );
      await expect(repo.load(conversationId)).rejects.toThrow('Conversation payload unavailable');
    }));
});
