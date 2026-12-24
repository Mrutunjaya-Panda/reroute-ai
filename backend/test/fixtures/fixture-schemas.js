import { z } from 'zod';

export const healthResponseSchema = z.strictObject({ status: z.literal('ok') });
export const readyResponseSchema = z.strictObject({ status: z.literal('ready') });
export const errorEnvelopeSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().max(64).regex(/^[A-Z][A-Z0-9_]*$/),
    message: z.string().max(160).regex(/^[A-Za-z][A-Za-z .,!?-]*$/),
  }),
});

const placeholder = z.string().regex(/^SYNTH-(?!.*\d{10})[A-Z0-9]+(?:-[A-Z0-9]+)*$/);
const label = z.string().regex(/^Synthetic (?!.*\d{10})[A-Za-z][A-Za-z0-9 ]*$/);

export const syntheticEventShellSchema = z.strictObject({
  fixture_id: placeholder,
  synthetic: z.literal(true),
  reason_code: z.enum([
    'CUSTOMER_NOT_REACHABLE', 'ADDRESS_ISSUE', 'FUTURE_DELIVERY_REQUESTED',
    'CUSTOMER_REFUSED', 'COD_NOT_READY',
  ]),
  language: z.enum(['en', 'hinglish', 'hi', 'ta']),
  customer_label: label,
  phone_placeholder: placeholder,
  address_line: label,
  city: label,
  pincode: z.literal('000000'),
  awb_placeholder: placeholder,
});

export const foundationFixturesSchema = z.strictObject({
  healthOk: healthResponseSchema,
  readyOk: readyResponseSchema,
  errorNotReady: errorEnvelopeSchema,
  errorNotFound: errorEnvelopeSchema,
  errorInternal: errorEnvelopeSchema,
  syntheticEventShell: syntheticEventShellSchema,
});
