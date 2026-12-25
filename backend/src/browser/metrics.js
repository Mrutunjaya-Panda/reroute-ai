import { observations } from '../db/metrics.js';
const round = value => Math.round((value + Number.EPSILON) * 100) / 100;
export function costs(groups, prices, recovered) {
  const sum = key => groups.reduce((n,g) => n + g[key],0);
  const calls = sum('calls'), covered = sum('covered');
  const reason = !calls ? 'No recorded provider attempts' : covered !== calls ? 'Token coverage incomplete'
    : !prices || groups.some(g => g._id !== prices.model) ? 'Matching dated prices unavailable' : null;
  const paid = reason ? null : (sum('input') * prices.input + sum('output') * prices.output) * prices.fx / 1e6;
  return { calls, covered, prices: prices ?? null, reason, estimatedInr: reason ? null : round(paid), recovered,
    perRecovery: reason || !recovered ? null : round(paid / recovered), perReason: reason ?? (!recovered ? 'No verified recoveries' : null) };
}
export function metrics(cases, window, groups, prices) {
  const { rows, invalid } = observations(cases,window);
  const contacted = rows.filter(r => Number.isFinite(r.contact));
  const accepted = rows.filter(r => Number.isFinite(r.recovery));
  const durations = accepted.map(r => (r.recovery - r.at)/60000).sort((a,b) => a-b);
  const n = durations.length;
  const median = n ? round((durations[Math.floor(n/2)] + durations[Math.floor((n-1)/2)]) / 2) : null;
  function rate(label, cohort, condition) {
    const denominator = cohort.length, numerator = cohort.filter(condition).length;
    return { label, numerator, denominator, unit: '%', value: denominator ? round(100*numerator/denominator) : null,
      reason: denominator ? null : 'No eligible cases' };
  }
  return { window, sample: rows.length, invalid, cost: costs(groups,prices,n), measures: [
    rate('Chat initiated',rows,r => Number.isFinite(r.contact)), rate('Resolved',rows,r => r.resolved),
    rate('Verified recovery',rows,r => Number.isFinite(r.recovery)),
    rate('Recovery proxy · contacted cases',contacted,r => Number.isFinite(r.recovery)),
    rate('First contact ≤ 30 min',contacted,r => r.contact-r.at <= 1800000),
    rate('Human handoff',rows,r => r.escalated), rate('Delivery evidence',rows,r => r.delivered),
    { label:'Median to verified recovery',unit:'min',value:median,denominator:n,reason:n ? null : 'No verified recoveries' },
  ] };
}
