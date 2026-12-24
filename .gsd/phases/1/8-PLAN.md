---
phase: 1
plan: 8
wave: 6
depends_on:
  - "7"
gap_closure: false
files_modified:
  - README.md
  - docs/AI_USAGE_LOG.md
  - docs/evidence/phase1-provisioning.md
  - docs/evidence/phase1-deployment.md
  - docs/evidence/phase1-landing.png
autonomous: false
user_setup:
  - service: mongodb-atlas
    why: "Create the free M0 cluster and connection secret required for readiness and the Render deployment."
    env_vars:
      - name: MONGODB_URI
        source: "MongoDB Atlas dashboard -> Database -> Connect -> Drivers; store only in local root .env and the Render environment, never in chat or tracked files."
    dashboard_config:
      - task: "Create a free M0 cluster, a dedicated least-privilege application database user with a strong unique password, and the network access required for free Render; copy the TLS connection string without pasting it into chat or files."
        location: "MongoDB Atlas dashboard"
  - service: render
    why: "Host the single free web service used for Phase 1 live smoke and cold-start evidence."
    env_vars:
      - name: MONGODB_URI
        source: "Render service -> Environment; set as a secret from the Atlas connection string, never in render.yaml or Git."
    dashboard_config:
      - task: "Create one free Node web service from render.yaml or the README manual fallback, pin Node 22, set the environment and /health check, deploy, and record sanitized settings and log evidence in docs/evidence/phase1-provisioning.md using the Plan 1.8 Task 1 template."
        location: "Render dashboard -> Blueprints or New Web Service"
must_haves:
  truths:
    - "The human owner provisions Atlas M0 and one free Render Node web service on Node 22.x; secrets stay only in local env and Render/Atlas dashboards, never in the repository."
    - "Live deployed smoke evidence shows HTTPS /health 200 with status ok, /ready 200 ready with Atlas connected, incognito / rendering the honest landing shell, /api/unknown returning the JSON 404 envelope, and sanitized headers/logs."
    - "Cold-start latency after a real idle window of more than 15 minutes is measured and documented with timestamps, duration and HTTP behavior, or the exact measurement gap and observed wake behavior are documented honestly without invented numbers."
    - "README.md and docs/AI_USAGE_LOG.md record the actual observed deployment evidence, evidence links, screenshot and limitations without claiming independent phase verification or fabricating results."
  artifacts:
    - "docs/evidence/phase1-provisioning.md contains completed human-recorded sanitized provisioning facts for one free Render service on Node 22.x with no secrets, validated by a runnable verify command."
    - "docs/evidence/phase1-deployment.md contains completed human-observed sanitized deployment, smoke and cold-start evidence, validated by a runnable verify command."
    - "docs/evidence/phase1-landing.png is a valid PNG incognito screenshot of the deployed landing shell."
    - "README.md links the provisioning record, deployment evidence and screenshot and reports the live URL, observed smoke results and cold-start measurement or exact gap."
    - "docs/AI_USAGE_LOG.md projects the current status and contains a dated, truthful Phase 1 deployment evidence entry."
  key_links:
    - "The live URL recorded in the provisioning record and deployment evidence matches the URL reported in README; provisioning record, evidence doc and screenshot are linked from README."
    - "The AI usage log references the actual deployment evidence and limitations; render.yaml/README fallback from Plan 1.7 drove the provisioning."
---

# Plan 1.8: Atlas/Render Provisioning, Live Smoke Evidence and Cold-Start Measurement

## Objective

Stop for user-provisioned Atlas M0 and Render deployment, verify the live Phase 1 service in incognito and via HTTP, measure cold start after a real idle window or document the exact gap honestly, and record the real evidence in the repository.

**Covers:** `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04`, `REQ-SAFE-01`.

Purpose: Phase 1 must prove the skeleton works on the approved live free-tier topology, not only offline tests. This plan enforces human checkpoints for things the agent cannot do (cloud provisioning, incognito browser, idle-window observation) and forbids fabricated deploy, smoke or latency claims.

## Context

