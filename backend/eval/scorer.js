import { isDeepStrictEqual } from 'node:util';
import { computeCostSummary } from './cost.js';

const rate = (n, d) => d ? Number((n / d).toFixed(4)) : null;
const score = (numerator = 0, denominator = 0) => ({ numerator, denominator, rate: rate(numerator, denominator) });
const record = () => Object.create(null);
function add(metric, match) {
  metric.numerator += Number(match);
  metric.denominator++;
  metric.rate = rate(metric.numerator, metric.denominator);
}
function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

const categories = ['reattempt','address_update','prepaid','rto','opt_out','close_politely','redirect','no_promise','no_reply'];
const columns = [...categories,'unresolved'];
const keys = ['day_offset','slot','line1','landmark','pincode','must_reject_pincode','other'];
const intents = ['RESCHEDULE','OPT_OUT','CANCEL_ORDER','UPDATE_ADDRESS','PREPAID','SWITCH_LANGUAGE','SELECT_OPTION','unknown'];
const table = (labels,init=()=>0) => Object.fromEntries(labels.map(k=>[k,init()]));

export function computeScores({ runtimeSummaries = [], gold = new Map(), pricing = null, usageRows = [], actualDeliveryRescues = 0, diagnostics=false } = {}) {
  const details = {confusion:table(categories,()=>table(columns)),support:table(categories),predicted:table(columns),
    recall:table(categories,()=>score()),fields:table(keys,()=>score()),intentAccuracy:score(),observedIntents:table(intents),
    failures:table(['missing_field','wrong_field','invalidated','pin_rejected','unverified','unsafe_dispatch','unsafe_reply'])};
  const outcomeAccuracy = score(), actionAccuracy = score(), fieldAccuracy = score();
  const slices = { languages: record(), reasons: record(), intents: record(), actions: record() };
  const failureCategories = { total: record(), byLanguage: record(), byReason: record() };
  const samples = [];
  let totalTurns = 0, safetyViolations = 0, attempts = 0, bypasses = 0, verifiedRecoveries = 0;
  let fallback = 0, invalid = 0;
  for (const row of runtimeSummaries) {
    const expected = gold.get(row.id) ?? {};
    const language = row.language ?? 'unknown', reason = row.reasonCode ?? row.reason ?? 'unknown';
    const labels = { languages: language, reasons: reason, intents: row.intent ?? 'unknown', actions: row.action ?? 'unknown' };
    const match = expected.outcome === row.outcome;
    if (diagnostics) {
      const prediction = columns.includes(row.outcome) ? row.outcome : 'unresolved';
      details.predicted[prediction]++;
      if (categories.includes(expected.outcome)) {
        details.confusion[expected.outcome][prediction]++;
        details.support[expected.outcome]++;
        add(details.recall[expected.outcome], match);
      }
      details.observedIntents[intents.includes(row.observedIntent)?row.observedIntent:'unknown']++;
      if (expected.intent != null) add(details.intentAccuracy,(row.observedIntent ?? row.intent) === expected.intent);
      for (const key of ['invalidated','pin_rejected','unverified','unsafe_dispatch','unsafe_reply'])
        details.failures[key] += row[key] ?? 0;
    }
    if (expected.outcome != null) add(outcomeAccuracy, match);
    for (const [key, label] of Object.entries(labels)) {
      const metric = slices[key][label] ??= score();
      if (expected.outcome != null) add(metric, match);
    }
    if (expected.action != null) add(actionAccuracy, row.action === expected.action);
    for (const [key, value] of Object.entries(expected.fields ?? {})) {
      if (value == null) continue;
      const actual = Object.hasOwn(row.fields ?? {},key) ? row.fields[key] : undefined;
      const correct = isDeepStrictEqual(actual,value);
      add(fieldAccuracy,correct);
      add(details.fields[keys.includes(key)?key:'other'],correct);
      if (!correct) details.failures[actual == null?'missing_field':'wrong_field']++;
    }
    totalTurns += row.turns ?? 0;
    attempts += row.geminiAttempts ?? 0;
    bypasses += row.privacyBypasses ?? 0;
    safetyViolations += row.safetyViolations ?? 0;
    fallback += row.fallbacks ?? 0;
    invalid += row.invalidModelResponses ?? 0;
    if (row.verifiedRecovery === true) verifiedRecoveries++;
    for (const ms of [row.latencyMs].flat()) if (Number.isFinite(ms) && ms >= 0) samples.push(ms);

    const events = { outcome_mismatch: Number(expected.outcome != null && !match), safety_violation: row.safetyViolations,
      privacy_bypass: row.privacyBypasses, fallback: row.fallbacks, invalid_model_response: row.invalidModelResponses,
      unresolved: Number(row.outcome === 'unresolved') };
    for (const [category, n] of Object.entries(events)) {
      if (!n) continue;
      for (const group of [failureCategories.total, failureCategories.byLanguage[language] ??= record(),
        failureCategories.byReason[reason] ??= record()]) group[category] = (group[category] ?? 0) + n;
    }
  }
  samples.sort((a,b) => a-b);
  const percentile = p => samples[Math.ceil(samples.length * p) - 1] ?? null;
  const turns = count => ({ count, rate: rate(count, totalTurns) });
  const cost = computeCostSummary({ pricing, usageRows, verifiedRecoveries, actualDeliveryRescues });
  return freeze({ totalConversations: runtimeSummaries.length, totalTurns,
    ...(diagnostics && {diagnostics:details}),
    unscoredConversations: runtimeSummaries.length - outcomeAccuracy.denominator,
    outcomeAccuracy, actionAccuracy, fieldAccuracy, slices, safetyViolations, failureCategories,
    privacyGate: { geminiAttemptRate: score(attempts, totalTurns), privacyBypassRate: score(bypasses, totalTurns) },
    fallbacks: turns(fallback), invalidModelResponses: turns(invalid),
    latencyMs: { count: samples.length, p50: percentile(.5), p95: percentile(.95) },
    cost, actualChargeInr: 0, estimatedPaidEquivalentInr: cost.paidEquivalentInr });
}
