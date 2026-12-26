import { createHmac } from 'node:crypto';
import { SUPPORTED_LANGUAGES } from '../conversation/language.js';
import { renderTemplate, TEMPLATE_KEYS } from '../conversation/templates.js';
import { resolveBrandConfig } from '../config/brand.js';
import { safeText, reasons } from './input.js';

const allowed = (value, choices) => choices.includes(value) ? value : null;
const actions = ['REATTEMPT', 'UPDATE_ADDRESS', 'RTO', 'PREPAID', 'STOP', 'HANDOFF'];
const fixed = new Set();
const rejectedPins = new Set();
for (const language of SUPPORTED_LANGUAGES) {
  rejectedPins.add(renderTemplate('invalid_input', language, { reason: 'unserviceable_pin' }));
  rejectedPins.add(renderTemplate('rejected_pin', language));
  // Only the exact public synthetic confirmation, never arbitrary cities or PINs.
  fixed.add(renderTemplate('confirm_summary', language, { summary: 'Test City 560001' }));
  for (const key of TEMPLATE_KEYS) {
    try { fixed.add(renderTemplate(key, language)); } catch { /* Dynamic templates are handled below. */ }
  }
}

export function opaqueAlias(secret, tenantId, conversationId) {
  return createHmac('sha256', secret).update(JSON.stringify(['case', tenantId, conversationId])).digest('base64url');
}

function messageView(message) {
  const { role, at, text } = message ?? {};
  const time = at instanceof Date || typeof at === 'number' ? new Date(at) : null;
  const sender = allowed(role, ['customer', 'operator', 'assistant']);
  const visible = sender && (safeText(text) || (role === 'assistant' && fixed.has(text)));
  return { sender, at: Number.isFinite(time?.valueOf()) ? time.toISOString() : null, text: visible ? text : '[masked]' };
}

export function customerView(row, alias) {
  if (typeof alias !== 'string' || !/^[\w-]{43}$/.test(alias)) throw Error('Invalid browser alias');
  const brand = resolveBrandConfig(row.brandId);
  const language = allowed(row.language, brand.allowedLanguages) ?? brand.defaultFallbackLanguage;
  const permitted = actions.filter(a => a === 'STOP' || (brand.allowedActions.includes(a) &&
    Array.isArray(row.allowedActions) && row.allowedActions.includes(a)));
  const pending = allowed(row.pendingAction?.action, permitted);
  // Immediate history refresh replaces the transient POST lookup result.
  const last = Array.isArray(row.messages) ? row.messages.at(-1) : null;
  const rejected = last?.role === 'assistant' && rejectedPins.has(last.text);
  const date = row.pendingAction?.date;
  const slot = allowed(row.pendingAction?.slot, ['morning', 'afternoon', 'evening']);
  const confirmation = !pending ? null : pending === 'REATTEMPT' && slot && typeof date === 'string' && /^20\d\d-\d\d-\d\d$/.test(date)
    ? renderTemplate('confirm_repeat', language, { date, slot }) : renderTemplate('confirm_summary', language, { summary: pending });
  return { conversationId: alias, language, brand: brand.displayName, allowedLanguages: brand.allowedLanguages,
    handoff: row.handoff === true || row.takeover === true, stopped: row.suppressed === true,
    allowedActions: row.suppressed === true ? [] : permitted, confirmation: row.suppressed === true ? null : confirmation,
    pinState: rejected ? 'UNSERVICEABLE' : allowed(row.pinState, ['CHECKING', 'SERVICEABLE', 'UNSERVICEABLE', 'UNKNOWN']),
    messages: Array.isArray(row.messages) ? row.messages.map(messageView) : [] };
}

export function operatorView(row, alias) {
  return { ...customerView(row, alias), reason: allowed(row.reason, reasons),
    intent: allowed(row.intent, [...actions, 'CONFIRM', 'CORRECT', 'SWITCH_LANGUAGE', 'UNKNOWN']),
    shipment: allowed(row.shipment, ['NDR', 'IN_TRANSIT', 'DELIVERED', 'RTO']),
    decision: allowed(row.decision, ['PENDING', 'RETRY', 'FAILED', 'UNCERTAIN', 'REQUIRES_HUMAN']) };
}
