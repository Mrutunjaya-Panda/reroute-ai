export function buildReport({ officialDeterministic = null, publicDeterministic = null, publicHybrid = null, metadata = {} } = {}) {
  const report = {
    generatedAt: metadata.generatedAt ?? new Date().toISOString(),
    referenceClock: metadata.referenceClock ?? '2027-01-04T10:00:00+05:30',
    officialDeterministic,
    publicDeterministic,
    publicHybrid,
    limitations: [
      'Official pilot-turn replay is strictly deterministic-only (Gemini disabled).',
      'Remote TMS network latency is N/A under in-process deterministic TMS.',
      'Paid-equivalent cost is null without explicit pricing assumptions; actual charge INR is 0.',
    ],
  };

  const md = [
    '# Phase 3 Evaluation Report',
    '',
    `- **Generated:** ${report.generatedAt}`,
    `- **Reference Clock:** ${report.referenceClock}`,
    `- **Official Deterministic:** ${officialDeterministic ? `${officialDeterministic.totalConversations} conversations` : 'N/A'}`,
    `- **Public Deterministic:** ${publicDeterministic ? `${publicDeterministic.totalConversations} conversations` : 'N/A'}`,
    `- **Public Hybrid:** ${publicHybrid ? `${publicHybrid.totalConversations} conversations` : 'N/A'}`,
    '',
    '## Limitations',
    ...report.limitations.map((l) => `- ${l}`),
  ].join('\n');

  return { json: report, markdown: md };
}
