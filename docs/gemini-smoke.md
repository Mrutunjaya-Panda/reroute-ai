# Gemini Live Smoke & Privacy Gate Record

- **Date:** `2026-12-25T09:18:42.157Z`
- **Configured Model:** `gemini-3.5-flash-lite` (provisional)
- **Privacy Gate Policy:** Confirmed — zero official pilot turns or raw PII are ever sent to Gemini; hybrid inference is restricted to independently authored, sanitized non-PII envelopes.
- **Command Run:** `node --env-file-if-exists=.env backend/scripts/gemini-smoke.js`
- **Observed Result:**
  ```json
  {"date":"2026-12-25T09:18:42.157Z","ok":false,"model":"gemini-3.5-flash-lite","latencyMs":1084,"inputTokens":null,"outputTokens":null,"totalTokens":null,"errorCategory":"provider_error"}
  ```
- **Outcome & Limitations:**
  - Live inference with the provisional model ID `gemini-3.5-flash-lite` returned `provider_error` in `1084 ms` (no tokens billed/reported).
  - No live Gemini availability claim is made. Official pilot-turn replay remains strictly deterministic-only, and runtime NLU falls back safely to deterministic Layer 1 + localized clarification templates whenever the provider is unavailable or returns an error.
