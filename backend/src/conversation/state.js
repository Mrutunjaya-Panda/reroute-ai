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

import {binding} from '../policies/addressExtract.js';
const addressKeys=['house','addressLine','landmark','city','pin'];
// Blank edits revoke a field. Never promote a legacy/unproven value into a new review.
export function reviseAddress(state, edit, revision, structured, candidates) {
  const captured={}, addressSources={};
  const destination=structured ? revision : candidates?.destination??state.destination??revision;
  for(const key of addressKeys){
    if(Object.hasOwn(edit,key)){
      if(edit[key]===undefined)continue;
      captured[key]=edit[key];
      if(edit[key]){
        const source=structured?{source:'structured',revision,role:key,destination}:candidates?.sources?.[key];
        if(structured)source.binding=binding(edit[key],source);
        if(source?.revision===revision && source.role===key && source.destination===destination &&
           source.source===(structured?'structured':'customer') && source.binding===binding(edit[key],source))addressSources[key]=source;
        else captured[key]='';
      }
    }else if(state.addressSources?.[key]?.destination===destination && state.captured[key] &&
      state.addressSources[key].revision<revision && state.addressSources[key].role===key &&
      state.addressSources[key].binding===binding(state.captured[key],state.addressSources[key])){
      captured[key]=state.captured[key];
      addressSources[key]=state.addressSources[key];
    }else if(Object.hasOwn(state.captured,key))captured[key]='';
  }
  const addressResidue=!structured && (candidates?.residue??state.addressResidue??false);
  // Unassigned place text may itself be a city. Don't synthesize shipment
  // evidence while the customer still needs to restate the destination.
  const pendingProperty=candidates?.pendingProperty??null;
  if(addressResidue && !pendingProperty && captured.city===undefined)captured.city='';
  return {...state,captured,addressSources,destination,addressResidue,pendingProperty,addressPrompt:null,pendingAction:null,proposal:null,confirmed:false};
}

export function groundedAddress(state,revision){
  const occupied=[];
  function uniqueSpan(span,source){
    if(!span||![span.turn,span.start,span.end,span.length].every(Number.isSafeInteger)||span.end>span.length||
       span.turn<state.destination||span.turn>source.revision||span.start<0||span.end<=span.start||
       occupied.some(s=>s.turn===span.turn&&s.start<span.end&&s.end>span.start))return false;
    occupied.push(span);
    return true;
  }
  return !state.addressResidue && state.addressPrompt===null && addressKeys.every(key=>{
    const evidence=state.addressSources?.[key];
    const value=state.captured[key];
    if(typeof value!=='string'||!value||!evidence||evidence.binding!==binding(value,evidence))return false;
    const components=value.split(', ');
    return Number.isSafeInteger(state.destination)&&state.destination>0&&evidence.role===key&&evidence.destination===state.destination&&
      Number.isInteger(evidence.revision)&&evidence.revision>=state.destination&&evidence.revision<=revision&&
      (evidence.source==='structured'&&evidence.revision===state.destination||
       evidence.source==='customer'&&Array.isArray(evidence.spans)&&evidence.spans.length===components.length&&
         evidence.spans.at(-1)?.turn===evidence.revision&&evidence.spans.every((s,i,spans)=>uniqueSpan(s,evidence)&&
           (key==='pin'?[6,7].includes(s.end-s.start):s.end-s.start===components[i].length)&&
           (!i||spans[i-1].turn<s.turn||spans[i-1].turn===s.turn&&spans[i-1].end<=s.start))||
       key==='city'&&evidence.source==='shipment'&&state.captured.city===state.context.city?.trim());
  });
}
