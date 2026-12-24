import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  errorEnvelopeSchema, foundationFixturesSchema, healthResponseSchema,
  readyResponseSchema, syntheticEventShellSchema,
} from './fixtures/fixture-schemas.js';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/foundation-fixtures.json', import.meta.url), 'utf8'));
const shell = fixtures.syntheticEventShell;

test('foundation fixtures validate together and individually', () => {
  expect(foundationFixturesSchema.safeParse(fixtures).success).toBe(true);
  expect(healthResponseSchema.safeParse(fixtures.healthOk).success).toBe(true);
  expect(readyResponseSchema.safeParse(fixtures.readyOk).success).toBe(true);
  for (const key of ['errorNotReady', 'errorNotFound', 'errorInternal']) {
    expect(errorEnvelopeSchema.safeParse(fixtures[key]).success).toBe(true);
  }
  expect(syntheticEventShellSchema.safeParse(shell).success).toBe(true);
});

test('event identifiers and labels are visibly synthetic', () => {
  expect(shell.synthetic).toBe(true);
  expect(shell.pincode).toBe('000000');
  for (const key of ['fixture_id', 'phone_placeholder', 'awb_placeholder']) expect(shell[key]).toMatch(/^SYNTH-/);
  for (const key of ['customer_label', 'address_line', 'city']) expect(shell[key]).toMatch(/^Synthetic /);
});

test.each([
  ['synthetic', false], ['reason_code', 'UNKNOWN'], ['language', 'unknown'],
  ['phone_placeholder', '0000000000'], ['phone_placeholder', 'SYNTH-PHONE-0000000000'],
  ['raw_customer_name', 'Synthetic Customer'], ['pincode', 'invalid'], ['city', 'City'],
])('rejects invalid event field %s (case %#)', (key, value) => {
  expect(syntheticEventShellSchema.safeParse({ ...shell, [key]: value }).success).toBe(false);
});

test.each([
  ['stack', 'Synthetic trace'], ['details', {}], ['code', 'lowercase'], ['code', ''],
  ['code', 'X'.repeat(65)], ['message', ''], ['message', 'Synthetic\ntrace'], ['message', 'X'.repeat(161)],
])('rejects invalid nested error field %s (case %#)', (key, value) => {
  const error = { ...fixtures.errorInternal.error, [key]: value };
  expect(errorEnvelopeSchema.safeParse({ error }).success).toBe(false);
});

test('rejects extra response fields and extra or missing fixture keys', () => {
  for (const key of ['healthOk', 'readyOk', 'errorInternal']) {
    const response = { ...fixtures[key], details: {} };
    expect(foundationFixturesSchema.safeParse({ ...fixtures, [key]: response }).success).toBe(false);
  }
  const { readyOk, ...missing } = fixtures;
  expect(foundationFixturesSchema.safeParse(missing).success).toBe(false);
  expect(foundationFixturesSchema.safeParse({ ...fixtures, extra: readyOk }).success).toBe(false);
});
