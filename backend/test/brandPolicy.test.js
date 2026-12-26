import { expect, it } from 'vitest';
import { createOrchestrator } from '../src/conversation/orchestrator.js';
import { resolveBrandConfig, validateBrandConfig } from '../src/config/brand.js';

const base = resolveBrandConfig();
it.each(['default', 'express'])('enforces language, refusal and STOP in %s turns', async brand => {
  const doc = {};
  const dispatched = [];
  const repo = {
    findActive: () => null, create: data => Object.assign(doc, data, { conversationId: 'case' }),
    acquireTurn: () => true, releaseTurn() {}, appendMessage() {}, load: () => doc,
    saveState: (_, state) => { doc.state = state; }, markSuppressed: () => { doc.suppressed = true; },
  };
  const engine = createOrchestrator({ conversations: { scoped: () => repo },
    contextLoader: { load: () => ({ brand, reasonCode: 'CUSTOMER_REFUSED', preferredLanguage: 'ta' }) },
    nlu: { interpret: ({ text }) => ({ decision: text.startsWith('cancel') ? { intent: 'CANCEL_ORDER' }
      : { intent: 'SWITCH_LANGUAGE', language: text } }) }, dispatch: event => dispatched.push(event.intent.operation) });
  const { conversationId } = await engine.init({}, {});
  const turn = text => engine.turn({}, { conversationId, text });
  expect(doc.state.language).toBe(brand === 'express' ? 'en' : 'ta');
  await turn('hinglish');
  expect(doc.state.language).toBe('hinglish');
  await turn('hi');
  expect(doc.state.language).toBe(brand === 'express' ? 'en' : 'hi');
  await turn('cancel');
  expect(doc.state.pendingAction?.operation).toBeUndefined();
  await turn('cancel my order');
  expect(doc.state.pendingAction?.operation).toBe(brand === 'express' ? undefined : 'rto');
  expect(await engine.reply({}, conversationId, { text: 'Guaranteed delivery by 5pm' })).toBe(false);
  await turn('STOP');
  expect(doc.suppressed).toBe(true);
  expect((await turn('STOP')).messages).toEqual([]);
  expect(dispatched).toEqual(['opt-out']);
});
it('resolves immutable distinct policies and defaults malformed ids', () => {
  const express = resolveBrandConfig('express');
  expect(base.allowedLanguages).toEqual(['en', 'hinglish', 'hi', 'ta']);
  expect(base.allowedActions).toHaveLength(6);
  expect(express.tone).not.toBe(base.tone);
  expect(express.allowedLanguages).toEqual(['en', 'hinglish']);
  expect(express.allowedActions).toEqual(['REATTEMPT', 'UPDATE_ADDRESS', 'HANDOFF', 'STOP']);
  for (const value of [express, express.allowedActions, express.allowedLanguages]) expect(Object.isFrozen(value)).toBe(true);
  for (const id of ['', 'unknown', ' express ', {}, null]) expect(resolveBrandConfig(id)).toBe(base);
});

it('adds mandatory STOP without mutating caller data', () => {
  const raw = { ...base, allowedActions: ['HANDOFF'] };
  expect(validateBrandConfig(raw).allowedActions).toEqual(['HANDOFF', 'STOP']);
  expect(raw.allowedActions).toEqual(['HANDOFF']);
});

it('rejects malformed or unsafe policies without echoing input', () => {
  for (const patch of [{ brandId: 'Bad id' }, { displayName: ' ' }, { displayName: 'x'.repeat(81) },
    { tone: 'unsupported' }, { disableSafety: true }, { allowedLanguages: [] },
    { allowedLanguages: ['hi'] }, { allowedLanguages: ['en', 'en'] }, { allowedLanguages: ['en', 'fr'] },
    { allowedActions: [] }, { allowedActions: ['STOP', 'STOP'] }, { allowedActions: ['UNKNOWN'] }]) {
    expect(() => validateBrandConfig({ ...base, ...patch })).toThrow(/^Invalid brand configuration$/);
  }
});
