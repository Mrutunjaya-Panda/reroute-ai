import { z } from 'zod';
import { reattemptNote, refusalReason } from './contracts.js';

const field = z.string().trim().min(1).regex(/^[^\p{Cc}]+$/u);
const confirmed = z.literal(true);
const pincode = z.string().regex(/^[0-9]{6}$/);
const intent = z.discriminatedUnion('operation', [
  z.strictObject({ operation: z.literal('address'), confirmed, house: field, line: field,
    landmark: field, city: field, pincode }),
  z.strictObject({ operation: z.literal('reattempt'), confirmed, date: z.iso.date(),
    slot: z.enum(['morning', 'afternoon', 'evening']) }),
  z.strictObject({ operation: z.literal('payment-mode'), confirmed, mode: z.literal('prepaid') }),
  z.strictObject({ operation: z.literal('rto'), confirmed, reasonCode: z.literal('CUSTOMER_REFUSED') }),
  z.strictObject({ operation: z.literal('opt-out'), trigger: z.literal('STOP') }),
]);
const pinEvidence = z.strictObject({ pincode, valid: z.boolean(), serviceable: z.boolean() });
const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});
const fail = code => ({ ok: false, code });

// Compare calendar dates as UTC midnights, never the host's local time or slot hours.
function checkDate(date, instant) {
  if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) return 'INVALID_CLOCK';
  const parts = Object.fromEntries(calendar.formatToParts(instant).map(({ type, value }) => [type, value]));
  const today = Date.UTC(+parts.year, +parts.month - 1, +parts.day);
  const target = new Date(`${date}T00:00:00Z`);
  const days = (target.getTime() - today) / 86_400_000;
  if (!(days >= 0 && days <= 3)) return 'BAD_DATE';
  return target.getUTCDay() === 0 ? 'SUNDAY' : null;
}

// Evidence comes from the trusted caller, not the confirmation. Re-run before dispatch.
export function validateIntent(input, { pin, paymentMode, now = () => new Date() } = {}) {
  const parsed = intent.safeParse(input);
  if (!parsed.success) return fail('INVALID_INTENT');
  const value = parsed.data;
  const accept = body => ({ ok: true, operation: value.operation, body });
  switch (value.operation) {
    case 'address': {
      const evidence = pinEvidence.safeParse(pin);
      if (!evidence.success || evidence.data.pincode !== value.pincode) return fail('PIN_UNVERIFIED');
      if (!evidence.data.valid) return fail('INVALID_PIN');
      if (!evidence.data.serviceable) return fail('NOT_SERVICEABLE');
      const { house, line, landmark, city, pincode } = value;
      return accept({ line1: `${house}, ${line}`, landmark, city, pincode });
    }
    case 'reattempt': {
      const error = checkDate(value.date, now());
      return error ? fail(error) : accept({ date: value.date, slot: value.slot, note: reattemptNote });
    }
    case 'payment-mode':
      return paymentMode === 'COD' ? accept({ mode: 'prepaid' }) : fail('INELIGIBLE');
    case 'rto': return accept({ reason: refusalReason });
    case 'opt-out': return accept({});
    default: return fail('INVALID_INTENT');
  }
}
