import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

export function createRequestLogger({ logger }) {
  return (req, res, next) => {
    const start = performance.now();
    const requestId = randomUUID();
    const { method, path } = req;
    res.once('finish', () => {
      const { statusCode } = res;
      const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
      logger[level]('request_completed', {
        component: 'http', event: 'request_completed', requestId, method, path,
        statusCode, durationMs: performance.now() - start,
      });
    });
    next();
  };
}
