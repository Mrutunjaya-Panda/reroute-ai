import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createErrorHandler } from '../src/middleware/errorHandler.js';
import { notFound } from '../src/middleware/notFound.js';
import { createLogger } from '../src/utils/logger.js';

function setup(error) {
  const lines = [];
  const logger = createLogger({ stream: { write: line => lines.push(line) } });
  const app = express();
  app.get('/failure', () => { throw error; });
  app.use(notFound);
  app.use(createErrorHandler({ logger }));
  return { app, lines };
}

it('returns a fixed JSON 404 without reflecting the request', async () => {
  await request(setup().app).get('/SENTINEL_PATH?q=SENTINEL_QUERY')
    .expect('Content-Type', /application\/json/)
    .expect(404, { error: { code: 'NOT_FOUND', message: 'Not found' } });
});

it.each([{}, { status: 503, expose: true, code: 'NOT_READY' }])('hides unexpected errors even with an untrusted expose flag %j', async fields => {
  const err = Object.assign(new Error('SENTINEL_SECRET mongodb+srv://SENTINEL'), fields);
  const { app, lines } = setup(err);
  const response = await request(app).get('/failure?q=SENTINEL_QUERY').set('Cookie', 'id=SENTINEL')
    .expect(500, { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  expect(response.text + lines.join('')).not.toMatch(/SENTINEL|mongodb|stack/i);
  expect(lines.map(line => JSON.parse(line))).toEqual([{
    time: expect.any(String), level: 'error', message: 'request_error', component: 'http',
    event: 'request_error', method: 'GET', path: '/failure', statusCode: 500, errorName: 'Error',
    ...(fields.code && { errorCode: fields.code }),
  }]);
});

it('exposes a matching operational error using the valid statusCode', async () => {
  const error = { code: 'NOT_READY', message: 'Service is not ready' };
  const { app } = setup({ ...error, expose: true, status: 600, statusCode: 503 });
  await request(app).get('/failure').expect(503, { error });
});

it('delegates after headers are sent', () => {
  const next = vi.fn();
  const err = new Error();
  createErrorHandler({})(err, {}, { headersSent: true }, next);
  expect(next).toHaveBeenCalledExactlyOnceWith(err);
});
