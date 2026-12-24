# TMS Contract Notes (Sanitized)

**Research date:** 2026-12-24
**Fixed TMS host:** `https://d2fx6o52qv8n2b.cloudfront.net/`

These notes summarize already-sanitized findings from `.gsd/RESEARCH.md` §2, §3 and §10.3. No new live TMS calls, tenants or credentials are used or created in Phase 1. Request and response shapes below use placeholders only.

## Verification-status legend

- `Verified — live sandbox` — observed in a controlled sandbox check on 2026-12-24.
- `Verified — official documentation` — stated in official TMS documentation; not observed live.
- `Unverified assumption` / `Unverified` — not tested; verify before relying on it.

## Scope statement

Tenant provisioning is out of scope for Phase 1; no live TMS calls or tenant creation occur in Phase 1.

## Authentication and errors

- **Auth:** `Authorization: Bearer [placeholder]` on tenant-scoped routes. A missing or invalid key returned `401 UNAUTHORIZED` with `{"error":{"code":"UNAUTHORIZED","message":"Missing or invalid API key"}}` (`Verified — live sandbox`). Never log or echo the key.
- **Content type:** JSON requests and responses (`Verified — live sandbox`).
- **Error envelope:** all observed error bodies used `{"error":{"code":"...","message":"..."}}` (`Verified — live sandbox`).

| HTTP | Code | Observed trigger | Retryable | Status |
|---|---|---|---|---|
| 401 | `UNAUTHORIZED` | Missing or invalid Bearer key | No | Verified — live sandbox |
| 404 | `NOT_FOUND` | Unknown shipment, after one flaky 500 | No | Verified — live sandbox |
| 422 | `SUNDAY` | Reattempt date falls on Sunday | No | Verified — live sandbox |
| 422 | `BAD_DATE` | Missing date or date outside today..+3 IST | No | Verified — live sandbox |
| 422 | `BAD_SLOT` | Slot not `morning`, `afternoon` or `evening` | No | Verified — live sandbox |
| 422 | `NOT_SERVICEABLE` | Address update with an unserviceable PIN | No | Verified — live sandbox |
| 422 | `BAD_MODE` | Payment mode other than `prepaid` | No | Verified — live sandbox |
| 500 | `INTERNAL` | Flaky upstream timeout (observed once) | Yes, bounded | Verified — live sandbox |
| 429 | not observed | Documented rate limit with `Retry-After` | Yes | Unverified in behavior; documented; not triggered |

## Endpoints (sanitized shapes)

### `POST /v1/sandbox/tenants`

Tenant provisioning is out of scope for Phase 1; no live TMS calls or tenant creation occur in Phase 1. The route exists for provisioning only and is not called in Phase 1.

### `GET /v1/ndr` — paginated NDR list

- Request: `GET /v1/ndr?status=open&page=1&per_page=50` (`Verified — live sandbox`).
- Response: `200 { "data": ["<event>"], "page": 1, "per_page": 50, "total": 2000, "next_page": 2 }`; page 40 returned `next_page: null` (`Verified — live sandbox`; pages 1, 2 and 40 were sampled only).
- Dataset size: 2,000 events across 40 pages of 50 (`Verified — live sandbox` endpoint metadata; full 40-page traversal in application code is `Unverified`).
- No cursor or updated-since parameter was documented or found (`Unverified assumption` for incremental polling).

### `GET /v1/ndr?awb=<awb>` — single NDR lookup

- Response: same envelope with `page: 1`, `per_page: 1`, `total: 1`, `next_page: null`; the single event adds a `status` field (`Verified — live sandbox`).

### `GET /v1/shipments/{awb}` — shipment read-back

- Response: `200 { "awb": "<awb>", "brand": "<brand>", "status": "<status>", "payment_mode": "<mode>", "cod_amount": 0, "address": {"line1": "<line1>", "city": "<city>", "pincode": "<pincode>", "landmark": "<optional-landmark>"}, "next_attempt": {"date": "YYYY-MM-DD", "slot": "<slot>"}, "opted_out": false, "timeline": [{"at": "<timestamp>", "event": "<EVENT>", "detail": "<internal-only>"}] }` (`Verified — live sandbox`).
- Unknown shipment returned one flaky `500 INTERNAL` then `404 NOT_FOUND` (`Verified — live sandbox`).
- Timeline `detail` can contain address, notes or payment links; never log or copy raw `detail`.

### `GET /v1/pincodes/{pincode}` — PIN validity and serviceability

- Response: `200 { "pincode": "<pincode>", "valid": true, "serviceable": true }` (`Verified — live sandbox`).
- Unserviceable and malformed PINs also return `200` with boolean fields `false`; gate writes on `valid` and `serviceable` both being `true`, not HTTP `200` alone (`Verified — live sandbox`).

### `POST /v1/shipments/{awb}/reattempt` — schedule reattempt

- Header: `Idempotency-Key: <stable-key>`.
- Request: `{"date":"YYYY-MM-DD","slot":"morning|afternoon|evening","note":"<sanitized-note>"}` (`Verified — live sandbox`).
- Response: `200 { "awb": "<awb>", "status": "REATTEMPT_SCHEDULED", "next_attempt": {"date": "YYYY-MM-DD", "slot": "<slot>"}, "address": {...}, "payment_mode": "<mode>", "payment_link": null, "opted_out": false }` (`Verified — live sandbox`).
- Observed errors: `422 SUNDAY`, `422 BAD_DATE`, `422 BAD_SLOT`; a missing date returned `422 BAD_DATE` (`Verified — live sandbox`).

