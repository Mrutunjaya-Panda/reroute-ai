export function evaluateCodPrepaid({ eligible = false, confirmed = false } = {}) {
  if (!eligible) {
    return { valid: false, reason: 'cod_ineligible' };
  }
  if (confirmed !== true) {
    return { valid: false, reason: 'confirmation_required' };
  }
  return {
    valid: true,
    status: 'pending_link',
    intent: Object.freeze({
      operation: 'payment-mode',
      mode: 'prepaid',
    }),
  };
}
