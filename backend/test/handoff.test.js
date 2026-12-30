import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createConversationCrypto } from '../src/security/conversationCrypto.js';
import { createConversationStore } from '../src/db/conversations.js';
import { createJobs } from '../src/db/jobs.js';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { withMongo } from './support/mongo.js';

it('fences leased reminders and blocked NLU, orders human messages and prioritizes STOP', () => withMongo(async connection => {
  const tenantFor = (scope, resource) => { expect(scope).toBe(resource); return 'a'.repeat(24); };
  const conversations = await createConversationStore(connection, createConversationCrypto(randomBytes(32)), tenantFor);
  const jobs = createJobs({ connection, tenantFor });
  await jobs.ensureIndexes();
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  const dispatch = vi.fn();
  const api = createOrchestrator({ conversations, jobs, jobScope: 'jobs', dispatch,
    conversationConfig: { reminderDelayMs: 0, handoffDelayMs: 600000 },
    nlu: { interpret: () => { entered.resolve(); return release.promise; } },
    contextLoader: { load: () => ({ awb: 'A', ndrId: 'N', reasonCode: 'COD_NOT_READY', paymentMode:'COD', preferredLanguage: 'en' }) } });
  const scope = 'conversation';
  const { conversationId: id } = await api.init(scope, { awb: 'A' });
  const lease = await jobs.claim('jobs');
  expect(lease).toBeTruthy();
  const turn = text => api.turn(scope, { conversationId: id, text });
  const work = turn('I would like the online option instead');
  await entered.promise;
  await api.takeover(scope, id, { operatorId: 'one' });
  release.resolve({ route:'gemini', decision: {intent:'PREPAID'} });
  expect((await work).messages).toEqual([]);
  expect(await jobs.renew('jobs', lease)).toBeNull();
  await api.handleReminderJob(scope, lease, { guard: s => jobs.renew('jobs', lease, s) });
  await turn('Hello again');
  const send = (operatorId, requestId = '1') => api.reply(scope, id, { operatorId, requestId, text: 'How can I help?' });
  expect(await send('two')).toBe(false);
  expect(await send('one')).toBeTruthy();
  expect(await send('one')).toBe(false);
  await turn('STOP');
  expect(dispatch).toHaveBeenCalledOnce();
  expect(dispatch.mock.calls[0][0].intent.operation).toBe('opt-out');
  expect((await conversations.scoped(scope).load(id)).suppressed).toBe(true);
  expect(await send('one', '2')).toBe(false);
  expect((await conversations.scoped(scope).readMessages(id)).map(m => m.role))
    .toEqual(['assistant', 'customer', 'customer', 'operator', 'customer']);
}));
