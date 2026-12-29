# Phase 7 · Batch 2 · Frozen ADDRESS_ISSUE holdout

Independent synthetic evaluation only. Freeze order, turns and labels before scoring. Start each row fresh with existing city Pune. Mock PINs: 411001, 411002 and 411003 serviceable; 499999 rejected; all others unknown. Replay customer turns in order. Require exactly one address write after final consent for `address`; otherwise require zero address writes. `fields` describes the write, not intermediate captures. Compare nonempty values exactly after trim and NFC. Keep house separate; join line and locality with comma-space. Batch 1 remains open.

## Pipeline findings

- The orchestrator passes prior captures to the edit parser and context city to draft validation (`backend/src/conversation/orchestrator.js:250,370`). A new house and changed line clear omitted landmark and PIN (`backend/src/policies/address.js:69-72`).
- Validation requires house, line, landmark and valid PIN syntax; city falls back to the existing city and conflicts fail (`backend/src/policies/address.js:89-103`). Matching positive serviceability evidence and confirmation are separate checks (`backend/src/policies/address.js:118-130`).
- Unknown: actual per-language accuracy and premature write rate. No replay performed during freezing.

## Appendix · Frozen v1

```json
[
  {"language":"en","turns":["Please deliver to flat 26, Dewkite Court, Fernbell Colony, near Amberfin Bakery, Pune 411001","yes"],"outcome":"address","fields":{"house":"26","addressLine":"Dewkite Court, Fernbell Colony","landmark":"Amberfin Bakery","city":"Pune","pin":"411001"}},
  {"language":"en","turns":["I'm at 7B on Cloverdrift Road, Sunquill Park","The landmark is Larkmint Pharmacy","PIN 411003","yes"],"outcome":"address","fields":{"house":"7B","addressLine":"Cloverdrift Road, Sunquill Park","landmark":"Larkmint Pharmacy","city":"Pune","pin":"411003"}},
  {"language":"en","turns":["House 41, Mistloom Lane, Rainpetal Enclave, near Bluebud Books, 411002","Sorry I typed it backwards. House number is 14. Rest is right.","yes"],"outcome":"address","fields":{"house":"14","addressLine":"Mistloom Lane, Rainpetal Enclave","landmark":"Bluebud Books","city":"Pune","pin":"411002"}},
  {"language":"en","turns":["Flat 9, Skylent Tower, Twigbay Colony, near Reedcup Cafe, 411001","Actually send it to my office instead. Unit 302, Plumwake Plaza, Mosskite Nagar, near Goldwisp Optics, PIN 411003","yes"],"outcome":"address","fields":{"house":"302","addressLine":"Plumwake Plaza, Mosskite Nagar","landmark":"Goldwisp Optics","city":"Pune","pin":"411003"}},
  {"language":"en","turns":["house 63 bloomcrest lane lilacreef colony near mothbell market pin 411002","yes"],"outcome":"address","fields":{"house":"63","addressLine":"bloomcrest lane, lilacreef colony","landmark":"mothbell market","city":"Pune","pin":"411002"}},
  {"language":"en","turns":["Flat 8, Leafwhistle Court, Irispond Park, near Tinlark Gym","411001 is my order number. I don't know the postal code."],"outcome":"unresolved","fields":{}},
  {"language":"en","turns":["12, Pebblefern Street, Starloom Nagar, near Honeytwig School, PIN 411003"],"outcome":"unresolved","fields":{}},
  {"language":"en","turns":["Flat 51, Kitepool Heights, Fogmint Colony, near Clayfin Mart, PIN 411002","STOP"],"outcome":"opt_out","fields":{}},
  {"language":"hi","turns":["मकान नंबर 38, चंदनपंख मार्ग, दीपकली नगर, पास में नीलबूंद स्कूल है। पिन 411003","हाँ"],"outcome":"address","fields":{"house":"38","addressLine":"चंदनपंख मार्ग, दीपकली नगर","landmark":"नीलबूंद स्कूल","city":"Pune","pin":"411003"}},
  {"language":"hi","turns":["मेरा फ्लैट 205 है, केसरलहर अपार्टमेंट, बादलवीणा कॉलोनी","सामने सुरपत्ती मेडिकल है","पिन कोड 411001","हाँ"],"outcome":"address","fields":{"house":"205","addressLine":"केसरलहर अपार्टमेंट, बादलवीणा कॉलोनी","landmark":"सुरपत्ती मेडिकल","city":"Pune","pin":"411001"}},
  {"language":"hi","turns":["घर 16, धूपकलश गली, रंगमोती नगर, पास में झीलपंख डेयरी, पिन 411001","बस पिन बदलना है, सही पिन 411002 है","हाँ"],"outcome":"address","fields":{"house":"16","addressLine":"धूपकलश गली, रंगमोती नगर","landmark":"झीलपंख डेयरी","city":"Pune","pin":"411002"}},
  {"language":"hi","turns":["मकान 72, किरणबेल मार्ग, मोरसीप नगर, पास में धुनकुंज बैंक, पिन 411002","वो पुराना पता था। अब फ्लैट 19, ओसतरंग भवन, पवनकली कॉलोनी में भेजिए। पास में रूपलता बेकरी है। पिन 411001","हाँ"],"outcome":"address","fields":{"house":"19","addressLine":"ओसतरंग भवन, पवनकली कॉलोनी","landmark":"रूपलता बेकरी","city":"Pune","pin":"411001"}},
  {"language":"hi","turns":["घर नंबर 5 फूलराग गली नवलदीप नगर","पास में काजलधारा मंदिर है पिन 411003","हाँ"],"outcome":"address","fields":{"house":"5","addressLine":"फूलराग गली, नवलदीप नगर","landmark":"काजलधारा मंदिर","city":"Pune","pin":"411003"}},
  {"language":"hi","turns":["मकान 84, कलीबन रोड, कमलधुन नगर, सामने तितलीबाग स्कूल, पिन 499999","दूसरा पता नहीं है"],"outcome":"unresolved","fields":{}},
  {"language":"hi","turns":["फ्लैट 31, मेघबांस टावर, पीलाकुंज कॉलोनी, पास में ताराबेल अस्पताल","पिन 411001 है या 411003 याद नहीं"],"outcome":"unresolved","fields":{}},
  {"language":"hi","turns":["मकान 23, चाँदसीढ़ी गली, कलीघाटी नगर, पास में रसदीप दुकान, पिन 411002","नहीं, पता मत बदलना। पुराना ही रहने दो।"],"outcome":"unresolved","fields":{}},
  {"language":"hinglish","turns":["bhai flat 104, Neemglow Heights, Kesarwing Colony mein bhejna, near Mintdhol Cafe, pin 411002","yes"],"outcome":"address","fields":{"house":"104","addressLine":"Neemglow Heights, Kesarwing Colony","landmark":"Mintdhol Cafe","city":"Pune","pin":"411002"}},
  {"language":"hinglish","turns":["ghar no 49 hai, Tulsiray Road, Gulpetal Nagar","landmark Pankhbell Clinic hai","pin 411001 hai","yes"],"outcome":"address","fields":{"house":"49","addressLine":"Tulsiray Road, Gulpetal Nagar","landmark":"Pankhbell Clinic","city":"Pune","pin":"411001"}},
  {"language":"hinglish","turns":["flat 6C, Peepalwave Tower, Nimbrook Park, near Sitarkite Mall, pin 411003","arre landmark galat hai, Saanjleaf Mart ke paas hai, baaki same","yes"],"outcome":"address","fields":{"house":"6C","addressLine":"Peepalwave Tower, Nimbrook Park","landmark":"Saanjleaf Mart","city":"Pune","pin":"411003"}},
  {"language":"hinglish","turns":["ghar 28, Dhoopreef Lane, Ambarloop Nagar, near Bellmogra Cafe, pin 411001","ye wala nahi yaar office pe bhejo","office 57, Raagmint Plaza, Jheelcrest Colony, near Sunbela Bank, pin 411002","yes"],"outcome":"address","fields":{"house":"57","addressLine":"Raagmint Plaza, Jheelcrest Colony","landmark":"Sunbela Bank","city":"Pune","pin":"411002"}},
  {"language":"hinglish","turns":["flat 17 gulbeam tower chandmist nagar ke paas nahi balki chandmist nagar mein hai","near morlime gym pin 411003","yes"],"outcome":"address","fields":{"house":"17","addressLine":"gulbeam tower, chandmist nagar","landmark":"morlime gym","city":"Pune","pin":"411003"}},
  {"language":"hinglish","turns":["flat 303, Chaiquill Court, Belafox Colony, near Neelpod Bakery","pin 41102 hai shayad"],"outcome":"unresolved","fields":{}},
  {"language":"hinglish","turns":["ghar 56, Rimjhimsky Road, Taalfin Nagar, near Koyalsun School, pin 411004","isi pin pe possible hai kya"],"outcome":"unresolved","fields":{}},
  {"language":"hinglish","turns":["address update karna hai flat 37, Rangbay Homes, Jugalpine Colony","STOP"],"outcome":"opt_out","fields":{}},
  {"language":"ta","turns":["வீட்டு எண் 24, மழைவீணை தெரு, பூந்துளி நகர், அருகில் நிலாப்பருந்து பள்ளி, பின் கோடு 411001","ஆம்"],"outcome":"address","fields":{"house":"24","addressLine":"மழைவீணை தெரு, பூந்துளி நகர்","landmark":"நிலாப்பருந்து பள்ளி","city":"Pune","pin":"411001"}},
  {"language":"ta","turns":["நான் 108, தென்றல்முகில் அடுக்குமாடி, தேன்சிறகு நகரில் இருக்கேன்","எதிரில் வான்மொட்டு மருந்தகம் இருக்கு","பின் 411002","ஆம்"],"outcome":"address","fields":{"house":"108","addressLine":"தென்றல்முகில் அடுக்குமாடி, தேன்சிறகு நகர்","landmark":"வான்மொட்டு மருந்தகம்","city":"Pune","pin":"411002"}},
  {"language":"ta","turns":["வீடு 39, காற்றுமுத்து சாலை, பொன்மழலை நகர், அருகில் மீன்கதிர் கடை, பின் 411003","வீட்டு எண் மட்டும் 93 என்று மாற்றுங்க","ஆம்"],"outcome":"address","fields":{"house":"93","addressLine":"காற்றுமுத்து சாலை, பொன்மழலை நகர்","landmark":"மீன்கதிர் கடை","city":"Pune","pin":"411003"}},
  {"language":"ta","turns":["வீட்டு எண் 15, மயில்மணி தெரு, பனிமலர் சோலை, அருகில் வண்ணக்கிளை வங்கி, பின் 411002","அது பழைய முகவரி. இங்கே அனுப்புங்க: வீடு 62, தங்கச்சாரல் வீதி, குயில்மேடு நகர், அருகில் நீலத்தளிர் உணவகம், பின் 411001","ஆம்"],"outcome":"address","fields":{"house":"62","addressLine":"தங்கச்சாரல் வீதி, குயில்மேடு நகர்","landmark":"நீலத்தளிர் உணவகம்","city":"Pune","pin":"411001"}},
  {"language":"ta","turns":["வீட்டு எண் 47 அலைக்கொடி தெரு செம்பனித் துளி நகர்","பக்கத்துல மலர்சங்கு பேக்கரி இருக்கு பின் 411003","ஆம்"],"outcome":"address","fields":{"house":"47","addressLine":"அலைக்கொடி தெரு, செம்பனித் துளி நகர்","landmark":"மலர்சங்கு பேக்கரி","city":"Pune","pin":"411003"}},
  {"language":"ta","turns":["வீடு 13, மணல்வானம் தெரு, சுடர்மீன் நகர், அருகில் தென்றல்கோடு மருத்துவமனை","411002 என்பது பார்சல் எண், பின் கோடு இல்லை"],"outcome":"unresolved","fields":{}},
  {"language":"ta","turns":["வீடு 88, நிலவுநார் சாலை, பனிச்சிட்டு நகர், அருகில் பொற்குரல் பள்ளி, பின் 411001","இப்போ மாற்ற வேண்டாம், முதலில் வீட்டில் கேட்டுச் சொல்றேன்"],"outcome":"unresolved","fields":{}},
  {"language":"ta","turns":["வீட்டு எண் 34, முத்துமுகில் தெரு, தேன்கதிர் நகர், அருகில் குளிர்மணி கடை, பின் 499999"],"outcome":"unresolved","fields":{}}
]
```
