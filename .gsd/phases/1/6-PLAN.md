---
phase: 1
plan: 6
wave: 4
depends_on:
  - "1"
  - "3"
gap_closure: false
files_modified:
  - backend/test/fixtures/README.md
  - backend/test/fixtures/foundation-fixtures.json
  - backend/test/fixtures/fixture-schemas.js
  - backend/test/fixture-schemas.test.js
  - backend/test/hygiene.test.js
autonomous: true
user_setup: []
must_haves:
  truths:
    - "Foundation fixtures are obviously synthetic, stored outside production code, schema-validated and covered by negative tests that reject invalid or raw-looking records."
    - "An offline hygiene suite verifies real .gitignore behavior, tracked-file exclusions, placeholder-only .env.example content and synthetic fixture hygiene."
    - "No raw pilot data, real credentials, customer PII or reserved empty directories are introduced by this plan."
  artifacts:
    - "backend/test/fixtures/README.md documents synthetic fixture rules and schema validation expectations."
    - "backend/test/fixtures/foundation-fixtures.json contains synthetic Phase 1 response and event-shell fixtures."
    - "backend/test/fixtures/fixture-schemas.js exports strict Zod schemas for those fixtures."
    - "backend/test/fixture-schemas.test.js and backend/test/hygiene.test.js pass under Vitest."
  key_links:
    - "Fixture tests read the actual JSON fixture and validate it against the exported schemas; a negative sample proves strict rejection."
    - "Hygiene tests invoke local git against the real repository, read .env.example and fixture JSON, and protect the privacy/ignore contract without network or private data."
---

# Plan 1.6: Synthetic Fixture Conventions and Repository Hygiene Guardrails

## Objective

Establish schema-validated synthetic fixture conventions for foundation tests and add an automated hygiene test that enforces the repository's ignore rules, tracked-file cleanliness and placeholder-only environment example.

**Covers:** `REQ-EVAL-01`, `REQ-SAFE-01`.

Purpose: Later phases must add test data without copying raw pilot records or leaking credentials/PII. Automated guardrails catch accidental ignore regressions, tracked secrets, real-looking fixture values or non-placeholder environment examples early.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §4.3, §8.2, §9.10, §9.11, §11
- `.gsd/DECISIONS.md` — D-001, D-011 and `## Phase 1 Decisions` (Scope, Testing, Constraints)
- `.gsd/REQUIREMENTS.md` — `REQ-EVAL-01`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 deliverables, acceptance criteria and required automated tests
- `.gsd/phases/1/RESEARCH.md` — §1.3 item 1, §2.8, §3.2, §3.3, §4.4
- `.gitignore` — existing ignore/negation rules (do not edit)
- `.env.example` — ten Phase 1 placeholders from Plan 1.1
- `backend/src/app.js` — Phase 1 response contracts used by fixture examples
- `AGENTS.md` — secrets/PII rules, test evidence rules, offline test requirement

