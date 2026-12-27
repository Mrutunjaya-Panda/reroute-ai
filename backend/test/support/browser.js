import { randomBytes } from 'node:crypto';
import { createRuntime } from '../../src/runtime.js';
import { loadConfig } from '../../src/config/index.js';
import { hashPassword } from '../../src/security/browser.js';
import { reasons } from '../../src/browser/input.js';
import { event, lookup, shipment } from './tms.js';

export const config = loadConfig({ MONGODB_URI: 'mongodb://localhost/test', TMS_ENABLED: 'true', TMS_DEMO_ENABLED: 'true',
  TMS_ENCRYPTION_KEY: randomBytes(32).toString('base64'), TMS_FINGERPRINT_KEY: randomBytes(32).toString('base64'),
  DEMO_TMS_API_KEY: 'synthetic', BROWSER_AUTH_ENABLED: 'true', BROWSER_SESSION_SECRET: randomBytes(32).toString('hex'),
  DEMO_OPERATOR_USER: 'demo', DEMO_OPERATOR_PASS_HASH: hashPassword('sample'), PRIVATE_OPERATOR_USER: 'private',
  PRIVATE_OPERATOR_PASS_HASH: hashPassword('second'), PRIVATE_TENANT_ACL: 'one' });

export async function setup(connection, lost = false, copies = 1, clock = Date.now(), language = null) {
  let at = clock;
  const data = Array.from({ length: copies * reasons.length }, (_, i) => ({ ...event, awb: `DEMO${i}`, ndr_id: `N${i}`,
    customer: { ...event.customer, preferred_language: language },
    attempted_at: new Date(at - i * 60000).toISOString(), reason_code: reasons[i % reasons.length] }));
  const posts = [];
  const fetchImpl = async (url, { method, headers, body }) => {
    if (headers.Authorization !== 'Bearer synthetic') throw Error('Wrong key');
    const pincode = url.match(/560001|600001/)?.[0];
    if (pincode) return Response.json({ pincode, valid: true, serviceable: pincode === '560001' });
    const row = data.find(d => url.match(/DEMO\d+/)?.[0] === d.awb);
    if (!row) return Response.json({ data, total: data.length, page: 1, per_page: 50, next_page: null });
    if (url.includes('?awb=')) return Response.json({ ...lookup, data: [{ ...row, status: 'open' }] });
    if (method === 'POST') {
      posts.push({ awb: row.awb, ...JSON.parse(body) });
      if (lost) throw Error('lost response');
    }
    const effect = posts.find(p => p.awb === row.awb);
    const state = { ...shipment, address: { ...shipment.address, pincode: '560001' }, awb: row.awb, payment_link: null };
    if (effect?.line1 && !lost) {
      const { line1, landmark, city, pincode } = effect;
      state.address = { line1, landmark, city, pincode };
      state.timeline = [...shipment.timeline, { at: '2026-12-25T10:00:00Z', event: 'ADDRESS_UPDATED', detail: '' }];
    } else if (effect && !lost) Object.assign(state, { status: 'REATTEMPT_SCHEDULED', next_attempt: { date: effect.date, slot: effect.slot },
      timeline: [...shipment.timeline, { at: '2026-12-25T10:00:00Z', event: 'REATTEMPT_SCHEDULED', detail: '' }] });
    return Response.json(state);
  };
  const runtime = await createRuntime({ connection, config: config.tms, browser: config.browser, bootstrapDemo: true,
    autoDrain: false, fetchImpl, now: () => at });
  await runtime.tick();
  return { runtime, posts, advance: ms => { at += ms; } };
}
