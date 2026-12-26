export function evaluateRefusal({ firm = false, confirmed = false, clarificationCount = 0 } = {}) {
  if (!firm && clarificationCount === 0) {
    return { action: 'clarify', nextClarificationCount: 1 };
  }
  if (!firm) return {action:'handoff'};
  if (confirmed !== true) {
    return { action: 'confirm_rto' };
  }
  return {
    action: 'rto',
    intent: Object.freeze({
      operation: 'rto',
      reasonCode: 'CUSTOMER_REFUSED',
    }),
  };
}
