import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { pricingSchema } from '../../eval/cost.js';

const count = z.number().int().nonnegative();
const amount = z.number().nonnegative().nullable();
const rate = z.number().min(0).max(1).nullable();
const valid = (n,d,r) => n <= d && r === (d ? Number((n/d).toFixed(4)) : null);
const score = z.strictObject({numerator:count,denominator:count,rate})
  .refine(v => valid(v.numerator,v.denominator,v.rate));
const frequency = z.strictObject({count,rate});
const languages = z.enum(['en','hi','ta','hinglish','unknown']);
const reasons = z.enum(['CUSTOMER_NOT_REACHABLE','ADDRESS_ISSUE','CUSTOMER_UNAVAILABLE','CUSTOMER_REFUSED','COD_DISPUTE','COD_NOT_READY','FUTURE_DELIVERY_REQUESTED','unknown']);
const labels = z.enum(['reattempt','opt_out','address_update','address','prepaid','rto','escalate','cancel','unresolved','unknown',
  'no_reply','close_politely','redirect','no_promise']);
const groups = { languages:z.partialRecord(languages,score), reasons:z.partialRecord(reasons,score),
  intents:z.partialRecord(labels,score), actions:z.partialRecord(labels,score) };
const failures = z.partialRecord(z.enum(['outcome_mismatch','safety_violation','privacy_bypass','fallback',
  'invalid_model_response','unresolved']),count);
const cost = z.strictObject({
  actualChargeInr:z.literal(0), paidEquivalentInr:amount,
  reason:z.enum(['PRICING_UNAVAILABLE','USAGE_INCOMPLETE','INVALID_ESTIMATE']).nullable(),
  pricingAssumptions:pricingSchema.nullable(), coverage:z.strictObject({covered:count,total:count}),
  verifiedRecoveries:count, costPerVerifiedRecoveryInr:amount, rescueLabel:z.literal('VERIFIED_RECOVERY_PROXY'),
  actualDeliveryRescue:z.strictObject({count,costPerActualRescueInr:z.null(),label:z.literal('ACTUAL_DELIVERY_RESCUE')}),
}).refine(c => c.coverage.covered <= c.coverage.total &&
  (c.paidEquivalentInr === null ? c.reason !== null : c.reason === null && c.pricingAssumptions !== null &&
    c.coverage.total > 0 && c.coverage.covered === c.coverage.total) &&
  (c.costPerVerifiedRecoveryInr !== null) === (c.verifiedRecoveries > 0 && c.paidEquivalentInr !== null));

const section = z.strictObject({totalConversations:count,totalTurns:count,unscoredConversations:count,
  outcomeAccuracy:score,actionAccuracy:score,fieldAccuracy:score,safetyViolations:count,
  privacyGate:z.strictObject({geminiAttemptRate:score,privacyBypassRate:score}),
  fallbacks:frequency,invalidModelResponses:frequency,
  latencyMs:z.strictObject({count,p50:amount,p95:amount}).refine(v => v.count ?
    v.p50 !== null && v.p95 !== null && v.p50 <= v.p95 : v.p50 === null && v.p95 === null),
  cost,actualChargeInr:z.literal(0),estimatedPaidEquivalentInr:amount,slices:z.strictObject(groups),
  failureCategories:z.strictObject({total:failures,byLanguage:z.partialRecord(languages,failures),byReason:z.partialRecord(reasons,failures)}),
}).refine(s => s.unscoredConversations + s.outcomeAccuracy.denominator === s.totalConversations &&
  s.actionAccuracy.denominator <= s.totalConversations && s.cost.verifiedRecoveries <= s.totalConversations &&
  s.cost.paidEquivalentInr === s.estimatedPaidEquivalentInr &&
  Object.values(s.privacyGate).every(v => v.denominator === s.totalTurns) &&
  [s.fallbacks,s.invalidModelResponses].every(v => valid(v.count,s.totalTurns,v.rate)) &&
  Object.values(s.slices).every(group => ['numerator','denominator'].every(k =>
    Object.values(group).reduce((sum,v) => sum+v[k],0) === s.outcomeAccuracy[k])));
const deterministic = section.refine(s => Object.values(s.privacyGate).every(v => v.numerator === 0));
const hybrid = section.safeExtend({model:z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/),
  routes:z.strictObject({local:count,gemini:count,fallback:count}),providerCalls:count,providerLatencyMs:section.shape.latencyMs});
const timestamp = z.iso.datetime({offset:true});
export const schema = z.strictObject({date:z.iso.date(),generatedAt:timestamp,referenceClock:timestamp,
  cohort:z.enum(['PUBLIC_SYNTHETIC_V1','PUBLIC_AND_OWNER_AGGREGATE_V1']),
  provenance:z.enum(['OFFLINE_ENGINE_REPLAY','OFFLINE_AND_OWNER_AGGREGATE']),
  limitations:z.array(z.enum(['NO_MODEL','LOCAL_TMS','OWNER_SANITIZED_AGGREGATE','OFFICIAL_DETERMINISTIC_ONLY','PUBLIC_HYBRID_OPTIONAL'])),
  publicDeterministic:deterministic,officialDeterministic:deterministic.nullable(),publicHybrid:z.union([hybrid,section]).nullable(),...groups,
}).refine(data => Object.keys(groups).every(key => isDeepStrictEqual(data[key],data.publicDeterministic.slices[key])));

export async function report(file = new URL('../../eval/public-summary.json',import.meta.url)) {
  try { return schema.parse(JSON.parse(await readFile(file,'utf8'))); }
  catch { return null; }
}
