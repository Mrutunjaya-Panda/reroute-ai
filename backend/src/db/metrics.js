const day = 86400000;
const offset = 19800000;
export function dateWindow({ from, to }, now) {
  const end = to ? Date.parse(to) - offset : Math.floor((now + offset) / day + 1) * day - offset;
  const start = from ? Date.parse(from) - offset : end - 7 * day;
  if (!(end > start && end - start <= 92 * day)) return null;
  return { start, end, asOf: now, timezone: 'Asia/Kolkata' };
}
export function observations(cases, window) {
  const rows = new Map();
  let invalid = 0;
  for (const c of cases) {
    const at = Date.parse(c.attemptedAt);
    if (!Number.isFinite(at)) { invalid++; continue; }
    if (at < window.start || at >= window.end || at > window.asOf) continue;
    const row = rows.get(c.ndrId) ?? { at, contact: Infinity, recovery: Infinity };
    row.escalated ||= !!c.takeover;
    row.delivered ||= c.shipment === 'DELIVERED';
    row.resolved ||= !!c.resolved || row.delivered || c.shipment === 'RTO';
    if (c.contactedAt != null) {
      const contact = +new Date(c.contactedAt);
      if (contact >= at && contact <= window.asOf) row.contact = Math.min(contact, row.contact);
      else invalid++;
    }
    for (const event of c.timeline ?? []) {
      if (event.status !== 'VERIFIED') continue;
      const time = +new Date(event.at);
      if (!(time >= at && time <= window.asOf)) { invalid++; continue; }
      if (['reattempt','address','payment-mode'].includes(event.operation)) row.recovery = Math.min(time,row.recovery);
      row.resolved ||= ['reattempt','address','payment-mode','rto'].includes(event.operation);
    }
    rows.set(c.ndrId,row);
  }
  return { rows: [...rows.values()], invalid };
}
