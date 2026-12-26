const fraction = ({numerator, denominator}) => denominator ? `${numerator}/${denominator}` : 'N/A (zero denominator)';

function describe(name, section) {
  if (!section) return [`## ${name}`, 'N/A (no approved measurement)'];
  const {cost, totalTurns, latencyMs, failureCategories} = section;
  const p = cost.pricingAssumptions;
  return [`## ${name}`, `${section.totalConversations} conversations; ${section.unscoredConversations} unscored; ${totalTurns} turns`,
    ...['outcomeAccuracy','actionAccuracy','fieldAccuracy'].map(k => `- ${k}: ${fraction(section[k])}`),
    ...Object.entries(section.privacyGate).map(([k,v]) => `- ${k}: ${fraction(v)}`),
    ...['fallbacks','invalidModelResponses'].map(k => `- ${k}: ${fraction({numerator:section[k].count,denominator:totalTurns})}`),
    `- Safety violations: ${section.safetyViolations}`,
    `- Latency p50/p95 (ms): ${latencyMs.count ? `${latencyMs.p50}/${latencyMs.p95}` : 'N/A (no samples)'}`,
    `- Failure categories: ${JSON.stringify(failureCategories.total)}`,
    `- Free-tier actual: INR 0; paid equivalent (INR): ${cost.paidEquivalentInr ?? `N/A (${cost.reason})`}`,
    ...(p ? [`- ${p.model}, ${p.date}: USD ${p.input}/${p.output} per million input/output tokens; INR/USD ${p.fx}`] : []),
    `- Verified recovery proxy (${cost.verifiedRecoveries}): INR per recovery (paid equivalent) ${cost.costPerVerifiedRecoveryInr ?? 'N/A (no estimate or recoveries)'}`,
    `- Actual delivery rescues (${cost.actualDeliveryRescue.count}): cost N/A (delivery attribution not established)`];
}

export function buildReport({ officialDeterministic = null, publicDeterministic = null, publicHybrid = null, metadata = {} } = {}) {
  const generatedAt = metadata.generatedAt ?? new Date().toISOString();
  const sections = {officialDeterministic,publicDeterministic,publicHybrid};
  const json = {
    date: metadata.date ?? generatedAt.slice(0,10), generatedAt,
    referenceClock: metadata.referenceClock ?? '2027-01-04T10:00:00+05:30',
    cohort: metadata.cohort ?? (officialDeterministic ? 'PUBLIC_AND_OWNER_AGGREGATE_V1' : 'PUBLIC_SYNTHETIC_V1'),
    provenance: metadata.provenance ?? (officialDeterministic ? 'OFFLINE_AND_OWNER_AGGREGATE' : 'OFFLINE_ENGINE_REPLAY'),
    limitations: metadata.limitations ?? [publicHybrid ? 'PUBLIC_HYBRID_OPTIONAL' : 'NO_MODEL','LOCAL_TMS',
      ...(officialDeterministic ? ['OWNER_SANITIZED_AGGREGATE','OFFICIAL_DETERMINISTIC_ONLY'] : [])],
    ...sections, ...publicDeterministic?.slices,
  };
  const markdown = ['# ReRoute AI Evaluation Report',`Provenance: ${json.provenance} (${json.cohort})`,
    `Generated: ${generatedAt}; reference clock: ${json.referenceClock}`,`Limitations: ${json.limitations.join(', ')}`,
    ...Object.entries(sections).flatMap(([name,section]) => describe(name,section))].join('\n');
  return {json,markdown};
}
