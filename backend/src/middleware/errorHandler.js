import { errorMetadata } from '../utils/logger.js';

const publicErrors = new Map([
  [404, { code: 'NOT_FOUND', message: 'Not found' }],
  [503, { code: 'NOT_READY', message: 'Service is not ready' }],
]);
const internalError = { code: 'INTERNAL_ERROR', message: 'Internal server error' };

export function createErrorHandler({ logger }) {
  return (err, req, res, next) => {
    // Express's final handler can print the original exception to stderr.
    if (res.headersSent) return res.destroy ? res.destroy() : next(err);

    const status = [err?.status, err?.statusCode].find(value =>
      Number.isInteger(value) && value >= 400 && value <= 599);
    const known = publicErrors.get(status);
    const expose = known && err.expose === true && err.code === known.code && err.message === known.message;
    const statusCode = expose ? status : 500;
    logger.error('request_error', {
      component: 'http', event: 'request_error', method: req.method, path: req.path,
      statusCode, ...errorMetadata(err),
    });
    res.status(statusCode).json({ error: expose ? known : internalError });
  };
}
