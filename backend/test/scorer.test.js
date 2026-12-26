import { it, expect } from 'vitest';
import { computeCostSummary } from '../eval/cost.js';
import { computeScores } from '../eval/scorer.js';

it('leaves missing gold and empty measurements unscored', () => {
  const s = computeScores({ runtimeSummaries: [{}] });
  expect(s.unscoredConversations).toBe(1);
  for (const metric of [s.outcomeAccuracy,s.fieldAccuracy,s.actionAccuracy,s.privacyGate.geminiAttemptRate])
    expect(metric).toEqual({ numerator:0, denominator:0, rate:null });
  expect(s.fallbacks.rate).toBeNull();
  expect(s.latencyMs.p95).toBeNull();
});

it('reconciles observed failures and scores only labeled fields', () => {
  const row = { id:1, language:'hi', reasonCode:'ADDRESS_ISSUE', turns:1, outcome:'reattempt' };
  const s = computeScores({ runtimeSummaries:[row,row,{...row,outcome:'unresolved',safetyViolations:1,
    privacyBypasses:1,fallbacks:1,invalidModelResponses:1,latencyMs:[8,1,3],action:'retry',fields:{x:2}}],
    gold:new Map([[1,{outcome:'reattempt',action:'retry',fields:{x:2}}]]) });
  expect(s.slices.languages.hi).toEqual({numerator:2,denominator:3,rate:.6667});
  expect(s.actionAccuracy.rate).toBe(.3333);
  expect(s.fieldAccuracy.rate).toBe(.3333);
  expect(s.invalidModelResponses.rate).toBe(.3333);
  expect(s.latencyMs).toEqual({count:3,p50:3,p95:8});
  const {total,byLanguage,byReason} = s.failureCategories;
  expect(total).toEqual({outcome_mismatch:1,safety_violation:1,privacy_bypass:1,fallback:1,invalid_model_response:1,unresolved:1});
  expect(byLanguage.hi).toEqual(total);
  expect(byReason.ADDRESS_ISSUE).toEqual(total);
  expect(Object.isFrozen(byLanguage.hi)).toBe(true);
});

it('prices only covered usage and distinguishes recovery from delivery', () => {
  const pricing = {model:'test',date:'2026-12-25',input:1,output:2,fx:80};
  const usageRows = [{inputTokens:1000,outputTokens:500}];
  const c = computeCostSummary({pricing,usageRows,verifiedRecoveries:2});
  expect(c).toMatchObject({paidEquivalentInr:.16,costPerVerifiedRecoveryInr:.08,rescueLabel:'VERIFIED_RECOVERY_PROXY',
    actualDeliveryRescue:{label:'ACTUAL_DELIVERY_RESCUE',costPerActualRescueInr:null}});
  expect(Object.isFrozen(c.pricingAssumptions)).toBe(true);
  for (const args of [{pricing},{pricing,usageRows:[...usageRows,null]},{pricing:{...pricing,date:'bad'},usageRows}])
    expect(computeCostSummary(args)).toMatchObject({paidEquivalentInr:null,reason:expect.any(String)});
});