Load for context:
- `.gsd/SPEC.md` (FINALIZED; do not edit) — §4.2, §4.3, §5, §7.7, §9.1, §11
- `.gsd/DECISIONS.md` — D-005, D-006, D-007 and `## Phase 1 Decisions` (Deployment, Constraints)
- `.gsd/REQUIREMENTS.md` — `REQ-ENG-02`, `REQ-ENG-03`, `REQ-ENG-04`, `REQ-SAFE-01`
- `.gsd/ROADMAP.md` — Phase 1 acceptance criteria, required manual verification, expected evidence and progression conditions
- `.gsd/phases/1/RESEARCH.md` — §3.2, §3.3, §4.1, §4.3, §4.4
- `.gsd/RESEARCH.md` — §5.2 and §9 U-13/U-14 (free-tier behavior and cold start are unverified until measured)
- `render.yaml`, `README.md`, `docs/AI_USAGE_LOG.md`, `docs/evidence/phase1-hygiene-audit.md`
- `AGENTS.md` — secrets/PII rules, PowerShell 5.1 discipline, evidence rules, phase boundaries
- `.agents/skills/executor/SKILL.md` — checkpoint stop/return protocol

Decisions and tensions applied:
- **No fabrication:** never invent a deployment URL, HTTP status, screenshot, Node version, Render setting or cold-start duration. If Atlas/Render is unavailable or provisioning fails, stop as checkpoint/blocked.
- **No credentials in chat or repo:** the human never pastes secrets/URIs into chat, plans, docs, fixtures, screenshots or commits; the executor never reads or prints `.env`; Render logs are inspected only for sanitized metadata.
- **Free-tier only:** one Render free web service on Node 22.x (not the newer default Node 26), Atlas M0 with a least-privilege user; no paid plan, dedicated IP or extra service.
- **Cold-start honesty:** a measurement requires a real idle window of more than 15 minutes with no traffic, no keep-alive probes and no manual visits. If that cannot be observed before phase close, record observed wake behavior and the exact measurement gap instead of a number.
- **No cookies or `REQ-ENG-06` claims:** `trust proxy` is configured only; secure cookies/sessions remain Phase 4 and full `REQ-ENG-06` coverage remains Phase 3 primary. Do not claim independent `/verify 1` has passed; that gate follows execution.

## Tasks

