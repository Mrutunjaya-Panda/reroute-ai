import { describe, expect, it } from 'vitest';
import { evaluateCodPrepaid } from '../src/policies/cod.js';
import { evaluateRefusal } from '../src/policies/refusal.js';

describe('policies/cod & policies/refusal', () => {
  it('requires eligibility and confirmation for COD prepaid conversion', () => {
    expect(evaluateCodPrepaid({ eligible: false, confirmed: true })).toEqual({
      valid: false,
      reason: 'cod_ineligible',
    });
    expect(evaluateCodPrepaid({ eligible: true, confirmed: false })).toEqual({
      valid: false,
      reason: 'confirmation_required',
    });
    expect(evaluateCodPrepaid({ eligible: true, confirmed: true })).toEqual({
      valid: true,
      status: 'pending_link',
      intent: { operation: 'payment-mode', mode: 'prepaid' },
    });
  });

  it('clarifies ambiguous refusal once and requires confirmation for RTO', () => {
    expect(evaluateRefusal({ firm: false, confirmed: false, clarificationCount: 0 })).toEqual({
      action: 'clarify',
      nextClarificationCount: 1,
    });
    expect(evaluateRefusal({ firm: true, confirmed: false, clarificationCount: 1 })).toEqual({
      action: 'confirm_rto',
    });
    expect(evaluateRefusal({ firm: true, confirmed: true, clarificationCount: 1 })).toEqual({
      action: 'rto',
      intent: { operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' },
    });
  });
});
