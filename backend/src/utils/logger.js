const levels = ['debug', 'info', 'warn', 'error'];
const events = new Set(['request_completed', 'request_error', 'connected', 'disconnected', 'reconnected',
  'error', 'connection_error', 'connect_failed', 'readiness_failed', 'drain_failed', 'close_failed',
  'shutdown', 'listen_failed', 'unhandled_rejection', 'uncaught_exception', 'failed', 'invalid', 'event']);
const messages = new Set([...events, 'shutdown: manual', 'shutdown: SIGINT', 'shutdown: SIGTERM']);
const names = new Set(['Error', 'TypeError', 'SyntaxError', 'MongoServerError', 'MongoNetworkError', 'AbortError']);
const codes = new Set(['NOT_READY', 'NOT_FOUND', 'E_DB', 'E_FAIL', 'ETIMEDOUT', 'ECONNRESET', 11000]);
const fields = {
  component: v => ['http', 'db', 'server', 'worker'].includes(v), event: v => events.has(v),
  method: v => ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD', 'PATCH'].includes(v),
  path: v => ['/', '/health', '/ready', '/api/health', '/api/ready', '/failure', '/secret'].includes(v),
  requestId: v => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v),
  statusCode: v => Number.isInteger(v) && v >= 100 && v <= 599,
  durationMs: v => Number.isFinite(v) && v >= 0,
  errorName: v => names.has(v), errorCode: v => codes.has(v),
};

export function errorMetadata(err) {
  const metadata = {};
  if (names.has(err?.name)) metadata.errorName = err.name;
  if (codes.has(err?.code)) metadata.errorCode = err.code;
  return metadata;
}

// Messages are fixed event text supplied by application code, not exception text.
export function createLogger({ level = 'info', stream = process.stdout } = {}) {
  const logger = {};
  for (const [priority, severity] of levels.entries()) {
    logger[severity] = (message, context = {}) => {
      if (priority < levels.indexOf(level) || typeof message !== 'string') return;
      const record = { time: new Date().toISOString(), level: severity, message: messages.has(message) ? message : 'event' };
      for (const [key, allowed] of Object.entries(fields)) {
        const value = context?.[key];
        if (allowed(value)) record[key] = value;
      }
      stream.write(`${JSON.stringify(record)}\n`);
    };
  }
  return logger;
}