<task type="checkpoint:human-action">
  <name>Provision Atlas M0 and Render free service, complete the first deployment and save the provisioning record</name>
  <files>
    render.yaml
    README.md
    docs/evidence/phase1-provisioning.md
  </files>
  <action>
    STOP and hand this provisioning checkpoint to the human owner. Do not continue to Task 2 until the human reports a completed deployment and saves the sanitized provisioning record.

    Human steps:
    1. In MongoDB Atlas, create a free M0 cluster, a dedicated least-privilege application database user with a strong unique password, and the network access entry required for free Render. Free Render has no fixed outbound IP, so broad network access may be necessary; note that residual risk in sanitized form. Obtain the TLS connection string and store it only in local root `.env` and the Render environment. Never paste the URI or credentials into chat, docs, commands or Git, and do not ask the executor to read `.env`.
    2. In Render, apply `render.yaml` as a Blueprint if supported. If Blueprint schema fields or the `singapore` region are not accepted, use the README manual dashboard fallback: create exactly one free Node web service connected to this repository; set build command to run `npm ci` and then `npm run build`; start command `npm start`; health check path `/health`; set `NODE_VERSION=22.23.1`, `NODE_ENV=production`, `HOST=0.0.0.0`, `LOG_LEVEL=info`, `TRUST_PROXY_HOPS=1` and a secret `MONGODB_URI`; let Render inject `PORT`. Do not add workers, cron jobs, databases, disks, paid plans or Gemini/TMS/session/evaluator variables.
    3. Deploy and wait for build/start. From Render dashboard/build logs (sanitized only), confirm: live HTTPS base URL; exactly one service; free instance type; Node 22.x in the build log (not Node 26); build and start succeeded; Blueprint or manual setup used; region actually configured. Never paste raw environment values, connection strings or sensitive log content.
    4. Create and complete `docs/evidence/phase1-provisioning.md` with the observed sanitized facts using this template, replacing every `FILL` with actual observations and replacing `https://FILL_RENDER_HOST` with the full live HTTPS base URL. For `Render plan/instance type` include `free`; for `Service count` write `1`; for `Setup method (Blueprint or manual)` write `Blueprint` or `Manual`; for `Node version observed in build log` write the observed Node 22.x version; for `Build/start result` write `succeeded` only if build and start actually succeeded. Never include secrets, connection strings, raw logs or PII.

    # Phase 1 Provisioning Evidence

    - Completed by (human owner): FILL
    - Observation date/time (UTC and IST): FILL
    - Live base URL: https://FILL_RENDER_HOST
    - Render plan/instance type: FILL
    - Service count: FILL
    - Region: FILL
    - Setup method (Blueprint or manual): FILL
    - Node version observed in build log: FILL
    - Build/start result: FILL

    5. Return a sanitized checkpoint result with those facts, or return blocked/checkpoint if Atlas/Render provisioning is unavailable or fails. Do not fabricate any URL, build result, setting or evidence entry; do not write a passing provisioning record when provisioning failed.

    AVOID: requesting, pasting or storing credentials in chat, repository files, screenshots or logs because secrets must stay in user-managed dashboards and ignored local `.env`.
    AVOID: using Node 26 default, a paid instance, multiple services or a different database because Phase 1 is pinned to one free Render service with Atlas M0.
    AVOID: advancing to live smoke on an unverified or failed deployment.
    AVOID: leaving `FILL` markers or unsupported claims in the provisioning record because the runnable verify checks the completed human evidence.
  </action>
  <verify>node -e "const fs=require('fs');const p='docs/evidence/phase1-provisioning.md';const s=fs.readFileSync(p,'utf8');if(s.includes('FILL')){console.error('provisioning evidence has unfilled markers');process.exit(1)}const lines=s.split('\n');function v(k){const l=lines.find(function(x){return x.trim().indexOf('- '+k+':')===0});return l?l.trim().slice(('- '+k+':').length).trim():''}const need=['Completed by (human owner)','Observation date/time (UTC and IST)','Live base URL','Render plan/instance type','Service count','Region','Setup method (Blueprint or manual)','Node version observed in build log','Build/start result'];const miss=need.filter(function(k){return !v(k)});if(miss.length){console.error('provisioning evidence missing fields',miss);process.exit(1)}const url=v('Live base URL');if(!url.startsWith('https://')||!(url.length>9)||url.includes(' ')||url.includes('[')||url.includes(']')){console.error('live base URL is missing or invalid');process.exit(1)}const plan=v('Render plan/instance type').toLowerCase();if(plan.indexOf('free')===-1||plan.indexOf('paid')!==-1){console.error('Render plan must be recorded as free');process.exit(1)}if(parseInt(v('Service count'),10)!==1){console.error('service count must be recorded as 1');process.exit(1)}const setup=v('Setup method (Blueprint or manual)').toLowerCase();if(!(setup.indexOf('blueprint')>=0||setup.indexOf('manual')>=0)){console.error('setup method must be Blueprint or manual');process.exit(1)}const node=v('Node version observed in build log');if(!/22\.[0-9]+/.test(node)||/26\./.test(node)){console.error('build log must show Node 22.x, not Node 26');process.exit(1)}const br=v('Build/start result').toLowerCase();if(!/succeed|success/.test(br)||/fail|error|not/.test(br)){console.error('build/start result must be recorded as successful');process.exit(1)}if(s.includes('mongodb+srv://')||s.includes('mongodb://')||s.includes('-----BEGIN')||s.includes('AIza')||s.includes('ghp_')){console.error('provisioning evidence contains secret-like text');process.exit(1)}console.log('human provisioning evidence, single free service, Node 22.x and sanitization verified');"</verify>
  <done>
    - Human confirms Atlas M0 and one free Render web service are provisioned and the service built/started.
    - Sanitized facts include live HTTPS base URL, free instance, single service, Node 22.x build log, region and setup method in `docs/evidence/phase1-provisioning.md`.
    - No credential, connection string, raw PII or raw sensitive log line is pasted into chat, evidence or repository.
    - The runnable verification command exits 0 only when the human-completed provisioning record has no `FILL` markers, records one free service on Node 22.x with successful build/start and contains no secret-like text.
  </done>
</task>

