const STOP_RE = /^(?:s[\s-]*t[\s-]*o[\s-]*p|unsubscribe|opt[\s-]?out|band\s+karo|நிறுத்து)\s*[.!]*$/i;

export function isStopCommand(text = '') {
  if (typeof text !== 'string') return false;
  return STOP_RE.test(text.trim());
}

export function buildStopDecision({ alreadySuppressed = false } = {}) {
  return Object.freeze({
    stop: true,
    suppress: true,
    ack: !alreadySuppressed,
    cancelTypes: Object.freeze(['reminder', 'handoff']),
    intent: Object.freeze({
      operation: 'opt-out',
      trigger: 'STOP',
    }),
    honestNonUndo: true,
  });
}
