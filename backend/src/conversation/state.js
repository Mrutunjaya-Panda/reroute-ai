export const STATES = Object.freeze({
  GREETING: 'GREETING',
  LANGUAGE_CHOICE: 'LANGUAGE_CHOICE',
  INTENT_SELECT: 'INTENT_SELECT',
  CAPTURE: 'CAPTURE',
  CONFIRMATION: 'CONFIRMATION',
  DISPATCH: 'DISPATCH',
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  FAILED: 'FAILED',
  UNCERTAIN: 'UNCERTAIN',
  REMINDER: 'REMINDER',
  HANDOFF: 'HANDOFF',
  OPT_OUT: 'OPT_OUT',
  TAKEOVER: 'TAKEOVER',
});

export const ALLOWED_TRANSITIONS = Object.freeze({
  [STATES.GREETING]: new Set([
    STATES.LANGUAGE_CHOICE,
    STATES.INTENT_SELECT,
    STATES.CAPTURE,
    STATES.CONFIRMATION,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
    STATES.HANDOFF,
  ]),
  [STATES.LANGUAGE_CHOICE]: new Set([
    STATES.INTENT_SELECT,
    STATES.CAPTURE,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
    STATES.HANDOFF,
  ]),
  [STATES.INTENT_SELECT]: new Set([
    STATES.CAPTURE,
    STATES.CONFIRMATION,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
    STATES.HANDOFF,
  ]),
  [STATES.CAPTURE]: new Set([
    STATES.CAPTURE,
    STATES.CONFIRMATION,
    STATES.REMINDER,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
    STATES.HANDOFF,
  ]),
  [STATES.CONFIRMATION]: new Set([
    STATES.CAPTURE,
    STATES.DISPATCH,
    STATES.REMINDER,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
    STATES.HANDOFF,
  ]),
  [STATES.DISPATCH]: new Set([
    STATES.PENDING,
    STATES.VERIFIED,
    STATES.FAILED,
    STATES.UNCERTAIN,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
  ]),
  [STATES.PENDING]: new Set([
    STATES.VERIFIED,
    STATES.FAILED,
    STATES.UNCERTAIN,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
  ]),
  [STATES.FAILED]: new Set([
    STATES.CAPTURE,
    STATES.HANDOFF,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
  ]),
  [STATES.UNCERTAIN]: new Set([
    STATES.VERIFIED,
    STATES.FAILED,
    STATES.HANDOFF,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
  ]),
  [STATES.VERIFIED]: new Set([STATES.OPT_OUT, STATES.TAKEOVER]),
  [STATES.REMINDER]: new Set([
    STATES.CAPTURE,
    STATES.CONFIRMATION,
    STATES.HANDOFF,
    STATES.OPT_OUT,
    STATES.TAKEOVER,
  ]),
  [STATES.HANDOFF]: new Set([STATES.OPT_OUT, STATES.TAKEOVER]),
  [STATES.OPT_OUT]: new Set(),
  [STATES.TAKEOVER]: new Set(),
});

export class StateTransitionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StateTransitionError';
  }
}

export function createInitialState({ reason, language = 'en', requiresLanguageChoice = false } = {}) {
  return {
    version: 1,
    step: requiresLanguageChoice ? STATES.LANGUAGE_CHOICE : STATES.GREETING,
    reason: reason ?? null,
    language,
    captured: {},
    pendingAction: null,
    proposal: null,
    confirmed: false,
    reminderSent: false,
    handoffTriggered: false,
    suppressed: false,
    takeover: false,
  };
}

export function transitionState(state, nextStep, decision) {
  if (!decision || decision.trusted !== true) {
    throw new StateTransitionError('Untrusted state transition');
  }
  const allowed = ALLOWED_TRANSITIONS[state?.step];
  if (!allowed || !allowed.has(nextStep)) {
    throw new StateTransitionError(`Invalid transition from ${state?.step} to ${nextStep}`);
  }
  return {
    ...state,
    step: nextStep,
    ...(decision.patch ?? {}),
    suppressed: nextStep === STATES.OPT_OUT ? true : state.suppressed,
    takeover: nextStep === STATES.TAKEOVER ? true : state.takeover,
  };
}

export function applyCorrection(state, fields) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    throw new StateTransitionError('Invalid correction fields');
  }
  const nextStep = state.step === STATES.CONFIRMATION ? STATES.CAPTURE : state.step;
  return {
    ...state,
    step: nextStep,
    confirmed: false,
    pendingAction: null,
    proposal: null,
    captured: { ...state.captured, ...fields },
  };
}
