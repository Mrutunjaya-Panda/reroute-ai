import { describe, expect, it } from 'vitest';
import {
  SUPPORTED_LANGUAGES,
  detectLanguageHint,
  detectScript,
  needsLanguageChoice,
  normalizePreferredLanguage,
  selectInitialLanguage,
  switchLanguage,
} from '../src/conversation/language.js';

describe('conversation/language', () => {
  it('normalizes supported languages and rejects unknown/empty', () => {
    expect(SUPPORTED_LANGUAGES).toEqual(['en', 'hinglish', 'hi', 'ta']);
    expect(normalizePreferredLanguage('English')).toBe('en');
    expect(normalizePreferredLanguage('hinglish')).toBe('hinglish');
    expect(normalizePreferredLanguage('hi-IN')).toBe('hi');
    expect(normalizePreferredLanguage('Tamil')).toBe('ta');
    expect(normalizePreferredLanguage('')).toBeNull();
    expect(normalizePreferredLanguage('fr')).toBeNull();
    expect(needsLanguageChoice(null)).toBe(true);
    expect(needsLanguageChoice('en')).toBe(false);
  });

  it('detects native Devanagari and Tamil scripts and mixed text', () => {
    expect(detectScript('कल सुबह डिलीवरी कर दें')).toBe('hi');
    expect(detectScript('நாளை காலை டெலிவரி செய்யவும்')).toBe('ta');
    expect(detectScript('kal morning delivery')).toBe('latin');
    expect(detectScript('kal सुबह')).toBe('mixed');
  });

  it('selects initial language and switches deterministically', () => {
    expect(selectInitialLanguage({})).toEqual({ language: 'en', requiresChoice: true });
    expect(selectInitialLanguage({ preferred: 'ta' })).toEqual({ language: 'ta', requiresChoice: false });
    expect(selectInitialLanguage({ text: 'हिंदी में बात करें' })).toEqual({ language: 'hi', requiresChoice: false });
    expect(detectLanguageHint('Please reply in Hinglish')).toBe('hinglish');
    expect(switchLanguage({ current: 'en', explicit: 'ta' })).toBe('ta');
    expect(switchLanguage({ current: 'hi', text: 'morning' })).toBe('hi');
    expect(switchLanguage({ current: 'hi', text: 'kal morning' })).toBe('hinglish');
  });
});
