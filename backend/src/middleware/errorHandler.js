import { errorMetadata } from '../utils/logger.js';

const publicErrorsByCode = new Map([
  ['INVALID_REQUEST', { status: 400, code: 'INVALID_REQUEST', message: 'Invalid request' }],
  ['EVAL_AUTH_FAILED', { status: 401, code: 'EVAL_AUTH_FAILED', message: 'Evaluator authentication failed' }],
  ['NOT_FOUND', { status: 404, code: 'NOT_FOUND', message: 'Not found' }],
  ['PAYLOAD_TOO_LARGE', { status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Payload too large' }],
  ['NOT_READY', { status: 503, code: 'NOT_READY', message: 'Service is not ready' }],
  ['EVAL_WRITE_UNRESOLVED', { status: 503, code: 'EVAL_WRITE_UNRESOLVED', message: 'Required write unresolved' }],
  ['EVAL_UNAVAILABLE', { status: 503, code: 'EVAL_UNAVAILABLE', message: 'Evaluator unavailable' }],
  ['EVAL_DEADLINE_EXCEEDED', { status: 504, code: 'EVAL_DEADLINE_EXCEEDED', message: 'Evaluator deadline exceeded' }],
]);
const internalError = { code: 'INTERNAL_ERROR', message: 'Internal server error' };

export function createErrorHandler({ logger }) {
  return (err, req, res, next) => {
    if (res.headersSent) return res.destroy ? res.destroy() : next(err);

    const known = publicErrorsByCode.get(err?.code);
    const expose = Boolean(known && err.expose === true && err.message === known.message);
    const statusCode = expose ? known.status : 500;
    logger.error('request_error', {
      component: 'http', event: 'request_error', method: req.method, path: req.path,
      statusCode, ...errorMetadata(err),
    });
    res.status(statusCode).json({
      error: expose ? { code: known.code, message: known.message } : internalError,
    });
  };
}
