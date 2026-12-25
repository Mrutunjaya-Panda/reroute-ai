import { readFile } from 'node:fs/promises';
import { z } from 'zod';

const count = z.number().int().nonnegative();
const score = z.strictObject({ numerator: count, denominator: count.positive(), rate: z.number().min(0).max(1) })
  .refine(v => v.rate === Number((v.numerator/v.denominator).toFixed(4)));
const section = z.strictObject({ totalConversations: count.positive(), totalTurns: count.positive(), outcomeAccuracy: score,
  safetyViolations: count, privacyGate: z.strictObject({ geminiAttemptRate: score, privacyBypassRate: score }),
  actualChargeInr: z.literal(0), estimatedPaidEquivalentInr: z.null() }).refine(s =>
    s.totalConversations === s.outcomeAccuracy.denominator && Object.values(s.privacyGate).every(v =>
      v.denominator === s.totalTurns && v.numerator === 0));
export const schema = z.strictObject({ date: z.iso.date(), cohort: z.literal('PUBLIC_SYNTHETIC_V1'),
  provenance: z.literal('OFFLINE_ENGINE_REPLAY'), limitations: z.tuple([z.literal('NO_MODEL'),z.literal('LOCAL_TMS')]),
  publicDeterministic: section, officialDeterministic: z.null(), publicHybrid: z.null(),
  languages: z.strictObject({ en: score, hi: score }), intents: z.strictObject({ reattempt: score, opt_out: score }) })
  .refine(data => [data.languages,data.intents].every(group => ['numerator','denominator'].every(k =>
    Object.values(group).reduce((sum,v) => sum+v[k],0) === data.publicDeterministic.outcomeAccuracy[k])));

export async function report(file = new URL('../../eval/public-summary.json',import.meta.url)) {
  try { return schema.parse(JSON.parse(await readFile(file,'utf8'))); }
  catch { return null; }
}
