import { z } from 'zod';

export const modelOutputSchema = z.strictObject({
  intent: z.enum([
    'RESCHEDULE',
    'CONFIRM',
    'REJECT_OR_CORRECT',
    'SWITCH_LANGUAGE',
    'PREPAID',
    'CANCEL_ORDER',
    'HUMAN_HANDOFF',
    'CLARIFY',
    'OFF_TOPIC',
  ]),
  language: z.enum(['en', 'hinglish', 'hi', 'ta']).optional(),
  confirmation: z.boolean().optional(),
  selectedOption: z.number().int().min(1).max(10).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  slot: z.enum(['morning', 'afternoon', 'evening']).optional(),
});

export function parseModelOutput(raw) {
  let obj = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return { valid: false, errorCategory: 'invalid_output' };
    }
  }
  const parsed = modelOutputSchema.safeParse(obj);
  if (!parsed.success) {
    return { valid: false, errorCategory: 'invalid_output' };
  }
  return { valid: true, decision: parsed.data };
}