<task type="checkpoint:human-verify">
  <name>Perform incognito live smoke verification and cold-start measurement and save sanitized evidence</name>
  <files>
    docs/evidence/phase1-provisioning.md
    docs/evidence/phase1-deployment.md
    docs/evidence/phase1-landing.png
  </files>
  <action>
    STOP and hand this verification checkpoint to the human owner. The human performs the live checks, saves the screenshot, and completes the sanitized evidence file. Do not approve or continue until the checks pass or a documented cold-start gap is recorded truthfully.

    Human verification steps (run commands separately; never chain shell commands):
    1. Live health: request `https://RENDER_HOST/health` over HTTPS, using the exact host from `docs/evidence/phase1-provisioning.md`. Expect HTTP 200 with `{"status":"ok"}`. Record observation time in UTC and IST, status `200` and body containing `status` and `ok`.
    2. Live readiness: request `https://RENDER_HOST/ready`, using the same exact host. Expect HTTP 200 with `{"status":"ready"}` when Atlas is connected. If a sanitized 503 `{"error":{"code":"NOT_READY","message":"Service is not ready"}}` appears, retry once after a short wait; if it persists, record the sanitized observation and return blocked so Atlas user/network/URI configuration can be fixed. Do not mark the smoke as PASS or claim Atlas connected on persistent 503.
    3. Incognito landing: open `https://RENDER_HOST/` in a private/incognito browser window. Confirm the landing shell renders, JS/CSS assets load, there are no blank-page or CSP/console failures, the copy honestly states Phase 1 foundation status and planned capabilities, there are no dead chat/console links and no fabricated metrics. Save a screenshot of the public landing page to `docs/evidence/phase1-landing.png` (PNG, only public landing content, no browser personal data). Record status `200` and that the landing rendered.
    4. Unknown API: request `https://RENDER_HOST/api/unknown` (also check with an HTML Accept header in browser or a separate request). Expect HTTP 404 with JSON `{"error":{"code":"NOT_FOUND","message":"Not found"}}`, not HTML. Record status `404` and the NOT_FOUND envelope.
    5. Headers and logs: inspect response headers to confirm `x-powered-by` is absent and security headers such as `x-content-type-options` are present. Inspect Render logs and confirm request logs are sanitized JSON with no credentials, MongoDB URI, query strings, bodies, PII or stack traces. Record the sanitized observation including `x-powered-by` and `sanitized`. If any sensitive value appears in a log, return blocked immediately without copying the value.
    6. Render settings: using `docs/evidence/phase1-provisioning.md`, record one free service, Node 22.x build log, build/start success, region and setup method. Ensure the `Live base URL` in this evidence file is exactly the same HTTPS URL as in the provisioning record; do not type a different host.
    7. Cold-start measurement: after live smoke, leave the service completely idle for a real window of more than 15 minutes with zero traffic (no keep-alive pings, no manual visits, no background requests). Record idle start/end in UTC and IST. Then make the first request to `/health`, timing the total client duration; record measured duration, HTTP status and body, wake behavior and sanitized Render log evidence. If a separate idle window can be observed, measure first request to `/` the same way; otherwise label any immediate `/` request as warm follow-up, not cold start.
    8. If a real idle window cannot be observed before Phase 1 close, do not invent a number: set `Cold-start status` to `GAP`, fill observable fields with actual observations or `N/A` where not observed, and record the exact measurement gap in `Gap statement` (why the idle window was not observed, what remains unmeasured, and the next measurement step). If measured, set `Cold-start status` to `MEASURED`, fill the idle window/duration, first request, measured duration, HTTP result and log evidence, and set `Gap statement` to `NONE`. This documented gap is the honest fallback required by the phase.
    9. Create/complete `docs/evidence/phase1-deployment.md` with the template below, replacing every `FILL` with actual sanitized observations and replacing `https://FILL_RENDER_HOST` with the full live HTTPS base URL from the provisioning record. For controlled fields write only the exact value: `Smoke result` must be `PASS` only when all required smoke checks pass (otherwise `BLOCKED`), `Review decision` must be `Approved` only when all checks pass and the human owner approves (otherwise `Rejected`), `Cold-start status` must be `MEASURED` or `GAP`, and `Gap statement` must be `NONE` when measured or the exact gap wording when `GAP`. In the smoke table record the actual HTTP status code and observed sanitized result for each row; in the headers/logs row include `x-powered-by`, `x-content-type-options` and `sanitized`. Never include secrets, connection strings, raw log lines, query strings, PII or raw pilot data. Save the screenshot. If any required smoke check fails, record the failure, set `Smoke result` to `BLOCKED`, return blocked with sanitized findings and do not approve this checkpoint.

    Evidence template:

    # Phase 1 Deployment Evidence

    - Reviewer: FILL
    - Observation date/time (UTC and IST): FILL
    - Live base URL: https://FILL_RENDER_HOST
    - Render plan/instance type: FILL
    - Service count: FILL
    - Region and setup method (Blueprint or manual): FILL
    - Node version observed in build log: FILL
    - Build/start result: FILL
    - Smoke result: FILL
    - Review decision: FILL

    ## Live HTTP smoke
    | Check | Time (UTC/IST) | HTTP status | Sanitized observed result |
    |---|---|---|---|
    | GET /health | FILL | FILL | FILL |
    | GET /ready | FILL | FILL | FILL |
    | GET / in incognito | FILL | FILL | FILL |
    | GET /api/unknown with HTML Accept | FILL | FILL | FILL |
    | Security headers and Render logs | FILL | FILL | FILL |

    ## Cold-start observation
    - Cold-start status: FILL
    - Idle window start/end (UTC/IST): FILL
    - Idle duration: FILL
    - First request after idle: FILL
    - Measured duration: FILL
    - HTTP result: FILL
    - Warm follow-up (if any): FILL
    - Render log evidence (sanitized): FILL
    - Gap statement: FILL

    ## Limitations and follow-ups
    - FILL

    AVOID: approving with a broken landing page, non-200 health, persistent 503 readiness, HTML fallback on `/api/unknown`, or sensitive data in logs.
    AVOID: sending keep-alive traffic, pings or visits during the idle window because that invalidates cold-start evidence.
    AVOID: inventing timings, URL, status or Node version; record only what was actually observed and use the documented gap when idle timing is impossible.
    AVOID: marking `Smoke result` as `PASS` or `Review decision` as `Approved` when any smoke check failed or when the human owner has not approved.
  </action>
  <verify>node -e "const fs=require('fs');const pv=fs.readFileSync('docs/evidence/phase1-provisioning.md','utf8');const d=fs.readFileSync('docs/evidence/phase1-deployment.md','utf8');const p=fs.readFileSync('docs/evidence/phase1-landing.png');if(pv.includes('FILL')||d.includes('FILL')){console.error('unfilled FILL marker in evidence');process.exit(1)}function v(s,k){const l=s.split('\n').find(function(x){return x.trim().indexOf('- '+k+':')===0});return l?l.trim().slice(('- '+k+':').length).trim():''}const need=['Reviewer','Observation date/time (UTC and IST)','Live base URL','Render plan/instance type','Service count','Region and setup method (Blueprint or manual)','Node version observed in build log','Build/start result','Smoke result','Review decision','Cold-start status','Idle window start/end (UTC/IST)','Idle duration','First request after idle','Measured duration','HTTP result','Warm follow-up (if any)','Render log evidence (sanitized)','Gap statement'];const miss=need.filter(function(k){return !v(d,k)});if(miss.length){console.error('deployment evidence missing fields',miss);process.exit(1)}if(!d.includes('## Live HTTP smoke')||!d.includes('## Cold-start observation')||!d.includes('## Limitations and follow-ups')){console.error('deployment evidence missing required sections');process.exit(1)}const u1=v(pv,'Live base URL');const u2=v(d,'Live base URL');if(!u1.startsWith('https://')||u1!==u2||u2.includes(' ')||u2.includes('[')||u2.includes(']')){console.error('provisioning and deployment live base URLs missing or different');process.exit(1)}if(v(d,'Smoke result').toUpperCase()!=='PASS'){console.error('smoke result is not PASS');process.exit(1)}if(v(d,'Review decision').toLowerCase()!=='approved'){console.error('human review decision is not Approved');process.exit(1)}const rows=d.split('\n');function row(k){const l=rows.find(function(x){return x.trim().indexOf('| '+k+' |')===0});return l||''}const rh=row('GET /health');const rr=row('GET /ready');const ri=row('GET / in incognito');const ra=row('GET /api/unknown with HTML Accept');const rs=row('Security headers and Render logs');if(!rh||!rr||!ri||!ra||!rs){console.error('missing smoke table row');process.exit(1)}if(rh.indexOf('200')===-1||rh.indexOf('ok')===-1){console.error('health row missing 200/ok');process.exit(1)}if(rr.indexOf('200')===-1||rr.toLowerCase().indexOf('ready')===-1){console.error('ready row missing 200/ready');process.exit(1)}if(ri.indexOf('200')===-1||ri.toLowerCase().indexOf('render')===-1){console.error('incognito row missing 200/rendered');process.exit(1)}if(ra.indexOf('404')===-1||ra.indexOf('NOT_FOUND')===-1){console.error('unknown API row missing 404/NOT_FOUND');process.exit(1)}if(rs.indexOf('x-powered-by')===-1||rs.indexOf('x-content-type-options')===-1||rs.toLowerCase().indexOf('sanitized')===-1){console.error('headers/log row missing sanitized observation');process.exit(1)}const cs=v(d,'Cold-start status').toUpperCase();const dur=v(d,'Measured duration');const idle=v(d,'Idle duration');const gap=v(d,'Gap statement');if(cs==='MEASURED'){if(gap.toUpperCase()!=='NONE'){console.error('measured cold start must set Gap statement to NONE');process.exit(1)}if(!/[0-9]/.test(dur)||!/[0-9]/.test(idle)){console.error('measured cold-start timing incomplete');process.exit(1)}}else if(cs==='GAP'){if(gap.toUpperCase()==='NONE'||!(gap.length>11)){console.error('documented gap wording missing');process.exit(1)}}else{console.error('Cold-start status must be MEASURED or GAP');process.exit(1)}if(p.length===0||p[0]!==137||p[1]!==80||p[2]!==78||p[3]!==71){console.error('landing screenshot is not a valid PNG');process.exit(1)}const all=pv+d;if(all.includes('mongodb+srv://')||all.includes('mongodb://')||all.includes('-----BEGIN')||all.includes('AIza')||all.includes('ghp_')){console.error('secret-like string in evidence');process.exit(1)}console.log('provisioning and deployment evidence, smoke rows, cold-start record and PNG verified');"</verify>
  <done>
    - `/health` observed 200 status ok; `/ready` observed 200 ready with Atlas connected; incognito `/` rendered the honest landing shell and screenshot saved; `/api/unknown` returned JSON 404; headers/log observation recorded as sanitized.
    - Security headers and Render logs inspected with no secrets, URI, PII, query strings or stacks exposed; Render free single-service and Node 22.x facts recorded and live base URL matches the provisioning record.
    - Cold-start timing after a real more-than-15-minute idle window is recorded with timestamps/duration/HTTP behavior, or the exact measurement gap and observed wake behavior are documented honestly with `Cold-start status` `GAP` and no invented number.
    - `docs/evidence/phase1-deployment.md` has no `FILL` markers and no sensitive values; `docs/evidence/phase1-landing.png` is a valid PNG; the runnable verification command exits 0 only for a human-approved PASS record or fails for blocked/rejected/incomplete evidence.
  </done>
