import { detectLanguageHint } from '../conversation/language.js';

const STOP_RE = /^(?:stop|unsubscribe|opt[\s-]?out|band karo|நிறுத்து)\b/i;
const affirmative = '(?:yes|y|confirm|ok|okay|haan|ha|theek hai|हाँ|हां|சரி|ஆம்)';
const YES_RE = new RegExp(`^${affirmative}[.!।]*$`, 'iu');
const prefix = new RegExp(`^${affirmative}[\\s,!.-]+`, 'iu');
export const explicitConsent = text => typeof text === 'string' && YES_RE.test(text.trim());
export const afterAffirmative = text => text.trim().replace(prefix,'');
const NO_RE = /^(?:no|n|cancel|nahi|change|badlo|வேண்டாம்)\b/i;
const OPTION_RE = /^([1-9])$/;

export function interpretLocal({ text = '' } = {}) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) return { handled: false, route: 'local', decision: null };

  if (STOP_RE.test(trimmed)) {
    return { handled: true, route: 'local', decision: { intent: 'OPT_OUT' } };
  }
  if (YES_RE.test(trimmed)) {
    return { handled: true, route: 'local', decision: { intent: 'CONFIRM', confirmation: true } };
  }
  if (NO_RE.test(trimmed)) {
    return { handled: true, route: 'local', decision: { intent: 'REJECT_OR_CORRECT', confirmation: false } };
  }

  const optMatch = OPTION_RE.exec(trimmed);
  if (optMatch) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'SELECT_OPTION', selectedOption: Number(optMatch[1]) },
    };
  }

  const langHint = detectLanguageHint(trimmed);
  if (langHint && trimmed.split(/\s+/).length <= 4) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'SWITCH_LANGUAGE', language: langHint },
    };
  }

  const lower = trimmed.toLowerCase();
  const slot = /\bmorning\b|\bsubah\b|सुबह|காலை/.test(lower) ? 'morning'
    : /\bafternoon\b|\bdopahar\b|दोपहर|மதியம்/.test(lower) ? 'afternoon'
      : /\bevening\b|\bshaam\b|शाम|மாலை/.test(lower) ? 'evening'
        : undefined;
  const dateToken = /\btoday\b|\baaj\b/.test(lower) ? 'today'
    : /\btomorrow\b|\bkal\b/.test(lower) ? 'tomorrow'
      : /\bday after tomorrow\b|\bparso\b/.test(lower) ? 'day after tomorrow'
        : undefined;

  if (dateToken && slot) {
    return {
      handled: true,
      route: 'local',
      decision: { intent: 'RESCHEDULE', dateToken, slot },
    };
  }

  return { handled: false, route: 'local', decision: null };
}
