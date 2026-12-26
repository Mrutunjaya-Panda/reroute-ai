# Phase 5 bonus evidence — synthetic, offline

## B2: PIN correction

[PIN tests](../../backend/test/bonus-pin.test.js) and [address policy tests](../../backend/test/policy-address.test.js) cover serviceability. The [360px browser test](../../e2e/bonus.spec.js) observed zero writes after rejection and after correction before confirmation, then one write and verified carrier read-back after Yes using the loopback carrier fixture.

**PENDING — owner Run A:** Check `GET /v1/pincodes/{pincode}` for the approved samples in the existing authorized sandbox, read-only. Record only serviceability outcomes. No address writes or new tenants.

## B3: language coverage

[Template tests](../../backend/test/bonus-scripts.test.js) check every key in en, hinglish, hi and ta for resolved placeholders, sensitive markers and expected scripts. [Phase 4 browser evidence](phase4-browser.md) records representative `hi.png` and `ta.png` captures, not full visual approval.

**PENDING — owner Run A manual visual review:** Repeat in en, hinglish, hi and ta with synthetic examples only:

- [ ] Check greeting and policy rejection for readable glyphs and wrapping.
- [ ] Check confirmation summary and repeat prompt for legibility and correct substitutions.
- [ ] Check error, safe exit and STOP messages for missing glyphs, clipping and overflow.