</task>

<task type="auto">
  <name>Record live deployment, smoke and cold-start evidence in README and AI usage log</name>
  <files>
    README.md
    docs/AI_USAGE_LOG.md
    docs/evidence/phase1-provisioning.md
    docs/evidence/phase1-deployment.md
    docs/evidence/phase1-landing.png
  </files>
  <action>
    Using ONLY the completed human-observed evidence in `docs/evidence/phase1-provisioning.md` and `docs/evidence/phase1-deployment.md`, update the public documentation truthfully. Do not rerun or invent measurements; preserve the human's observed values.

    Steps:
    1. Read and validate `docs/evidence/phase1-provisioning.md`, `docs/evidence/phase1-deployment.md` and confirm `docs/evidence/phase1-landing.png` is present and is a valid PNG. Confirm there are no remaining `FILL` markers, no secrets/connection strings/PII, that both evidence files record the same live HTTPS base URL, and that observed values are internally consistent (one service, free plan, Node 22.x, ready 200, JSON 404 for unknown API, cold-start result or explicit gap).
    2. Update `README.md`:
       - Replace the pending-deployment wording with the observed live status: Phase 1 foundation is deployed at the recorded HTTPS URL (observation date from evidence), pending independent Phase 1 verification. Do not claim later-phase features or independent verification passed.
       - Add or update a `Deployment Evidence` section with links to `docs/evidence/phase1-provisioning.md`, `docs/evidence/phase1-deployment.md` and `docs/evidence/phase1-landing.png`; the observed live base URL; `/health` 200 status ok; `/ready` 200 ready; incognito landing shell result; `/api/unknown` JSON 404; one Render free service and Node 22.x build observation; Render logs sanitized observation.
       - Add a `Cold-Start Observation` subsection using the exact observed value from evidence: if measured, state the real idle window duration, request path, measured duration, HTTP result and observation timestamps; if the evidence records a gap, state clearly that cold start was not measured, why the idle window was not observed, the observed wake behavior if any, and the next step. Never replace a gap with a number.
       - Keep setup/config/commands/structure/limitations accurate; note free-tier sleep/cold-start behavior is now observed only to the extent recorded, and remaining unverified items stay listed. Do not add literal database connection-string schemes, secrets, PII or fabricated metrics.
       - Ensure the recorded live URL appears in README exactly as in the evidence file and that the README still includes `/health` and explicit `cold-start` wording.
    3. Update `docs/AI_USAGE_LOG.md`:
       - Retain all prior entries and insert a new dated entry under `## Work Performed` using the actual observation date from the evidence file and title `Phase 1 — Live Render deployment smoke and cold-start evidence` (use the exact phrase `cold-start` in the entry).
       - Fill the Future Phase Entry Format fields truthfully: AI tools/model used (OpenCode environment; model may vary), task/scope, sanitized inputs/references, artifacts (README, provisioning record, evidence doc, screenshot, AI log), human review/approval actions actually observed, corrections or none, privacy/security checks performed (sanitized logs, no secrets/PII), verification evidence with actual observed URL/statuses/timings or documented gap, and limitations/unverified items (free-tier sleep, single observation or gap, no Phase 4 cookies/sessions, `REQ-ENG-06` not complete, independent verification pending).
       - Update the Project Context status line to state Phase 1 foundation is deployed and evidence recorded, pending independent Phase 1 verification and later phases. Do not mark requirements or the phase complete.
       - Never include credentials, Mongo URI, raw log lines, query strings, customer PII, tenant IDs or raw pilot data.
    4. In `docs/evidence/phase1-deployment.md`, preserve all human-observed data exactly; optionally append a short `## Evidence Recorded` note stating the date and that README and AI_USAGE_LOG now reference this file. Do not alter or embellish observed measurements. Do not alter the provisioning record's observed values.
    5. Do not run the `git` verification or mark the phase verified; that remains the orchestrator's `/verify 1` responsibility. Do not alter `.gsd/SPEC.md`, `.gsd/DECISIONS.md`, `.gsd/REQUIREMENTS.md`, `.gsd/ROADMAP.md` or `.gsd/STATE.md`.

    AVOID: writing "cold start measured" when evidence records a gap, or copying a plausible number because no idle observation occurred.
    AVOID: claiming independent verification, later features, secure cookies or `REQ-ENG-06` completion.
    AVOID: recording secrets, connection strings, raw Render log lines, URLs with query strings or PII.
    USE: the evidence file as the single source of observed facts; README and AI log must match it.
  </action>
  <verify>node -e "const fs=require('fs');const r=fs.readFileSync('README.md','utf8');const a=fs.readFileSync('docs/AI_USAGE_LOG.md','utf8');const d=fs.readFileSync('docs/evidence/phase1-deployment.md','utf8');const pv=fs.readFileSync('docs/evidence/phase1-provisioning.md','utf8');const p=fs.readFileSync('docs/evidence/phase1-landing.png');if(d.includes('FILL')||pv.includes('FILL')){console.error('evidence has unfilled markers');process.exit(1)}function v(s,k){const l=s.split('\n').find(function(x){return x.trim().indexOf('- '+k+':')===0});return l?l.trim().slice(('- '+k+':').length).trim():''}if(v(d,'Smoke result').toUpperCase()!=='PASS'||v(d,'Review decision').toLowerCase()!=='approved'){console.error('deployment evidence is not human-approved PASS');process.exit(1)}const cs=v(d,'Cold-start status').toUpperCase();if(!(cs==='MEASURED'||cs==='GAP')){console.error('deployment evidence cold-start status invalid');process.exit(1)}const url=v(d,'Live base URL');const purl=v(pv,'Live base URL');if(!url.startsWith('https://')||url!==purl||url.includes(' ')||url.includes('[')||url.includes(']')){console.error('live base URL missing or inconsistent');process.exit(1)}if(!r.includes(url)){console.error('README missing observed live URL');process.exit(1)}const need=['docs/evidence/phase1-provisioning.md','docs/evidence/phase1-deployment.md','docs/evidence/phase1-landing.png'];const miss=need.filter(function(x){return !r.includes(x)});if(miss.length){console.error('README missing evidence link',miss);process.exit(1)}const rl=r.toLowerCase();if(!rl.includes('/health')||!(rl.includes('cold-start')||rl.includes('cold start'))){console.error('README missing health or cold-start record');process.exit(1)}const al=a.toLowerCase();if(!al.includes('phase 1')||!al.includes('cold-start')||!al.includes('deployment')){console.error('AI log missing Phase 1 deployment or cold-start entry');process.exit(1)}if(p.length===0||p[0]!==137||p[1]!==80||p[2]!==78||p[3]!==71){console.error('landing screenshot is not a valid PNG');process.exit(1)}const all=r+a+d+pv;if(all.includes('mongodb+srv://')||all.includes('mongodb://')||all.includes('-----BEGIN')||all.includes('AIza')||all.includes('ghp_')){console.error('secret-like string in evidence docs');process.exit(1)}console.log('deployment and provisioning evidence, README links, AI log, cold-start record and PNG verified');"</verify>
  <done>
    - `README.md` reports the actual live URL from evidence, links the provisioning record, evidence doc and PNG screenshot, and records observed smoke results and cold-start measurement or exact gap without fabricated claims.
    - `docs/AI_USAGE_LOG.md` contains a dated Phase 1 deployment/cold-start entry with real observed evidence and limitations, prior entries intact and project status updated.
    - `docs/evidence/phase1-provisioning.md` and `docs/evidence/phase1-deployment.md` retain human observations with no FILL markers; `docs/evidence/phase1-landing.png` is a valid PNG.
    - Verification passes; no secret-like connection strings or PII appear in README, AI log or evidence docs; phase verification is not self-declared.
  </done>
