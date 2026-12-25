export const ROUTE_TYPES = Object.freeze(['local', 'gemini', 'fallback']);

export function createUsageRecorder(persist) {
  const counts = { local: 0, gemini: 0, fallback: 0 };
  let totalLatencyMs = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  function record({
    route,
    model = null,
    latencyMs = 0,
    inputTokens = null,
    outputTokens = null,
    totalTokens = null,
    errorCategory = null,
    fallbackReason = null,
  }) {
    if (!ROUTE_TYPES.includes(route)) throw new Error(`Invalid usage route: ${route}`);
    counts[route] += 1;
    totalLatencyMs += Number(latencyMs) || 0;
    if (Number.isInteger(inputTokens)) totalInputTokens += inputTokens;
    if (Number.isInteger(outputTokens)) totalOutputTokens += outputTokens;

    const meta = Object.freeze({
      route,
      model: model ?? null,
      latencyMs: Math.max(0, Math.round(Number(latencyMs) || 0)),
      inputTokens: Number.isInteger(inputTokens) ? inputTokens : null,
      outputTokens: Number.isInteger(outputTokens) ? outputTokens : null,
      totalTokens: Number.isInteger(totalTokens) ? totalTokens : null,
      errorCategory: errorCategory ?? null,
      fallbackReason: fallbackReason ?? null,
      actualChargeInr: 0,
      estimatedPaidEquivalentInr: null,
    });
    if (persist) void Promise.resolve().then(() => persist(meta)).catch(() => {});
    return meta;
  }

  function snapshot() {
    return Object.freeze({
      counts: { ...counts },
      totalLatencyMs,
      totalInputTokens,
      totalOutputTokens,
      actualChargeInr: 0,
      estimatedPaidEquivalentInr: null,
    });
  }

  return Object.freeze({ record, snapshot });
}
