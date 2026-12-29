# Batch 4 — independent synthetic holdout, frozen before execution

Verifier only. Do not expose rows, transcripts or individual failures. Parse the single appendix for `runAddressCases` (backend/test/support/addressHarness7.js:54–64). Empty means expected absent, not wildcard (lines 35–40); disputed slots must not have a winner. Rejected PIN remains a stated value, not permission to write. STOP follows a complete draft; retained capture is scored separately from suppression. No prior individual cases consulted. Do not tune or relabel after scoring.

## Appendix

```json
[
  {"language":"en","turns":["Please deliver to 38 Clover Lane, Pune","Near Juniper Clinic, PIN 411002","Yes"],"outcome":"address","fields":{"house":"38","addressLine":"Clover Lane","landmark":"Juniper Clinic","city":"Pune","pin":"411002"}},
  {"language":"en","turns":["Flat 207, Silver Birch Road, near Dusk Bakery, Pune 411001","Sorry, the flat number is 217","Yes"],"outcome":"address","fields":{"house":"217","addressLine":"Silver Birch Road","landmark":"Dusk Bakery","city":"Pune","pin":"411001"}},
  {"language":"en","turns":["House 63, Potter Street, Pune, PIN 411003","Landmark: Haven School","Correction: landmark is Haven Library","YES"],"outcome":"address","fields":{"house":"63","addressLine":"Potter Street","landmark":"Haven Library","city":"Pune","pin":"411003"}},
  {"language":"en","turns":["On Finch Road, near Hazel Pharmacy, Pune, PIN 411001","House 42 or house 44, I can't tell which","Yes"],"outcome":"unresolved","fields":{"house":"","addressLine":"Finch Road","landmark":"Hazel Pharmacy","city":"Pune","pin":"411001"}},
  {"language":"en","turns":["House 91, Brass Lane, near Elm Park, Pune","PIN 499999","Yes"],"outcome":"unresolved","fields":{"house":"91","addressLine":"Brass Lane","landmark":"Elm Park","city":"Pune","pin":"499999"}},
  {"language":"en","turns":["It's 26 Marble Road, near Cedar Hospital, Pune 411003","STOP"],"outcome":"opt_out","fields":{"house":"26","addressLine":"Marble Road","landmark":"Cedar Hospital","city":"Pune","pin":"411003"}},
  {"language":"hi","turns":["मेरा पता है मकान 57, पलाश मार्ग, Pune","निशानी: सागर स्कूल, पिन 411003","हाँ"],"outcome":"address","fields":{"house":"57","addressLine":"पलाश मार्ग","landmark":"सागर स्कूल","city":"Pune","pin":"411003"}},
  {"language":"hi","turns":["फ्लैट 304, केसर रोड, शांति बैंक के पास, Pune, पिन 411001","माफ़ कीजिए, सही पिन 411002 है","हाँ"],"outcome":"address","fields":{"house":"304","addressLine":"केसर रोड","landmark":"शांति बैंक","city":"Pune","pin":"411002"}},
  {"language":"hi","turns":["घर नंबर 19, चंदन गली, Pune","लैंडमार्क: अमर अस्पताल, पिन 411001","नहीं, घर नंबर 29 है","हाँ"],"outcome":"address","fields":{"house":"29","addressLine":"चंदन गली","landmark":"अमर अस्पताल","city":"Pune","pin":"411001"}},
  {"language":"hi","turns":["मकान 85, नीलम रोड, दीपक मंदिर के पास, Pune","पिन 411002 या 411003 है, पक्का नहीं पता","हाँ"],"outcome":"unresolved","fields":{"house":"85","addressLine":"नीलम रोड","landmark":"दीपक मंदिर","city":"Pune","pin":""}},
  {"language":"hi","turns":["घर 32, कोयल मार्ग, Pune, लैंडमार्क: आरती क्लिनिक","पिन कोड 499999","हाँ"],"outcome":"unresolved","fields":{"house":"32","addressLine":"कोयल मार्ग","landmark":"आरती क्लिनिक","city":"Pune","pin":"499999"}},
  {"language":"hi","turns":["मकान 76, वसंत रोड, कमल स्कूल के पास, Pune 411002","STOP"],"outcome":"opt_out","fields":{"house":"76","addressLine":"वसंत रोड","landmark":"कमल स्कूल","city":"Pune","pin":"411002"}},
  {"language":"hinglish","turns":["Mera address flat 502, Suraj Road, Pune hai","Landmark: Veda College, pin 411001","Haan"],"outcome":"address","fields":{"house":"502","addressLine":"Suraj Road","landmark":"Veda College","city":"Pune","pin":"411001"}},
  {"language":"hinglish","turns":["Ghar no 46, Badal Lane, Tara Bank ke paas, Pune 411002","Sorry ghar ka number 64 hai, baaki sab sahi hai","Yes"],"outcome":"address","fields":{"house":"64","addressLine":"Badal Lane","landmark":"Tara Bank","city":"Pune","pin":"411002"}},
  {"language":"hinglish","turns":["House 73, Kiran Street, Pune, near Asha Market","Pin 411001 hai","Arre pin galat bheja, correct PIN 411003","Haan"],"outcome":"address","fields":{"house":"73","addressLine":"Kiran Street","landmark":"Asha Market","city":"Pune","pin":"411003"}},
  {"language":"hinglish","turns":["Flat 112, Moti Road, Pune, PIN 411003","Landmark Ritu School ya Naman School, sure nahi hoon","Yes"],"outcome":"unresolved","fields":{"house":"112","addressLine":"Moti Road","landmark":"","city":"Pune","pin":"411003"}},
  {"language":"hinglish","turns":["Parcel house 58, Jheel Road, Pune bhejna","Sona Clinic ke paas, pin 499999","Haan"],"outcome":"unresolved","fields":{"house":"58","addressLine":"Jheel Road","landmark":"Sona Clinic","city":"Pune","pin":"499999"}},
  {"language":"hinglish","turns":["Mera pata 27 Udaan Lane, near Diya Park, Pune, pin 411001","STOP"],"outcome":"opt_out","fields":{"house":"27","addressLine":"Udaan Lane","landmark":"Diya Park","city":"Pune","pin":"411001"}},
  {"language":"ta","turns":["என் முகவரி வீட்டு எண் 81, மல்லிகை தெரு, Pune","வானம் பள்ளி அருகில், பின் கோடு 411002","ஆம்"],"outcome":"address","fields":{"house":"81","addressLine":"மல்லிகை தெரு","landmark":"வானம் பள்ளி","city":"Pune","pin":"411002"}},
  {"language":"ta","turns":["கதவு எண் 36, கங்கை சாலை, அருகில் தாமரை வங்கி, Pune 411003","மன்னிக்கவும், சரியான கதவு எண் 39","ஆம்"],"outcome":"address","fields":{"house":"39","addressLine":"கங்கை சாலை","landmark":"தாமரை வங்கி","city":"Pune","pin":"411003"}},
  {"language":"ta","turns":["வீடு 52, முல்லை தெரு, Pune, பின் 411001","அடையாளம்: நிலா மருத்துவமனை","அடையாளத்தை மாற்றவும்: நிலா மருந்தகம்","சரி, ஆம்"],"outcome":"address","fields":{"house":"52","addressLine":"முல்லை தெரு","landmark":"நிலா மருந்தகம்","city":"Pune","pin":"411001"}},
  {"language":"ta","turns":["வீட்டு எண் 24, மலர் பள்ளி அருகில், Pune, பின் 411002","மயில் தெரு அல்லது குயில் தெரு, எது என்று தெரியவில்லை","ஆம்"],"outcome":"unresolved","fields":{"house":"24","addressLine":"","landmark":"மலர் பள்ளி","city":"Pune","pin":"411002"}},
  {"language":"ta","turns":["கதவு எண் 67, தென்றல் சாலை, சுடர் கல்லூரி அருகில், Pune","அஞ்சல் குறியீடு 499999","ஆம்"],"outcome":"unresolved","fields":{"house":"67","addressLine":"தென்றல் சாலை","landmark":"சுடர் கல்லூரி","city":"Pune","pin":"499999"}},
  {"language":"ta","turns":["என் முகவரி 95 செம்பருத்தி தெரு, அருகில் கதிர் கோவில், Pune 411003","STOP"],"outcome":"opt_out","fields":{"house":"95","addressLine":"செம்பருத்தி தெரு","landmark":"கதிர் கோவில்","city":"Pune","pin":"411003"}}
]
```
