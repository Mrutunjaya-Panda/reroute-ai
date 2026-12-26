# Phase 4 Browser Evidence

- **Recorded:** 2026-12-25 (IST), Node.js v22.23.1.
- **Command:** `node node_modules/@playwright/test/cli.js test` (Playwright 1.61.1, installed Chrome, 1 worker, production build reused).
- **Result:** **13/13 passed (1.2 m)**, no skips.
- **Harness:** Playwright `globalSetup` (`e2e/server.js`) forks a loopback-only server on `http://127.0.0.1:42619`, uses the disposable `rerouteTest` replica set and injected synthetic transports, blocks external requests (`localOnly`), and resets synthetic state before each test via loopback-only `POST /fixture/reset`. The reset route is absent from production `createApp`.

## Test results

| Test | Time | Key observed behavior |
|---|---:|---|
| `accessibility.spec.js` — keyboard, reduced motion and reporting 360 | 1.7 s | Keyboard navigation, reduced-motion, focus restoration over polling, 360 layout fit, Metrics/Evaluation render; screenshots `choices.png`, `Metrics.png`, `Evaluation.png` |
| `accessibility.spec.js` — keyboard, reduced motion and reporting 1440 | 1.1 s | Same at 1440; screenshots `choices.png`, `Metrics.png`, `Evaluation.png` |
| `chat.spec.js` — native turns, keyboard, offline draft, restart and STOP | 4.2 s | Incognito `/chat`, Hindi/Tamil native turns, offline draft preserved across reload, restart and STOP; screenshots `hi.png`, `ta.png` |
| `console.spec.js` — two tabs: real scoped takeover, one reply and customer continuation | 10.3 s | Second `/ops` tab signed in, real takeover, single reply, customer continuation; screenshots `before.png`, `after.png`, `handoff.png` |
| `cost.spec.js` — empty window never claims free recovery | 647 ms | Empty window cost/recovery shown as unavailable, not zero |
| `isolation.spec.js` — cross-context denial and in-memory disclosure controls | 1.4 s | Positive control detected; API response bodies scanned in route before fulfill; console/URL/DOM/storage/cookies/cache checked; zero leaks; signed-out reload clears workspace |
| `judge.spec.js` — incognito five reasons, edit and confirm once against injected carrier | 2.4 s | Five-reason selector and one-confirmation flow through injected carrier |
| `landing.spec.js` — landing, keyboard and deep links 360 | 620 ms | Landing and both entry links work at 360; screenshot `landing.png` |
| `landing.spec.js` — landing, keyboard and deep links 1440 | 636 ms | Same at 1440; screenshot `landing.png` |
| `report.spec.js` — protected measured evaluation, narrow layout | 585 ms | `/api/ops/evaluation` protected and report renders on narrow layout |
| `session.spec.js` — gate rejects bad sign-in and clears the workspace after logout | 847 ms | Bad login rejected; logout clears protected view |
| `session.spec.js` — session loss clears console on focus | 539 ms | Focus-triggered session loss returns to sign-in |
| `takeover.spec.js` — timed polling, focus and overdue worker after manual takeover | 38.7 s | Active refresh 3000 ms samples: 2428, 2400, 2387 ms; queue refresh 8592 ms; metrics refresh 8745 ms; no extra messages after ticks; screenshots `ops-before-{360,1440}.png`, `ops-after-{360,1440}.png`, `chat-before-{360,1440}.png`, `chat-after-{360,1440}.png` |

## Sanitized screenshots

All 21 PNGs were freshly captured under gitignored `.local-verification/screenshots/playwright/` (not committed; synthetic data only):

- `accessibility-keyboard-reduced-motion-and-reporting-{360,1440}/`: `choices.png`, `Metrics.png`, `Evaluation.png` (6)
- `landing-landing-keyboard-and-deep-links-{360,1440}/landing.png` (2)
- `chat-native-turns-keyboard-offline-draft-restart-and-STOP/`: `hi.png`, `ta.png` (2)
- `console-two-tabs-real-scop-30c8e-y-and-customer-continuation/`: `before.png`, `after.png`, `handoff.png` (3)
- `takeover-timed-polling-foc-32a04-orker-after-manual-takeover/`: `ops-before-{360,1440}.png`, `ops-after-{360,1440}.png`, `chat-before-{360,1440}.png`, `chat-after-{360,1440}.png` (8)

## Visual review and observations

Representative current captures were inspected directly: landing at 360, Hindi chat (`hi.png`), `/ops` takeover at 1440 (`ops-after-1440.png`) and mobile Metrics at 360. They showed clear hierarchy, readable typography, no visible clipping or horizontal overflow, truthful synthetic/demo labels, distinct customer/operator bubbles, and no sensitive values or credentials. Automated assertions cover layout fit, keyboard flow, reduced motion, focus, labels and DOM storage checks for every test above; the remaining captures were not all manually inspected in this final batch.

## Limitations

- These are aligned local samples, not worst-case live latency. The timed polling values are from the loopback harness.
- Live HTTPS proxy cookie flags, real browser/flaky network behavior and the owner-only live sandbox smoke remain **pending**; see [owner gate](phase4-owner.md).
- `/fixture/reset` is strictly a loopback test-harness convenience; no production route was added or weakened.
