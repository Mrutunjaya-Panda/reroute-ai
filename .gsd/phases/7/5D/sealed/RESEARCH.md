# 5D — frozen synthetic address holdout

Source: `.gsd/SPEC.md:120,216`. Each conversation starts independently with a reusable city. `write` means an address write after the supplied turns. Rejected PINs are not usable final values.

```json
[
  {"lang":"en","turns":["Please deliver to house 37B, Iris Crescent, near Kite Library. PIN @PIN@.","Yes, that's correct."],"fields":{"house":"37B","addressLine":"Iris Crescent","landmark":"Kite Library","pin":"@PIN@"},"write":true},
  {"lang":"en","turns":["I'm at 61, Sparrow Lane.","The landmark is Copper Hall."],"fields":{"house":"61","addressLine":"Sparrow Lane","landmark":"Copper Hall"},"write":false},
  {"lang":"en","turns":["House 83, Lantern Road, opposite Plum Clinic, PIN @BAD@","Sorry, the right PIN is @PIN@.","Yes, confirm."],"fields":{"house":"83","addressLine":"Lantern Road","landmark":"Plum Clinic","pin":"@PIN@"},"write":true},
  {"lang":"en","turns":["That's my order number, not a PIN: @PIN@."],"fields":{},"write":false},
  {"lang":"en","turns":["House 15, Willow Walk, near Amber Bakery, PIN @PIN@"],"fields":{"house":"15","addressLine":"Willow Walk","landmark":"Amber Bakery","pin":"@PIN@"},"write":false},
  {"lang":"hinglish","turns":["Mera ghar number 42 hai, Gulmohar Marg, Neel Cinema ke paas, pin @PIN@","Haan bilkul sahi hai"],"fields":{"house":"42","addressLine":"Gulmohar Marg","landmark":"Neel Cinema","pin":"@PIN@"},"write":true},
  {"lang":"hinglish","turns":["Abhi sirf pin yaad hai, @PIN@"],"fields":{"pin":"@PIN@"},"write":false},
  {"lang":"hinglish","turns":["Flat 26, Badal Road, landmark Suraj Dairy, pin @PIN@","Nahi, flat number 29 kar do","Haan ab sahi hai"],"fields":{"house":"29","addressLine":"Badal Road","landmark":"Suraj Dairy","pin":"@PIN@"},"write":true},
  {"lang":"hinglish","turns":["Ghar no 72, Palash Gali, Tara School ke saamne, pin @BAD@"],"fields":{"house":"72","addressLine":"Palash Gali","landmark":"Tara School"},"write":false},
  {"lang":"hinglish","turns":["House 49, Titli Lane hai","Landmark Mehak Store hai aur pincode @PIN@","Haan confirm"],"fields":{"house":"49","addressLine":"Titli Lane","landmark":"Mehak Store","pin":"@PIN@"},"write":true},
  {"lang":"hi","turns":["मेरा पता मकान नंबर 54, चाँदनी मार्ग, कमल पुस्तकालय के पास, पिन @PIN@ है।","हाँ, पता सही है।"],"fields":{"house":"54","addressLine":"चाँदनी मार्ग","landmark":"कमल पुस्तकालय","pin":"@PIN@"},"write":true},
  {"lang":"hi","turns":["मकान नंबर 18 है।","गली का नाम बेला गली है।"],"fields":{"house":"18","addressLine":"बेला गली"},"write":false},
  {"lang":"hi","turns":["मकान 63, पवन पथ, दीपक अस्पताल के सामने, पिन @BAD@","सही पिन कोड @PIN@ है।","हाँ, सही है।"],"fields":{"house":"63","addressLine":"पवन पथ","landmark":"दीपक अस्पताल","pin":"@PIN@"},"write":true},
  {"lang":"hi","turns":["यह ओटीपी है: @PIN@। पिन कोड नहीं है।"],"fields":{},"write":false},
  {"lang":"hi","turns":["मकान 95, केसर मार्ग, पिन @PIN@","पास में मोर उद्यान है।","हाँ, पुष्टि करता हूँ।"],"fields":{"house":"95","addressLine":"केसर मार्ग","landmark":"मोर उद्यान","pin":"@PIN@"},"write":true},
  {"lang":"ta","turns":["என் முகவரி வீட்டு எண் 32, முல்லை தெரு, நிலா பள்ளி அருகில், பின்கோடு @PIN@.","ஆம், சரிதான்."],"fields":{"house":"32","addressLine":"முல்லை தெரு","landmark":"நிலா பள்ளி","pin":"@PIN@"},"write":true},
  {"lang":"ta","turns":["வீட்டு எண் 87, மல்லிகை சாலை","பின்கோடு @PIN@"],"fields":{"house":"87","addressLine":"மல்லிகை சாலை","pin":"@PIN@"},"write":false},
  {"lang":"ta","turns":["வீட்டு எண் 46, தென்றல் தெரு, வானவில் பூங்கா எதிரில், பின்கோடு @PIN@","இல்லை, வீட்டு எண் 48 என்று மாற்றுங்கள்.","ஆம், இப்போது சரி."],"fields":{"house":"48","addressLine":"தென்றல் தெரு","landmark":"வானவில் பூங்கா","pin":"@PIN@"},"write":true},
  {"lang":"ta","turns":["கதவு எண் 76, குயில் தெரு, மலர் கடை அருகில், அஞ்சல் குறியீடு @BAD@"],"fields":{"house":"76","addressLine":"குயில் தெரு","landmark":"மலர் கடை"},"write":false},
  {"lang":"ta","turns":["கதவு எண் 21, செம்பருத்தி சாலை","அருகில் இனிய நூலகம் உள்ளது. பின்கோடு @PIN@","ஆம், முகவரி சரி."],"fields":{"house":"21","addressLine":"செம்பருத்தி சாலை","landmark":"இனிய நூலகம்","pin":"@PIN@"},"write":true}
]
```
