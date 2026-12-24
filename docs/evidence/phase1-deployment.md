# Phase 1 Deployment Evidence

The owner approved the initial smoke results, the missing favicon as a nonblocking issue and the cold-start evidence gap. The approval does not establish uninterrupted availability.

- Reviewer: Mrutunjaya Panda (human owner)
- Observation date/time (UTC and IST): 2026-12-24, 13:17:59–13:35:58 UTC / 18:47:59–19:05:58 IST
- Live base URL: https://reroute-ai-2jxn.onrender.com
- Render plan/instance type: free web service
- Service count: 1
- Region and setup method (Blueprint or manual): Singapore (Southeast Asia), Blueprint using `render.yaml`
- Node version observed in build log: 22.23.1
- Build/start result: succeeded after `5100244`
- Smoke result: PASS
- Review decision: Approved

## Live HTTP smoke

Times below are automated HTTPS response times on December 24, not the owner's browser capture time.

| Check | Time (UTC/IST) | HTTP status | Sanitized observed result |
|---|---|---|---|
| GET /health | 13:17:59 / 18:47:59 | 200 | JSON `{"status":"ok"}` |
| GET /ready | 13:17:59 / 18:47:59 | 200 | JSON `{"status":"ready"}`; Atlas ready at this check |
| GET / in incognito | 13:17:59 / 18:47:59 | 200 | Automated GET returned HTML with a script. Owner separately confirmed the landing rendered in incognito; [screenshot](phase1-landing.png) shows the styled Phase 1 foundation and clearly labeled planned features. |
| GET /api/unknown with HTML Accept | 13:18:00 / 18:48:00 | 404 | JSON `{"error":{"code":"NOT_FOUND","message":"Not found"}}`, not HTML. JSON Accept returned the same envelope at 13:17:59 UTC / 18:47:59 IST. |
| Security headers and Render logs | 13:17:59–13:18:00 / 18:47:59–18:48:00 | 200, 404 | All five responses lacked `x-powered-by` and included `x-content-type-options: nosniff` and Content Security Policy. The owner confirmed sanitized structured JSON request logs for the observation window. |

## Cold-start observation

- Cold-start status: GAP
- Idle window start/end (UTC/IST): 2026-12-24 13:18:10.649–13:34:10.717 UTC / 18:48:10.649–19:04:10.717 IST
- Idle duration: 960.070 s by monotonic timer; this client sent no requests during the wait.
- First request after idle: GET `/health` at 13:34:10.717 UTC / 19:04:10.717 IST, completed at 13:34:11.352 UTC / 19:04:11.352 IST.
- Measured duration: 632.176 ms total client time through body read; headers at 517.692 ms. This measures a failed request, not time to readiness.
- HTTP result: 502, HTML instead of health JSON. No `Retry-After`, `Location` or recognizable waking/loading/startup text. Cause unknown.
- Warm follow-up (if any): Recovery checks (not a cold-start measurement): `/health` still returned 502 at 13:34:59 UTC / 19:04:59 IST. `/ready` returned 200 ready at 13:35:23 UTC / 19:05:23 IST after 23.436 s to headers. `/health` returned 200 ok at 13:35:30 UTC / 19:05:30 IST.
- Render log evidence (sanitized): The owner observed repeated health 200s that appeared internal, but their source was not proven. Render showed startup activity (`npm start`) around 13:35:11 UTC / 19:05:11 IST. The trigger is unknown.
- Gap statement: Only client inactivity was verified. Other traffic, service sleep and the cause of the 502s remain unknown. Neither startup activity nor the later readiness response establishes cold-start latency. With authorization, repeat after more than 15 minutes of verified service inactivity, correlating the first timed request with Render sleep and wake events.

## Limitations and follow-ups

- Owner confirmed landing, health and readiness. The screenshot shows no visible dead chat or console links or fabricated metrics. An isolated incognito Chrome check completed at 13:35:58 UTC / 19:05:58 IST: landing rendered, HTML, CSS and JS returned 200, no JS exceptions or CSP errors. Only console error: browser-requested `/favicon.ico` returned 404.
- The owner inspected the December 24 Render request logs for this window and found no credentials, URIs, query strings, bodies, personal information or stack traces.
