# Evaluator HTTP Contract

- **Gating:** Mounted at `/api/eval` only when `EVAL_ROUTES_ENABLED=true`. No operator session or cookies required.
- **Endpoints:**
  1. `POST /api/eval/conversations`
     - Request: `{ "awb": string, "tms_api_key": string, "idempotency_key"?: string }`
     - Response `200`: `{ "conversation_id": string, "messages": [{ "text": string }] }`
  2. `POST /api/eval/conversations/:id/messages`
     - Request: `{ "text": string, "idempotency_key"?: string }`
     - Response `200`: `{ "messages": [{ "text": string }] }`
- **Error Mapping (D-010):**
  - `400 INVALID_REQUEST`, `401 EVAL_AUTH_FAILED`, `404 NOT_FOUND`, `413 PAYLOAD_TOO_LARGE`, `503 EVAL_WRITE_UNRESOLVED`, `503 EVAL_UNAVAILABLE`, `504 EVAL_DEADLINE_EXCEEDED`, `500 INTERNAL_ERROR`.
