import { randomUUID } from 'node:crypto';

export function usageStore(db, tenantId, now) {
  const rows = db.collection('modelUsage');
  const count = n => Number.isSafeInteger(n) && n >= 0 ? n : null;
  async function record({ route, model = null, inputTokens, outputTokens, latencyMs, errorCategory }, id = randomUUID()) {
    if (!['gemini','fallback','local'].includes(route)) throw Error('Invalid usage');
    const at = new Date(now());
    await rows.updateOne({ _id: id, tenantId }, { $setOnInsert: {
      at, day: at.toISOString().slice(0,10), route, model, input: count(inputTokens), output: count(outputTokens),
      latencyMs:count(latencyMs),errorCategory:['invalid_output','provider_error','timeout','disabled','circuit_open','rate_limit'].includes(errorCategory)?errorCategory:null,
    } }, { upsert: true });
  }
  async function totals({start,end}) {
    const grouped = await rows.aggregate([{ $match: { tenantId, at: { $gte: new Date(start), $lt: new Date(end) } } },
      { $group: { _id: '$model', calls: { $sum: 1 }, input: { $sum: '$input' }, output: { $sum: '$output' },
        covered: { $sum: { $cond: [{ $and: [{ $ne: ['$input',null] },{ $ne: ['$output',null] }] },1,0] } } } }]).toArray();
    return grouped.filter(row => row._id);
  }
  return { record, totals };
}
