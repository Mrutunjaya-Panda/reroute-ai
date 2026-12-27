import { randomUUID } from 'node:crypto';
import { renderTemplate } from '../src/conversation/templates.js';
import { isDeepStrictEqual } from 'node:util';
import { reattemptDateOptions, VALID_SLOTS } from '../src/policies/reattempt.js';

// Owner only. One read-only preflight and one confirmed reattempt against the
// fixed deployed evaluator and fixed TMS sandbox host. Never prints keys, AWB,
// conversation IDs, response text, addresses or raw provider bodies.
const SERVICE = 'https://reroute-ai-2jxn.onrender.com';
const TMS = 'https://d2fx6o52qv8n2b.cloudfront.net';
const SCHEDULING_REASONS = new Set(['CUSTOMER_NOT_REACHABLE', 'FUTURE_DELIVERY_REQUESTED']);

const fail = (safeCode, details) => Object.assign(new Error('Live evaluator smoke stopped'), { safeCode, details });

async function request(url, { method = 'GET', token, body, timeoutMs = 15000 } = {}) {
  let response;
  try {
    response = await fetch(url, {
      method, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Accept: 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });
  } catch {
    throw fail('NETWORK_OR_TIMEOUT');
  }
  let json = null;
  try { json = await response.json(); } catch { /* Sanitized status is still authoritative. */ }
  return { status: response.status, json };
}

const countMessages = json => Array.isArray(json?.messages) ? json.messages.length : null;

async function run() {
  const env = process.env;
  const key = env.EVALUATOR_TMS_API_KEY;
  if (env.SMOKE_APPROVAL !== 'confirm-one-reattempt') throw fail('ONE_WRITE_APPROVAL_REQUIRED');
  if (typeof key !== 'string' || !/^[A-Za-z0-9._~+/-]+=*$/.test(key) || key === env.DEMO_TMS_API_KEY) {
    throw fail('EVALUATOR_KEY_REQUIRED');
  }
  const awb = env.SMOKE_AWB;
  if (typeof awb !== 'string' || !/^[A-Za-z0-9_-]+$/.test(awb)) throw fail('SMOKE_AWB_REQUIRED');
  const slot = (env.SMOKE_SLOT ?? 'morning').trim().toLowerCase();
  if (!VALID_SLOTS.includes(slot)) throw fail('SMOKE_SLOT_INVALID');
  const now = Date.now();
  const chosen = reattemptDateOptions(() => now).find(option => option.relative !== 'today');
  if (!chosen) throw fail('NO_VALID_DATE');

  const report = {
    ok: false, utc: new Date(now).toISOString(), date: chosen.date, slot,
    http: {}, messages: {}, checks: { targetEligible: false, baselineClear: false, proposalNoWrite: false,
      confirmAccepted: false, readBackMatch: false },
  };

  // Preflight is strictly GET-only. Validate the target before any POST.
  const lookup = await request(`${TMS}/v1/ndr?awb=${encodeURIComponent(awb)}`, { token: key });
  const event = lookup.status === 200 && Array.isArray(lookup.json?.data) ? lookup.json.data[0] : null;
  if (!event || event.awb !== awb || event.status !== 'open' || !SCHEDULING_REASONS.has(event.reason_code)) {
    throw fail('INELIGIBLE_TARGET');
  }
  report.checks.targetEligible = true;

  const baseline = await request(`${TMS}/v1/shipments/${encodeURIComponent(awb)}`, { token: key });
  const before = baseline.status === 200 ? baseline.json : null;
  if (!before || before.awb !== awb || before.status !== 'NDR' || before.opted_out !== false ||
      before.next_attempt !== null || !Array.isArray(before.timeline)) {
    throw fail('BASELINE_NOT_CLEAR');
  }
  const scheduledBefore = before.timeline.filter(entry => entry?.event === 'REATTEMPT_SCHEDULED').length;
  report.checks.baselineClear = true;

  const init = await request(`${SERVICE}/api/eval/conversations`, {
    method: 'POST', timeoutMs: 60000,
    body: { awb, tms_api_key: key, idempotency_key: `owner-live-init-${randomUUID()}` },
  });
  report.http.init = init.status;
  report.messages.init = countMessages(init.json);
  if (init.status !== 200 || !/^[0-9a-f-]{36}$/i.test(init.json?.conversation_id ?? '') || !report.messages.init) {
    throw fail('INIT_FAILED', report);
  }
  const conversationId = init.json.conversation_id;

  const propose = await request(`${SERVICE}/api/eval/conversations/${conversationId}/messages`, {
    method: 'POST', timeoutMs: 40000,
    body: { text: `Please reattempt on ${chosen.date} ${slot}.`, idempotency_key: `owner-live-propose-${randomUUID()}` },
  });
  report.http.propose = propose.status;
  report.messages.propose = countMessages(propose.json);
  const matches = ['en','hi','hinglish','ta'].some(lang => propose.json?.messages?.[0]?.text ===
    renderTemplate('confirm_repeat', lang, {date: chosen.date, slot}));
  if (propose.status !== 200 || report.messages.propose !== 1 || !matches) throw fail('PROPOSAL_FAILED', report);

  const proposed = await request(`${TMS}/v1/shipments/${encodeURIComponent(awb)}`, { token: key });
  report.http.proposalReadBack = proposed.status;
  const unchanged = proposed.status === 200 && proposed.json?.status === 'NDR' &&
    isDeepStrictEqual(proposed.json, before) && proposed.json?.opted_out === false &&
    proposed.json?.timeline?.filter(entry => entry?.event === 'REATTEMPT_SCHEDULED').length === scheduledBefore;
  if (!unchanged) throw fail('UNEXPECTED_WRITE_BEFORE_CONFIRMATION', report);
  report.checks.proposalNoWrite = true;

  const confirm = await request(`${SERVICE}/api/eval/conversations/${conversationId}/messages`, {
    method: 'POST', timeoutMs: 40000,
    body: { text: 'Yes, confirm', idempotency_key: `owner-live-confirm-${randomUUID()}` },
  }).catch(() => ({status:null,json:null}));
  report.http.confirm = confirm.status;
  if (confirm.status === 429) throw fail('RATE_LIMITED', report);
  report.messages.confirm = countMessages(confirm.json);
  report.checks.confirmAccepted = confirm.status === 200 && !!report.messages.confirm;

  // Independent read-back: never treat a POST echo as verification.
  const final = await request(`${TMS}/v1/shipments/${encodeURIComponent(awb)}`, { token: key });
  report.http.readBack = final.status;
  const after = final.status === 200 ? final.json : null;
  const scheduledAfter = after?.timeline?.filter(entry => entry?.event === 'REATTEMPT_SCHEDULED').length;
  report.checks.readBackMatch = !!after && after.awb === awb &&
    after.status === 'REATTEMPT_SCHEDULED' &&
    after.next_attempt?.date === chosen.date && after.next_attempt?.slot === slot &&
    after.opted_out === false && scheduledAfter === scheduledBefore + 1;
  report.ok = report.checks.confirmAccepted && report.checks.readBackMatch;
  report.utc = new Date().toISOString();
  console.log(JSON.stringify(report));
  process.exitCode = report.ok ? 0 : 1;
}

run().catch(error => {
  const summary = { ...(error.details ?? {}), ok: false,
    utc: new Date().toISOString(), error: error.safeCode ?? 'LIVE_SMOKE_FAILED' };
  console.error(JSON.stringify(summary));
  process.exitCode = 1;
});
