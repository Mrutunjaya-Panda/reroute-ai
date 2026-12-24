import { readdirSync } from 'node:fs';
import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { createApp } from '../src/app.js';

function makeApp(mode) {
  return createApp({
    config: { NODE_ENV: mode, TRUST_PROXY_HOPS: 1, MONGODB_SERVER_SELECTION_TIMEOUT_MS: 25 },
    db: { checkReadiness: async () => true },
    logger: { info() {}, warn() {}, error() {} },
  });
}

const notFound = { error: { code: 'NOT_FOUND', message: 'Not found' } };

describe('production frontend', () => {
  const app = makeApp('production');

  it('serves the built page and hashed asset references', async () => {
    const { text } = await request(app).get('/').expect(200).expect('Content-Type', /html/);
    expect(text).toContain('id="root"');
    expect(text).toMatch(/\/assets\/index-[\w-]+\.js/);
    expect(text).toMatch(/\/assets\/index-[\w-]+\.css/);
  });

  it('serves a real JavaScript bundle', async () => {
    const assets = new URL('../../frontend/dist/assets/', import.meta.url);
    const file = readdirSync(assets).find(name => /^index-[\w-]+\.js$/.test(name));
    expect(file, 'Missing built JS bundle; run npm run build first').toBeDefined();
    await request(app).get(`/assets/${file}`).expect(200).expect('Content-Type', /javascript/);
  });

  it('falls back for GET and HEAD HTML navigation', async () => {
    await request(app).get('/planned').accept('html').expect(200, /id="root"/);
    await request(app).head('/planned').accept('html').expect(200).expect('Content-Type', /html/);
  });

  it.each(['/api', '/api/unknown', '/health/details', '/ready/details', '/assets/missing-file.js',
    '/assets/missing', '/missing.css'])('preserves JSON 404 for %s', async path => {
    await request(app).get(path).accept('html').expect('Content-Type', /json/).expect(404, notFound);
  });

  it.each(['application/json', '*/*', 'text/html;q=0'])('rejects fallback for Accept: %s', async accept => {
    await request(app).get('/planned').set('Accept', accept).expect(404, notFound);
  });

  it('does not fall back on POST', async () => {
    await request(app).post('/planned').accept('html').expect(404, notFound);
  });

  it('keeps health and readiness handlers ahead of static files', async () => {
    await request(app).get('/health').accept('html').expect(200, { status: 'ok' });
    await request(app).get('/ready').accept('html').expect(200, { status: 'ready' });
  });
});

it.each(['development', 'test'])('disables static files and HTML fallback in %s', async mode => {
  const app = makeApp(mode);
  await request(app).get('/').accept('html').expect(404, notFound);
  await request(app).get('/planned').accept('html').expect(404, notFound);
});
