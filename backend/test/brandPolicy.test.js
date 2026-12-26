import { expect, it } from 'vitest';
import { resolveBrandConfig, validateBrandConfig } from '../src/config/brand.js';

const base = resolveBrandConfig();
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
