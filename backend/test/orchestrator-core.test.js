import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { createContextLoader } from '../src/conversation/context.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { createNlu } from '../src/ai/nlu.js';
import { createUsageRecorder } from '../src/ai/usage.js';

function createMemoryConversations() {
  const store = new Map();
  const msgs = new Map();
  return {
    scoped() {
      return {
        async findActive({ awb, ndrId }) {
          for (const doc of store.values()) {
            if (doc.awb === awb && doc.ndrId === ndrId && doc.active) return doc;
          }
          return null;
        },
        async create({ awb, ndrId, state }) {
          const conversationId = randomUUID();
          store.set(conversationId, {
            conversationId, awb, ndrId, active: true, suppressed: false, takeover: false,
            stateSeq: 0, state,
          });
          msgs.set(conversationId, []);
          return { conversationId, stateSeq: 0, messageSeq: 0 };
        },
        async load(id) { return store.get(id) ?? null; },
        async saveState(id, state, expectedSeq) {
          const doc = store.get(id);
          if (!doc || doc.stateSeq !== expectedSeq) throw new Error('conflict');
          doc.state = state;
          doc.stateSeq += 1;
          return doc.stateSeq;
        },
        async appendMessage(id, msg) { msgs.get(id).push(msg); return msgs.get(id).length; },
        async readMessages(id) { return msgs.get(id) ?? []; },
        async acquireTurn() { return true; },
        async releaseTurn() { return true; },
        async markSuppressed(id, v) { const d = store.get(id); if (d) { d.suppressed = v; d.active = !v; } return true; },
        async markTakeover(id, v) { const d = store.get(id); if (d) d.takeover = v; return true; },
      };
    },
  };
}

describe('conversation/orchestrator', () => {
  const mondayIst = () => new Date('2027-01-04T10:00:00+05:30').getTime();

  function setup({ preferredLanguage = 'en', reasonCode = 'CUSTOMER_NOT_REACHABLE' } = {}) {
    const readTms = vi.fn(async ({ operation, awb }) => {
      if (operation === 'ndr-lookup') {
        return { events: [{ ndr_id: 'NDR-1', reason_code: reasonCode, attempted_at: '2027-01-03T10:00:00Z', attempt_no: 1 }] };
      }
      return { shipment: { awb, preferred_language: preferredLanguage, city: 'Bengaluru', payment_mode: 'COD', cod_amount: 500 } };
    });
    const dispatch = vi.fn(async () => ({ ok: true, status: 'verified', actionId: 'act-1' }));
    const jobs = { enqueue: vi.fn(async () => true), cancelByRef: vi.fn(async () => 1) };
    const conversations = createMemoryConversations();
    const nlu = createNlu({ usage: createUsageRecorder() });
    const orchestrator = createOrchestrator({
      conversations,
      contextLoader: createContextLoader(readTms),
      nlu,
      dispatch,
      jobs,
      now: mondayIst,
    });
    return { orchestrator, dispatch, jobs, conversations };
  }

  it('reuses active conversation with empty messages and runs reattempt confirmation + dispatch', async () => {
    const { orchestrator, dispatch } = setup();
    const scope = { tenantId: 'a'.repeat(24) };

    const first = await orchestrator.init(scope, { awb: 'SYNTH-1' });
    expect(first.reused).toBe(false);
    expect(first.messages).toHaveLength(1);

    const second = await orchestrator.init(scope, { awb: 'SYNTH-1' });
    expect(second.reused).toBe(true);
    expect(second.conversationId).toBe(first.conversationId);
    expect(second.messages).toEqual([]);

    const cap = await orchestrator.turn(scope, { conversationId: first.conversationId, text: 'tomorrow morning' });
    expect(cap.messages[0]).toContain('2027-01-05');
    expect(dispatch).not.toHaveBeenCalled();

    const conf = await orchestrator.turn(scope, { conversationId: first.conversationId, text: 'YES' });
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(conf.dispatch.status).toBe('verified');
  });

  it('enforces STOP suppression, reminder/handoff, and human takeover', async () => {
    const { orchestrator, dispatch, jobs } = setup();
    const scope = { tenantId: 'a'.repeat(24) };

    const { conversationId } = await orchestrator.init(scope, { awb: 'SYNTH-2' });
    const stopRes = await orchestrator.turn(scope, { conversationId, text: 'STOP' });
    expect(stopRes.messages).toHaveLength(1);
    expect(jobs.cancelByRef).toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledTimes(1);

    const afterStop = await orchestrator.turn(scope, { conversationId, text: 'hello?' });
    expect(afterStop.messages).toEqual([]);

    const { conversationId: c2 } = await orchestrator.init(scope, { awb: 'SYNTH-3' });
    await orchestrator.takeover(scope, c2, { operatorMessage: 'Agent joined' });
    const afterTakeover = await orchestrator.turn(scope, { conversationId: c2, text: 'tomorrow morning' });
    expect(afterTakeover.messages).toEqual([]);
  });
});
