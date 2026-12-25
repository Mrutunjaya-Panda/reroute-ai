# Gemini Live Smoke & Privacy Gate Record

- **Date:** `2026-12-25T09:28:34.272Z`
- **Configured Model:** `gemini-3.5-flash-lite`
- **Privacy Gate Policy:** Confirmed — zero official pilot turns or raw PII are ever sent to Gemini; hybrid inference is restricted to independently authored, sanitized non-PII envelopes.
- **Command Run:** `node --env-file-if-exists=.env backend/scripts/gemini-smoke.js`
- **Observed Result:**
  ```json
  {"date":"2026-12-25T09:28:34.272Z","ok":true,"model":"gemini-3.5-flash-lite","latencyMs":1066,"inputTokens":164,"outputTokens":46,"totalTokens":210,"errorCategory":null}
  ```
- **Outcome & Limitations:**
  - Live inference with `gemini-3.5-flash-lite` succeeded (`ok: true`, `1066 ms`, `164` input / `46` output / `210` total tokens) after removing unsupported `thinkingConfig` and adding strict JSON `systemInstruction`.
  - Official pilot-turn replay remains strictly deterministic-only; runtime NLU falls back safely to deterministic Layer 1 + localized clarification templates whenever the provider is unavailable or returns an error.
