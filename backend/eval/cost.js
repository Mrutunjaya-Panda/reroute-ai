import { z } from 'zod';

// USD per million tokens; fx is INR per USD.
const positive = z.number().positive();
export const pricingSchema = z.strictObject({
  model: z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/i), date: z.iso.date(),
  input: positive, output: positive, fx: positive,
});
const tokens = n => Number.isSafeInteger(n) && n >= 0;
const money = n => Number(n.toFixed(2));

export function computeCostSummary({ usageRows = [], pricing = null, verifiedRecoveries = 0, actualDeliveryRescues = 0 } = {}) {
  const parsed = pricingSchema.safeParse(pricing);
  const p = parsed.success ? Object.freeze(parsed.data) : null;
  const covered = usageRows.filter(r => tokens(r?.inputTokens) && tokens(r?.outputTokens));
  const complete = covered.length > 0 && covered.length === usageRows.length;
  const estimate = p && complete ? covered.reduce((sum, r) =>
    sum + r.inputTokens * p.input + r.outputTokens * p.output, 0) * p.fx / 1e6 : null;
  const available = Number.isFinite(estimate);
  return Object.freeze({
    actualChargeInr: 0, paidEquivalentInr: available ? money(estimate) : null,
    reason: available ? null : !p ? 'PRICING_UNAVAILABLE' : !complete ? 'USAGE_INCOMPLETE' : 'INVALID_ESTIMATE',
    pricingAssumptions: p, coverage: Object.freeze({ covered: covered.length, total: usageRows.length }),
    verifiedRecoveries, costPerVerifiedRecoveryInr: available && verifiedRecoveries ? money(estimate / verifiedRecoveries) : null,
    rescueLabel: 'VERIFIED_RECOVERY_PROXY',
    actualDeliveryRescue: Object.freeze({ count: actualDeliveryRescues, costPerActualRescueInr: null, label: 'ACTUAL_DELIVERY_RESCUE' }),
  });
}
