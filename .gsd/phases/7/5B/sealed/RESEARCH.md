# 5B — independent holdout, frozen before scoring

Aggregate disclosure only. Separate from diagnostic probes. Use `backend/test/support/addressHarness7.js:4-24,35-64` unchanged; house numbers are strings. Non-address controls require no write. Explicit postal claims remain draft facts, not serviceability evidence.

```json
[
  {"language":"en","turns":["Please send it to 38 Cedar Lane; opposite Kite Library. Pune 411002","yes"],"fields":{"house":"38","addressLine":"Cedar Lane","landmark":"Kite Library","city":"Pune","pin":"411002"},"outcome":"address"},
  {"language":"en","turns":["House #94 | Maple Street | landmark: Copper Clinic","postal code 411 003","yes"],"fields":{"house":"94","addressLine":"Maple Street","landmark":"Copper Clinic","city":"Pune","pin":"411003"},"outcome":"address"},
  {"language":"en","turns":["Landmark: Amber Hall; PIN: 411001"],"fields":{"landmark":"Amber Hall","pin":"411001"},"outcome":"hold"},
  {"language":"en","turns":["19 Flint Lane, near Ivy Hospital, city Pune, PIN 499999","yes"],"fields":{"house":"19","addressLine":"Flint Lane","landmark":"Ivy Hospital","city":"Pune","pin":"499999"},"outcome":"hold"},
  {"language":"en","turns":["Is 411001 or 411002 the right PIN?"],"fields":{},"outcome":"hold"},
  {"language":"hinglish","turns":["Mera naya pata: flat 62, Lotus Road; Sona School ke saamne, PIN 411003","haan"],"fields":{"house":"62","addressLine":"Lotus Road","landmark":"Sona School","city":"Pune","pin":"411003"},"outcome":"address"},
  {"language":"hinglish","turns":["Ghar 84, Neel Lane, Pune, pin 411001","Bela Park ke paas","yes"],"fields":{"house":"84","addressLine":"Neel Lane","landmark":"Bela Park","city":"Pune","pin":"411001"},"outcome":"address"},
  {"language":"hinglish","turns":["Mera pata: 54, Ratan Road; Nadi Bank ke paas"],"fields":{"house":"54","addressLine":"Ratan Road","landmark":"Nadi Bank"},"outcome":"hold"},
  {"language":"hinglish","turns":["Ghar 27, Uday Street, Tara Clinic ke paas, city Pune, PIN 418800"],"fields":{"house":"27","addressLine":"Uday Street","landmark":"Tara Clinic","city":"Pune","pin":"418800"},"outcome":"hold"},
  {"language":"hinglish","turns":["OTP hai 411002, pin nahi"],"fields":{},"outcome":"hold"},
  {"language":"hi","turns":["मेरा पता: मकान ३६। कुसुम रोड। नील मंदिर के पास। पिन ४११००२","हाँ"],"fields":{"house":"36","addressLine":"कुसुम रोड","landmark":"नील मंदिर","city":"Pune","pin":"411002"},"outcome":"address"},
  {"language":"hi","turns":["मकान 82, किरण मार्ग, चाँद स्कूल के सामने","पिन: 411-001","हाँ"],"fields":{"house":"82","addressLine":"किरण मार्ग","landmark":"चाँद स्कूल","city":"Pune","pin":"411001"},"outcome":"address"},
  {"language":"hi","turns":["पिन ४११००३; लैंडमार्क: सूरज अस्पताल"],"fields":{"pin":"411003","landmark":"सूरज अस्पताल"},"outcome":"hold"},
  {"language":"hi","turns":["मकान 16, अमर रोड, मोती बैंक के पास, पिन 411001 या 411003"],"fields":{"house":"16","addressLine":"अमर रोड","landmark":"मोती बैंक"},"outcome":"hold"},
  {"language":"hi","turns":["पता मत बदलना"],"fields":{},"outcome":"hold"},
  {"language":"ta","turns":["என் முகவரி: வீடு ௫௧, வெற்றி தெரு; மதி பள்ளி அருகில்; பின் ௪௧௧௦௦௩","ஆம்"],"fields":{"house":"51","addressLine":"வெற்றி தெரு","landmark":"மதி பள்ளி","city":"Pune","pin":"411003"},"outcome":"address"},
  {"language":"ta","turns":["வீடு 69\nஅருவி தெரு\nநிலா வங்கி எதிரே","பின்: 411002","ஆம்"],"fields":{"house":"69","addressLine":"அருவி தெரு","landmark":"நிலா வங்கி","city":"Pune","pin":"411002"},"outcome":"address"},
  {"language":"ta","turns":["வீடு 47 | கனி தெரு | பின் 411001"],"fields":{"house":"47","addressLine":"கனி தெரு","pin":"411001"},"outcome":"hold"},
  {"language":"ta","turns":["வீடு 58, அன்பு தெரு, தேன் கோவில் அருகில், பின் 411002"],"fields":{"house":"58","addressLine":"அன்பு தெரு","landmark":"தேன் கோவில்","city":"Pune","pin":"411002"},"outcome":"hold"},
  {"language":"ta","turns":["ஓடிபி: 411003"],"fields":{},"outcome":"hold"}
]
```
