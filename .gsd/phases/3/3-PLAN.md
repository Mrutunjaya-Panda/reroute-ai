---
phase: 3
plan: 3
wave: 1
depends_on: []
gap_closure: false
autonomous: true
user_setup: []
files_modified: [backend/src/conversation/language.js, backend/src/conversation/templates.js, backend/test/conversation-language.test.js, backend/test/conversation-templates.test.js]
must_haves:
  truths:
    - English, Hinglish, Devanagari Hindi and native Tamil are supported deterministically; missing/unknown preference yields a neutral language choice and mixed/switch input updates language safely.
    - Every one of the five NDR reasons has reason-specific greetings and safe policy/confirmation/error/exit templates in all four languages.
    - Native Hindi and Tamil templates use real Unicode scripts, not transliteration-only, and no template promises refunds, discounts or free delivery.
  artifacts: [backend/src/conversation/language.js, backend/src/conversation/templates.js, backend/test/conversation-language.test.js, backend/test/conversation-templates.test.js]
  key_links:
    - orchestrator imports language selection and template rendering; brand/tone support later wraps the same template keys without disabling safety messages.
    - template rendering accepts only named safe placeholders and rejects unknown keys or sensitive values before output.
---
# Plan 3.3: Multilingual language policy and reviewed templates
## Objective
REQ-CONV-02, REQ-CONV-04, REQ-BON-02, REQ-SAFE-03. Establish deterministic four-language selection and a complete safe template catalog so the engine renders native-script responses rather than model-authored prose.
## Context
.gsd/SPEC.md §7.3, §7.5, §9.4; .gsd/DECISIONS.md D-002, D-011; .gsd/REQUIREMENTS.md REQ-CONV-02/04, REQ-BON-02; backend/src/conversation/ (new); backend/test/. Templates are authored synthetic text only; no pilot utterances are copied.
## Tasks
<task type="auto">
<name>Implement deterministic language normalization, detection and switching</name>
<files>backend/src/conversation/language.js, backend/test/conversation-language.test.js</files>
<action>Export SUPPORTED_LANGUAGES ['en','hinglish','hi','ta'] and pure helpers: normalizePreferredLanguage (aliases/empty/unknown→null), needsLanguageChoice, detectScript (Devanagari/Tamil/Latin Unicode ranges), detectLanguageHint for clear deterministic replies, selectInitialLanguage({preferred, text}), and switchLanguage({current, text, explicit}). Hinglish remains Latin-script code 'hinglish'; Hindi uses Devanagari; Tamil uses Tamil script. Missing/unknown preference returns requiresChoice true with neutral selection; mixed-language input may return mixed/current language without inventing a preference; explicit language names or script evidence may switch language. No AI or provider calls.
Steps: 1. Add normalization/script helpers. 2. Add initial/switch rules. 3. Test all four languages, missing/unknown, mixed, explicit switches and native-script detection.
AVOID: treating transliterated Latin Hindi/Tamil as native-script Hindi/Tamil or guessing a language from PII because native-script and privacy requirements are explicit.
USE: Unicode range and deterministic keyword checks because these routes must work offline and be testable with a provider spy.</action>
<verify>npm test -w backend -- conversation-language.test.js</verify>
<done>Language tests pass for four languages, missing/unknown choice, mixed input, switching and native Unicode detection.</done>
</task>
<task type="auto">
<name>Author complete safe template catalog in four languages</name>
<files>backend/src/conversation/templates.js, backend/test/conversation-templates.test.js</files>
<action>Create a frozen template catalog keyed by message purpose: reason greetings for CUSTOMER_NOT_REACHABLE, ADDRESS_ISSUE, FUTURE_DELIVERY_REQUESTED, CUSTOMER_REFUSED and COD_NOT_READY; language choice; capture/re-ask; invalid input; confirmation summary/repeat; correction acknowledged; pending/verified/failed/uncertain; safe exit; reminder; handoff; STOP acknowledgement and silence-safe fallback; abuse exit; off-topic redirect; clarification/fallback. Provide every key in en, hinglish, hi (Devanagari) and ta (native Tamil), with named placeholders only (for example {date}, {slot}, {city}, {reason}, {time}). Render by replacing known placeholders and rejecting unknown placeholders or non-scalar values; never interpolate raw customer text, AWB, PIN, phone or names. Keep STOP/safety fallback templates fixed and safe. Tests assert all 5×4reason greetings, key coverage, deterministic output, native Hindi/Tamil script codepoint presence and non-transliteration, no banned promise phrases, placeholder rejection and UTF-8 round-trip.
Steps: 1. Define reason and flow catalogs. 2. Add strict renderer. 3. Add coverage/script/safety tests.
AVOID: English fallback only, missing keys or unescaped string concatenation because accept criteria require every language/script and safe rendering.
USE: small reviewed strings with named placeholders because templates are backend-owned and must pass manual transcript review.</action>
<verify>npm test -w backend -- conversation-templates.test.js</verify>
<done>Template tests pass: complete four-language catalog, native scripts, safe placeholders and zero prohibited-promise phrases.</done>
</task>
## Must-Haves
- [ ] AC2: missing language, mixed language and language-switch behavior are deterministic and tested.
- [ ] AC2/AC13: native Hindi/Tamil templates render in proper Unicode scripts and remain safe under brand tone changes.
## Success Criteria
- [ ] Language and template suites pass; no raw pilot text or PII appears in source/tests.
