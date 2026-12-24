import express from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { createLogger } from '../src/utils/logger.js';
import { createRequestLogger } from '../src/middleware/requestLogger.js';

function capture(level) {
  const lines = [];
  const logger = createLogger({ level, stream: { write: line => lines.push(line) } });
  return { lines, logger };
}

it('writes only scalar allowlisted metadata and safe identifiers as JSON lines', () => {
  const { logger, lines } = capture();
  const err = new Error('SENTINEL');
  logger.error('failed', {
    errorName: err.name, errorCode: 'E_FAIL', errorMessage: err.message, stack: err.stack,
    password: 'SENTINEL', token: 'SENTINEL', body: 'SENTINEL', headers: 'SENTINEL',
    query: 'SENTINEL', event: err, component: 'db',
  });
  logger.warn('invalid', { errorName: 'bad SENTINEL', errorCode: 'SENTINEL:123' });
  expect(lines.join('')).not.toContain('SENTINEL');
  expect(lines.join('').split('\n')).toHaveLength(3);
  const record = JSON.parse(lines[0]);
  expect(record).toEqual({ time: new Date(record.time).toISOString(), level: 'error',
    message: 'failed', component: 'db', errorName: 'Error', errorCode: 'E_FAIL' });
});

it('filters below the configured threshold', () => {
  const { logger, lines } = capture('warn');
  for (const method of ['debug', 'info', 'warn', 'error']) logger[method]('event');
  expect(lines.map(line => JSON.parse(line).level)).toEqual(['warn', 'error']);
});

it.each([[200, 'info'], [400, 'warn'], [500, 'error']])('logs one sanitized completion for %i', async (statusCode, level) => {
  const { logger, lines } = capture();
  const app = express();
  app.use(express.json(), createRequestLogger({ logger }));
  app.post('/secret', (req, res) => res.sendStatus(statusCode));
  await request(app).post('/secret?token=SENTINEL_QUERY').set('Cookie', 'id=SENTINEL_COOKIE')
    .set('Authorization', 'SENTINEL_HEADER').send({ data: 'SENTINEL_BODY' }).expect(statusCode);
  expect(lines).toHaveLength(1);
  expect(lines[0]).not.toContain('SENTINEL');
  const record = JSON.parse(lines[0]);
  expect(record).toMatchObject({ level, component: 'http', event: 'request_completed',
    method: 'POST', path: '/secret', statusCode, requestId: expect.stringMatching(/^[a-f0-9-]{36}$/) });
  expect(record.durationMs).toBeGreaterThanOrEqual(0);
});
