import { it, expect } from 'vitest';
import { renderTemplate } from '../src/conversation/templates.js';

it('recovers rejected PIN history and exposes only the exact synthetic assistant confirmation', () => {
  const project = (text, role = 'assistant') => customerView({ messages: [{ role, text }] }, 'a'.repeat(43));
  const rejection = renderTemplate('invalid_input', 'en', { reason: 'unserviceable_pin' });
  expect(project(rejection).pinState).toBe('UNSERVICEABLE');
  expect(project(rejection, 'customer').pinState).toBeNull();
  const sample = renderTemplate('confirm_summary', 'en', { summary: 'Test City 560001' });
  expect(project(sample).messages[0].text).toBe(sample);
  expect(project(sample, 'operator').messages[0].text).toBe('[masked]');
  expect(project(sample.replace('560001', '600001')).messages[0].text).toBe('[masked]');
});
import { browserText, messageSchema } from '../src/browser/input.js';
import { customerView, operatorView, opaqueAlias } from '../src/browser/projections.js';

it('intersects brand scope for both views while retaining STOP until suppression', () => {
  const alias = 'a'.repeat(43);
  const row = { language: 'ta', allowedActions: ['PREPAID', 'RTO', 'REATTEMPT'], pendingAction: { action: 'RTO' } };
  for (const view of [customerView, operatorView]) {
    expect(view(row, alias).allowedLanguages).toHaveLength(4);
    expect(view({ ...row, brandId: 'express' }, alias)).toMatchObject({ language: 'en', brand: 'Express Courier',
      allowedLanguages: ['en', 'hinglish'], allowedActions: ['REATTEMPT', 'STOP'], confirmation: null });
    expect(view({ ...row, suppressed: true }, alias).allowedActions).toEqual([]);
  }
});

it('bounds multilingual input, rejects likely contacts, credentials, addresses and caller evidence', () => {
  for (const text of ['Please try tomorrow!', 'STOP', 'कल सुबह', 'நாளை காலை', '2027-01-04 evening']) {
    expect(browserText.safeParse(text).success).toBe(true);
  }
  for (const text of ['a@b.test', '९८७६५४', 'AWB-ABC', 'Test Street', 'फोन', 'தெரு', '9 8 7 6 5', 'api key', 'https://example.test']) {
    expect(browserText.safeParse(text).success).toBe(false);
  }
  expect(messageSchema.safeParse({ text: 'yes', serviceabilityEvidence: {} }).success).toBe(false);
});

it('projects distinct closed DTOs with masked nested text, localized confirmation and scoped alias', () => {
  const alias = opaqueAlias('fixture','one','internal');
  expect(alias).not.toBe(opaqueAlias('fixture','two','internal'));
  const row = { language: 'ta', tenantId: 'CANARY', intent: 'CONFIRM', reason: 'ADDRESS_ISSUE', pinState: 'CHECKING',
    allowedActions: ['UPDATE_ADDRESS', 'CANARY'], pendingAction: { action: 'UPDATE_ADDRESS', secret: 'CANARY' },
    messages: [{ role: 'customer', at: 1, text: 'STOP', nested: { secret: 'CANARY' } },
      { role: 'operator', at: 'CANARY', text: 'AWB-CANARY' }, { role: 'assistant', text: { key: 'CANARY' } }] };
  for (const view of [customerView(row, alias), operatorView(row, alias)]) {
    expect(JSON.stringify(view)).not.toMatch(/CANARY|internal/);
    expect(view.confirmation).toMatch(/தயவுசெய்து/);
    expect(view.messages.map(m => m.text)).toEqual(['STOP', '[masked]', '[masked]']);
  }
  expect(customerView(row, alias)).not.toHaveProperty('intent');
  expect(operatorView(row, alias).intent).toBe('CONFIRM');
});