### `POST /v1/shipments/{awb}/address` — address update

- Request: `{"line1":"<line1>","landmark":"<landmark>","city":"<city>","pincode":"<pincode>"}` (`Verified — live sandbox`).
- Response: `200` with `status: "NDR"`, `next_attempt: null` and updated address (`Verified — live sandbox`).
- Unserviceable PIN returned `422 NOT_SERVICEABLE` (`Verified — live sandbox`). Missing `landmark` and `city` were accepted; client validation must be stricter (`Verified — live sandbox`).

### `POST /v1/shipments/{awb}/payment-mode` — prepaid conversion

- Request: `{"mode":"prepaid"}` (`Verified — live sandbox`).
- Response: `200` with `status: "NDR"`, `payment_mode: "PREPAID_PENDING"` and a `payment_link` string (`Verified — live sandbox`).
- `{"mode":"cod"}` returned `422 BAD_MODE` (`Verified — live sandbox`). No paid state was observed; never claim "paid" from conversation alone.

### `POST /v1/shipments/{awb}/rto` — confirm return to origin

- Request: `{"reason":"<sanitized-reason>"}` (`Verified — live sandbox`).
- Response: `200` with `status: "RTO_CONFIRMED"` (`Verified — live sandbox`).
- A missing reason was also accepted; client must require explicit confirmation and reason (`Verified — live sandbox`).

### `POST /v1/shipments/{awb}/opt-out` — customer opt-out / STOP sync

- Header: `Idempotency-Key: <stable-key>`; body `{}` (`Verified — live sandbox`).
- Response: `200 { "opted_out": true, "status": "NDR", ... }` (`Verified — live sandbox`). Status stays `NDR`; local durable STOP suppression cannot rely on shipment status alone.

### `POST /v1/sandbox/ndr` — synthetic NDR creation

- Request: `{"reason_code":"<reason>","language":"<language>","customer_name":"<synthetic-name>"}` (`Verified — live sandbox`).
- Response: `201` full NDR event with generated identifiers (`Verified — live sandbox`).
- Duplicate-prevention and validation boundaries are `Unverified`.

### `POST /v1/webhooks` — webhook registration only

- Request: `{"url":"<placeholder-url>"}`; response `200 {"url":"<placeholder-url>"}` (`Verified — live sandbox` for registration only).
- Delivery, payload, signature and retry semantics are `Unverified assumption`. Polling remains primary.

### Observed state values

`NDR`, `REATTEMPT_SCHEDULED`, `PREPAID_PENDING`, `RTO_CONFIRMED` and `opted_out: true` were observed through read-back (`Verified — live sandbox`). `PAYMENT_LINK_SENT` is pending, never paid.

## Idempotency and reconciliation

| Behavior | Observation | Status |
|---|---|---|
| Same key + same payload (reattempt) | `200` response byte-identical to the first response | Verified — live sandbox |
| Same key + changed payload (reattempt) | `200` returning the original action; no conflict error | Verified — live sandbox |
| Same key replay (opt-out) | Identical `200` body; `opted_out: true` | Verified — live sandbox |
| Replay header or idempotency status query | None observed | Verified — live sandbox |
| Key expiry, retention and concurrency race semantics | Not tested | Unverified |
| Per-write replay for address, payment-mode, RTO and synthetic NDR | Header documented; per-endpoint replay not individually tested | Verified — official documentation for header support; behavior Unverified |

**Design rules (derived from the findings above):**

1. Persist the action and a stable idempotency key before dispatch.
2. One key per immutable payload; never reuse a key after payload changes because the server silently returns the original action.
3. Retry only the same payload with the same key after a timeout, lost response or retryable 5xx.
4. Claim actions atomically so concurrent requests cannot dispatch simultaneously.
5. Verify with shipment read-back before reporting success.
6. Never claim success or a paid state without evidence; leave uncertain actions pending reconciliation.

## Rate limits, retry and validation

- Documented limit: 30 requests/minute/key with `429` + `Retry-After` (`Verified — official documentation`); behavior is `Unverified` because it was not triggered. No rate-limit headers were observed (`Verified — live sandbox`).
- Retry only transient failures (network errors, timeouts, 5xx, 429); never blindly retry `401`, `404` or `422`.
- The server accepted an address without landmark/city and an RTO without reason, so the client must enforce stricter validation (`Verified — live sandbox`).
- PIN checks must gate on `valid` and `serviceable` booleans, not HTTP `200` alone (`Verified — live sandbox`).
- No incremental cursor parameter was found (`Verified — live sandbox` absence; use full pagination with dedupe).

## Unverified follow-ups for Phase 2

All items below are `Unverified` until tested in Phase 2:

- `429` response body, headers and timing behavior.
- Full 40-page traversal in application code (pages 1, 2 and 40 were sampled only).
- Per-endpoint idempotency replay, key expiry and concurrency behavior.
- Allowed cross-action state transitions.
- Lost-response and timeout behavior.
- Synthetic NDR duplicate prevention.
- Webhook delivery, signature and retry behavior.
- Payment-link lifecycle and any paid state.

Phase 1 makes no TMS calls and creates no tenants.