</task>

## Must-Haves

After all tasks complete, verify:
- [ ] Human provisioned Atlas M0 and exactly one free Render Node web service on Node 22.x; no credentials entered the repository or chat.
- [ ] Live smoke observed and recorded: `/health` 200 ok, `/ready` 200 ready, incognito `/` with valid PNG screenshot, `/api/unknown` JSON 404, sanitized headers/logs and Render settings.
- [ ] Cold-start measurement after a real more-than-15-minute idle window is documented with timestamps/duration/HTTP behavior, or the exact gap and observed wake behavior are documented honestly with no invented value.
- [ ] README, deployment evidence and AI usage log agree on the live URL, observed outcomes and limitations; no fabricated or unverified completion claims exist.
- [ ] `docs/evidence/phase1-provisioning.md`, `docs/evidence/phase1-deployment.md` and `docs/evidence/phase1-landing.png` exist and pass the runnable Task 1, Task 2 and Task 3 verification commands.

## Success Criteria

- [ ] Both human checkpoints completed or returned blocked with sanitized reasons; no checkpoint bypassed.
- [ ] Runnable verification commands for Task 1 (provisioning record), Task 2 (live smoke/cold-start record plus PNG) and Task 3 (README/AI log/evidence consistency) pass with real output only after human-recorded evidence exists.
- [ ] No secrets, connection strings, raw pilot data or customer PII appear in README, AI log, evidence or screenshot.
- [ ] Phase remains pending independent `/verify 1` and user approval; no phase-complete status is claimed here.
