# Public test fixtures

Author all fixtures independently as synthetic data safe to publish. Never copy from `pilot-data/`, sandbox payloads or customer records. No real names, phone numbers, addresses, AWBs, emails, tenant IDs or keys. Avoid even synthetic 10-digit phone-like values.

Use `SYNTH-` for IDs and placeholders, `Synthetic` for labels, addresses and cities, and `000000` for placeholder PINs. Mark event shells with `synthetic: true`.

Keep fixtures under `backend/test/fixtures/`. Production code must not import them. Validate every JSON file against a strict schema in `fixture-schemas.js`; add negative tests with every schema change. Run `npm test --workspace backend` before committing.
