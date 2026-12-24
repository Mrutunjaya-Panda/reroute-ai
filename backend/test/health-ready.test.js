import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';

function setup(checkReadiness) {
  const config = { TRUST_PROXY_HOPS: 2, MONGODB_SERVER_SELECTION_TIMEOUT_MS: 25 };
  const log = vi.fn();
  const logger = { info: log, warn: log, error: log };
  return { app: createApp({ config, db: { checkReadiness }, logger }), log };
}

it('serves liveness without touching Mongo and applies security middleware', async () => {
  const check = vi.fn(() => { throw new Error('offline'); });
  const { app } = setup(check);
  expect(app.get('trust proxy')).toBe(2);
  const response = await request(app).get('/health').expect(200, { status: 'ok' });
  expect(check).not.toHaveBeenCalled();
  expect(response.headers['x-powered-by']).toBeUndefined();
  expect(response.headers['x-content-type-options']).toBe('nosniff');
});

it('reports readiness on success', async () => {
  await request(setup(async () => true).app).get('/ready').expect(200, { status: 'ready' });
});

it.each([
  ['false', async () => false],
  ['rejection', async () => { throw new Error('PRIVATE_SENTINEL'); }],
  ['timeout', () => new Promise(() => {})],
])('returns a bounded sanitized failure on %s', async (_, check) => {
  const { app, log } = setup(check);
  await request(app).get('/ready').timeout(1000).expect(503, {
    error: { code: 'NOT_READY', message: 'Service is not ready' },
  });
  expect(log).toHaveBeenCalledWith('readiness_failed', expect.any(Object));
  expect(JSON.stringify(log.mock.calls)).not.toContain('PRIVATE_SENTINEL');
});
