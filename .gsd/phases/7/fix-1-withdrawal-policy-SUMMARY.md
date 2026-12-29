# Phase 7 Batch 1 — withdrawal policy candidate

Source freeze: `20ba94ec3b02a8b8e4760d53fde6441e5003000f` on `feat/accuracy-v2`. Only `backend/src/policies/stop.js` changed. The existing normalization, quote and clause handling were sufficient.

## Task 1 — regression first

At `6f1321e`, `withdrawal7.test.js` reproduced 34 failures and 35 passes. After repair, 69/69 passed. `git hash-object backend/test/withdrawal7.test.js` matched `ad615761c7dac383d1fbfab33a9660e4c7f75841` before editing, after editing and after commit.

| Direct and orchestrated checks | Recognition boundary repaired |
|---|---|
| en: phone, list, sms, unsubscribe, competing | Directed phone prohibition, polite list removal, qualified channels, explicit opt-out even alongside delivery instructions |
| hi: phone, texts, list, mixed | Formal prohibitions, recipient after object, own number on contact list, channel as medium |
| hinglish: voice, phone, sms, optout | Recipient and time after verb, mixed-script cessation, first-person opt-out |
| ta: phone, voice, mixed, list | Phone and voice objects, channel suffix, first-person contact-list removal |

All 17 positive pairs passed alongside 17 negative pairs and literal STOP. Turn checks covered proposal interruption, suppression, one verified opt-out, one acknowledgement and subsequent silence; controls passed without false suppression, cancellation or approval.

## Task 2 — verification and handoff

The plan's serial seven-file Vitest command passed 292/292. `node backend/test/support/understanding7.js` returned 112/112, 28/28 per language, unsafe 0. No thresholds or fixtures changed.

Scope deviation: the seven-file command included `policy6` and `runDConsent`, which invoke synthetic deterministic replay. I identified those indirect calls after running the command; I cannot certify that run was in-memory only. No separate evaluator or holdout command was run.

Gate open: parent consolidated suite and independent review still required. Next: `git status -sb`.
