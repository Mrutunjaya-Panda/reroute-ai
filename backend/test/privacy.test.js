import express from 'express';
import request from 'supertest';
import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createLogger } from '../src/utils/logger.js';
import { createErrorHandler } from '../src/middleware/errorHandler.js';
import { createRequestLogger } from '../src/middleware/requestLogger.js';
import { createRuntime } from '../src/runtime.js';
import { loadTmsConfig } from '../src/config/tms.js';
import { withMongo } from './support/mongo.js';
import { shipment, lookup, writes } from './support/tms.js';
import { intents } from './support/upstream.js';

it('contains nested failures, request data and partially sent response errors', async () => {
  const lines = [];
  const logger = createLogger({ stream: { write: line => lines.push(JSON.parse(line)) } });
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  try {
    const app = express();
    app.use(createRequestLogger({ logger }), express.json());
    const err = Object.assign(new Error('PRIVATE_exception', { cause: Error('PRIVATE_nested') }),
      { name: 'PRIVATE_name', code: 'PRIVATE_code', stack: 'PRIVATE_stack' });
    app.post('/:awb', (req, res) => {
      if (req.body.interrupt) res.write('started');
      throw err;
    });
    app.use(createErrorHandler({ logger }));
    const result = await request(app).post('/PRIVATE_path?q=PRIVATE_query').set('Authorization', 'Bearer PRIVATE_auth')
      .send({ value: 'PRIVATE_body' }).expect(500);
    await request(app).post('/PRIVATE_path').send('{PRIVATE_bad').type('json').expect(500);
    await expect(request(app).post('/PRIVATE_path').send({ interrupt: true })).rejects.toThrow();
    logger.error('PRIVATE_message', { component: 'PRIVATE_component', event: 'PRIVATE_event', err });
    expect(lines.filter(x => x.event === 'request_error')).toHaveLength(2);
    expect(lines.some(x => x.event === 'request_completed' && x.statusCode === 500)).toBe(true);
    expect(JSON.stringify([result.body, lines, stderr.mock.calls])).not.toMatch(/PRIVATE_|stack|cause/);
  } finally { stderr.mockRestore(); }
});

it('keeps upstream data out of diagnostics, job payloads, action DTOs and outbound refusal reasons', () => withMongo(async connection => {
  const config = loadTmsConfig({ TMS_ENABLED: 'true', TMS_MAX_ATTEMPTS: '1',
    TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'), TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64') });
  const awb = 'PRIVATE_awb';
  const data = { ...shipment, awb, address: { ...shipment.address, line1: 'PRIVATE_address' },
    timeline: [{ ...shipment.timeline[0], detail: 'PRIVATE_detail' }] };
  const event = { ...lookup.data[0], awb, courier_remark: 'PRIVATE_remark',
    customer: { ...lookup.data[0].customer, name: 'PRIVATE_customer' } };
  const lines = [], bodies = [];
  const logger = createLogger({ stream: { write: line => lines.push(line) } });
  const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  const fetchImpl = async (url, { method, body, headers }) => {
    if (headers.Authorization.endsWith('rejected')) return Response.json(event, { status: 401 });
    if (headers.Authorization.endsWith('malformed')) return Response.json({ payment_link: 'https://example.invalid/PRIVATE_url' });
    if (headers.Authorization.endsWith('interrupted')) throw Error('PRIVATE_upstream');
    if (method === 'POST') {
      bodies.push(body);
      data.status = 'RTO_CONFIRMED';
      data.timeline.push({ event: data.status, at: '2026-12-22T12:00:00Z', detail: 'PRIVATE_detail2' });
      return Response.json({ ...writes[3][2], awb });
    }
    return Response.json(url.includes('ndr') ? { ...lookup, data: [event] } : data);
  };
  let runtime;
  try {
    runtime = await createRuntime({ config, connection, fetchImpl, logger });
    const service = await runtime.evaluator('PRIVATE_key', awb);
    expect(await service.refresh(awb)).toBe(true);
    const result = await service.dispatch({ awb, version: 1, intent: intents[3], confirmationId: 'one' });
    expect(result.ok).toBe(true);
    expect(bodies).toEqual([JSON.stringify(writes[3][1])]);
    for (const kind of ['rejected', 'malformed', 'interrupted']) {
      await expect(runtime.evaluator(`PRIVATE_${kind}`, awb)).rejects.toThrow();
    }
    const { keyFingerprint } = await connection.db.collection('tms_credentials').findOne();
    logger.warn('drain_failed', { component: 'worker', event: 'drain_failed', errorCode: keyFingerprint });
    const jobs = await connection.db.collection('jobs').find().toArray();
    expect(jobs).toHaveLength(1);
    const history = await service.history(awb);
    expect(history.at(-1).verified).toBe(true);
    const output = JSON.stringify([result, history, jobs, lines, bodies, stderr.mock.calls]);
    expect(output).toContain('drain_failed');
    expect(output).not.toMatch(/PRIVATE_|courier_remark|payment_link|Authorization|stack/);
    expect(output).not.toContain(keyFingerprint);
  } finally { await runtime?.stop(); stderr.mockRestore(); }
}), 10000);
