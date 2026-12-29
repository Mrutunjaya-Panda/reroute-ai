import { expect, it } from 'vitest';
import { interpretLocal } from '../src/ai/local.js';
import { mergeSchedule } from '../src/policies/reattempt.js';

const now = () => new Date('2027-01-04T05:00:00Z');
const previous = {date:'2027-01-05', slot:'evening'};

it.each([
  ['Wednesday or Thursday', null, undefined, {slot:'evening'}],
  ['yes, either tomorrow or Wednesday', null, undefined, {slot:'evening'}],
  ['afternoon or evening', undefined, null, {date:previous.date}],
  ['yes, morning or night', undefined, null, {date:previous.date}],
  ['Wednesday evening or Thursday morning', null, null, {}],
  ['Thursday afternoon or evening', null, null, {}],
  ['Wednesday or Thursday, never mind', null, null, {}],
  ['morning or send a payment link', null, null, {}],
  ['tomorrow or whenever', null, null, {}],
])('scopes schedule correction: %s', (text, dateToken, slot, captured) => {
  const {decision} = interpretLocal({text, reason:'CUSTOMER_UNAVAILABLE'});
  expect(decision).toMatchObject({intent:'RESCHEDULE', dateToken, slot});
  expect(mergeSchedule(previous, decision, now)).toStrictEqual(captured);
  expect(mergeSchedule({}, decision, now)).toStrictEqual({});
});
