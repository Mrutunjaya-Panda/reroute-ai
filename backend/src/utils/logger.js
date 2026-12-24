const levels = ['debug', 'info', 'warn', 'error'];
const fields = new Set(['component', 'event', 'requestId', 'method', 'path',
  'statusCode', 'durationMs', 'errorName', 'errorCode']);

function safeIdentifier(value) {
  return (typeof value === 'string' || Number.isSafeInteger(value)) &&
    /^[A-Za-z0-9_]{1,64}$/.test(value);
}

export function errorMetadata(err) {
  const metadata = {};
  if (safeIdentifier(err?.name)) metadata.errorName = err.name;
  if (safeIdentifier(err?.code)) metadata.errorCode = err.code;
  return metadata;
}

// Messages are fixed event text supplied by application code, not exception text.
export function createLogger({ level = 'info', stream = process.stdout } = {}) {
  const logger = {};
  for (const [priority, severity] of levels.entries()) {
    logger[severity] = (message, context = {}) => {
      if (priority < levels.indexOf(level) || typeof message !== 'string') return;
      const record = { time: new Date().toISOString(), level: severity, message };
      for (const key of fields) {
        const value = context?.[key];
        if (!['string', 'number', 'boolean'].includes(typeof value)) continue;
        if ((key === 'errorName' || key === 'errorCode') && !safeIdentifier(value)) continue;
        if (typeof value === 'string' && /mongodb(?:\+srv)?:/i.test(value)) continue;
        record[key] = key === 'path' && typeof value === 'string' ? value.split('?')[0] : value;
      }
      stream.write(`${JSON.stringify(record)}\n`);
    };
  }
  return logger;
}