Decisions and tensions applied:
- **Reserved boundaries vs no empty directories:** fixtures and tests live under `backend/test/`; do not create `controllers/`, `services/`, `repositories/`, `integrations/`, `policies/` or any `.gitkeep`.
- **Synthetic-only data:** every identifier uses an obvious `SYNTH-` prefix and labels use `Synthetic`; phone/address/PIN/AWB placeholders are not realistic customer values; never read `pilot-data/`.
- **Hygiene test scope:** verify current tracked files and ignore behavior; tests must be offline and must not depend on private `pilot-data/` contents. Use local git commands and synthetic sentinels only.
- **No new dependencies:** use Node built-ins and existing Zod/Vitest; do not add libraries.
- Do not edit `.gitignore`, `.env.example`, `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or production source code in this plan.

## Tasks

<task type="auto">
  <name>Create synthetic foundation fixtures, strict Zod schemas and schema tests</name>
  <files>
    backend/test/fixtures/README.md
    backend/test/fixtures/foundation-fixtures.json
    backend/test/fixtures/fixture-schemas.js
    backend/test/fixture-schemas.test.js
  </files>
  <action>
    Create the fixture convention, actual synthetic fixture set, schemas and positive/negative tests.

    Steps:
    1. `backend/test/fixtures/README.md`: document that all fixtures are independently authored synthetic data, never copied from `pilot-data/`, sandbox payloads or customer records. Require `SYNTH-` prefixed IDs/placeholders, `Synthetic` labels, placeholder PIN `000000`, no real names/phone numbers/addresses/AWBs/emails/tenant IDs/keys, no 10-digit phone-like values, and validation of every JSON fixture against `fixture-schemas.js`. Explain that fixture schemas must stay strict, negative tests must accompany schema changes, fixtures must stay under `backend/test/fixtures/`, and production code must not import fixtures. Mention the validation command `npm test --workspace backend` and that fixtures must be safe to publish.
    2. `backend/test/fixtures/foundation-fixtures.json`: create a strict JSON object with exactly these keys:
       - `healthOk`: `{"status":"ok"}`
       - `readyOk`: `{"status":"ready"}`
       - `errorNotReady`: `{"error":{"code":"NOT_READY","message":"Service is not ready"}}`
       - `errorNotFound`: `{"error":{"code":"NOT_FOUND","message":"Not found"}}`
       - `errorInternal`: `{"error":{"code":"INTERNAL_ERROR","message":"Internal server error"}}`
       - `syntheticEventShell`: an obviously synthetic shell with `fixture_id` `SYNTH-EVENT-001`, `synthetic` `true`, `reason_code` `FUTURE_DELIVERY_REQUESTED`, `language` `en`, `customer_label` `Synthetic Customer`, `phone_placeholder` `SYNTH-PHONE-0001`, `address_line` `Synthetic address line 1`, `city` `Synthetic City`, `pincode` `000000`, `awb_placeholder` `SYNTH-AWB-0001`.
       Do not add real-looking values or extra keys.
    3. `backend/test/fixtures/fixture-schemas.js`: ESM module importing Zod. Export:
       - `healthResponseSchema`: strict object with `status` literal `ok`.
       - `readyResponseSchema`: strict object with `status` literal `ready`.
       - `errorEnvelopeSchema`: strict object with strict nested `error` object containing non-empty uppercase-safe `code` (maximum 64 characters) and non-empty sanitized `message` (maximum 160 characters), rejecting any extra fields such as stack/details.
       - `syntheticEventShellSchema`: strict object validating the synthetic shell fields, `synthetic` literal `true`, reason enum of the five official reasons, language enum `en`, `hinglish`, `hi`, `ta`, `SYNTH-` prefixes for IDs/placeholders, `Synthetic` prefixes for labels/address/city, and literal `000000` PIN placeholder.
       - `foundationFixturesSchema`: strict object combining all five response/error schemas plus `syntheticEventShellSchema` with no extra top-level keys.
       Export the schemas as named exports; no env, network or filesystem access at import.
    4. `backend/test/fixture-schemas.test.js`: read `foundation-fixtures.json` relative to the test module with `fs.readFileSync` and `JSON.parse`. Import `foundationFixturesSchema` and individual schemas. Tests must cover:
       - The whole fixture object and each individual fixture validate successfully.
       - Synthetic shell markers are present (`SYNTH-` prefixes, `Synthetic` labels, literal synthetic flag, placeholder PIN).
       - Negative: a synthetic shell with `synthetic: false` or invalid reason/language is rejected.
       - Negative: a raw-looking phone value `0000000000` in `phone_placeholder` is rejected.
       - Negative: an extra raw field (for example `raw_customer_name`) on the synthetic shell is rejected by strict schema.
       - Negative: an error envelope with an extra `stack` or `details` field is rejected.
       - Negative: an invalid error code shape (for example lowercase or empty) is rejected.
       - Negative: a top-level extra fixture key or missing fixture key is rejected.
    5. Keep all test data clearly synthetic and offline; never read `pilot-data/`, `.env` or any credential.

    AVOID: realistic customer names, reachable phone numbers, real addresses/PINs/AWBs or sandbox identifiers because fixtures are committed publicly.
    AVOID: permissive/non-strict schemas that silently accept extra keys because strictness is part of the sanitization contract.
    AVOID: importing production app code into fixtures or reading private datasets because fixtures must remain standalone synthetic test data.
    USE: Zod strict objects, literal markers and both positive and negative tests matched to real fixture content.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Offline Vitest output shows schema tests passing for every fixture plus all negative cases.
    - `foundation-fixtures.json` uses obvious synthetic prefixes/labels and contains no real PII, secrets or raw pilot records.
    - Fixture README documents provenance, naming, privacy and schema-validation rules; no production code imports fixtures.
  </done>
</task>

<task type="auto">
  <name>Create offline repository hygiene and placeholder audit tests</name>
  <files>
    backend/test/hygiene.test.js
  </files>
  <action>
    Add a Vitest suite that verifies repository hygiene rules against the real repository using local git and real tracked files, with no network or private data access.

    Steps:
    1. Resolve the repository root from the test module path (not `process.cwd()`), and create a helper that runs local `git` with `spawnSync` and an argument array (no shell string construction) from the repository root. Do not run any mutating git command.
    2. `.gitignore` behavior: use `git check-ignore -q -- path` for real behavior and assert exit status 0 (ignored) for `.env`, `.env.local`, `.env.production`, `pilot-data/sample.jsonl`, `data/raw/sample.jsonl`, `eval-outputs/report.json`, `local-keys/test.txt`, `sandbox-keys/test.txt`, `secrets/test.txt`, `logs/app.log`, `coverage/report.txt`, `tmp/scratch.tmp`, `frontend/dist/index.html` and `node_modules/pkg/index.js`. Assert exit status 1 (not ignored) for `.env.example`. Never create or read ignored secret files; pass path strings only.
    3. Tracked-file audit: run `git ls-files` and inspect the real tracked list. Assert `.env.example` is tracked; no other tracked path starts with `.env.` or equals `.env`; no tracked path is under `pilot-data/`, `data/raw/`, `eval-outputs/`, `local-eval/`, `local-evaluation/`, `secrets/`, `sandbox-keys/`, `local-keys/`, `keys/`, `logs/`, `coverage/`, `dist/` or `node_modules/`; and no tracked path ends with `.pem`, `.key`, `.p12`, `.pfx`, `.jks`, `.keystore` or `.log`. Keep the message clear when a violation is found without printing file contents.
    4. `.env.example` audit: read the real file, parse non-comment/non-empty `KEY=VALUE` lines, and assert the key set is exactly the ten Phase 1 variables: `NODE_ENV`, `PORT`, `HOST`, `MONGODB_URI`, `MONGODB_MAX_POOL_SIZE`, `MONGODB_MIN_POOL_SIZE`, `MONGODB_SERVER_SELECTION_TIMEOUT_MS`, `MONGODB_CONNECT_TIMEOUT_MS`, `LOG_LEVEL`, `TRUST_PROXY_HOPS`. Assert no Gemini/TMS/session/evaluator variables and no duplicate keys. Assert the `MONGODB_URI` value contains placeholder markers `USERNAME`, `PASSWORD` and `CLUSTER_HOST`, does not contain `.mongodb.net`, and the file contains no high-confidence secret markers such as `AIza`, `sk-`, `ghp_` or `-----BEGIN`.
    5. Fixture hygiene scan: read and recursively walk `foundation-fixtures.json` string values and keys. Assert no forbidden exact key names (`phone`, `name`, `address`, `customer`, `email`, `password`, `secret`, `token`, `api_key`, `apiKey`, `authorization`, `courier_remark`), no string values containing `mongodb://`, `mongodb+srv://`, `-----BEGIN`, `Bearer `, `@`, or 10 or more consecutive digits, and that the synthetic shell still has `SYNTH-` identifiers/placeholders and `Synthetic` labels. Also invoke the fixture schema validation or assert the fixture keys match the documented synthetic set.
    6. Tests must remain read-only, offline, deterministic and safe to run without private `pilot-data/`. If git metadata is unavailable, fail with a clear message because repository hygiene cannot be verified.

    AVOID: reading or printing `.env`, `pilot-data/` contents or any ignored real secret file because tests only inspect paths and synthetic fixtures.
    AVOID: shell-string git invocations because argument arrays avoid Windows quoting problems and command injection.
    AVOID: mutating git state (add, commit, clean, checkout) inside tests.
    USE: local `git check-ignore`/`git ls-files` behavior plus real file reads of `.env.example` and synthetic fixtures.
  </action>
  <verify>npm test --workspace backend</verify>
  <done>
    - Offline Vitest output shows the hygiene suite passing with real local git checks.
    - Ignore rules cover env files, raw pilot/eval data, keys, logs, temp files, coverage, dist and node_modules; `.env.example` is the only tracked env file.
    - `.env.example` has exactly the ten placeholders and no real credential markers.
    - Fixture scan finds only synthetic markers and no secret/PII-like values; tests perform no writes, network calls or private-data reads.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] Foundation fixtures are synthetic, prefixed/labelled clearly, schema-validated and covered by negative strictness tests.
- [ ] Fixture README documents rules for adding safe fixtures and prohibits raw pilot/PII/secrets.
- [ ] Hygiene tests exercise real `.gitignore` behavior, tracked-file exclusions, placeholder-only `.env.example` and synthetic fixture hygiene offline.
- [ ] No production source files, `.gitignore`, `.env.example` or reserved empty directories were changed by this plan.

## Success Criteria

- [ ] `npm test --workspace backend` passes with real Vitest output including fixture-schema and hygiene suites.
- [ ] No secret, raw pilot data, customer PII or realistic identifier exists in fixtures or tests.
- [ ] Existing Phase 1 tests still pass; no dependency was added.
