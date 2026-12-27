const STOP_RE = /^(?:s[\s-]*t[\s-]*o[\s-]*p|unsubscribe|opt[\s-]?out|band\s+karo|நிறுத்து)\s*[.!]*$/i;

export function isStopCommand(text = '') {
  if (typeof text !== 'string') return false;
  const command=text.trim().replace(/’/g, "'");
  if (STOP_RE.test(command)) return true;
  if (/^(?:please\s+)?stop\s+contacting\s+me\b/i.test(command)) return true;
  // Require a command boundary or an explicit messaging object, not a location.
  return /(?:^|[,;.!।]\s*|\b(?:and|but)\s+)(?:please\s+)?(?:stop|unsubscribe|opt[ -]?out|band karo|बंद करो|நிறுத்து)(?=$|[,;.!।]|\s+(?:please|now|and|but|messaging|sending|messages|texting|calling)\b)/i.test(command) ||
    /(?:^|\s)(?:do not|don't|never)\s+(?:message|text|contact|call)\s+me\b|\b(?:messages?|sms|calls?)\s+(?:mat bhejo|band karo)\b|(?:संदेश|मैसेज)\s*(?:बंद करो|मत भेजो|बंद करें)|(?:செய்தி|செய்திகளை)\s*(?:அனுப்ப வேண்டாம்|நிறுத்து)/i.test(command);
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
