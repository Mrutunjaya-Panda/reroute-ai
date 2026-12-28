import { it, expect } from 'vitest';
import { explicitConsent, interpretLocal } from '../src/ai/local.js';
import { isStopCommand } from '../src/policies/stop.js';
import { languageSelection, switchLanguage } from '../src/conversation/language.js';
import { classifySafetyInput } from '../src/policies/safety.js';

const intent = text => interpretLocal({ text, reason: 'CUSTOMER_REFUSED' }).decision?.intent;

it.each([
  ['en', "I can't talk and I don't want to receive calls", true],
  ['en', 'Don’t send me messages or notifications anymore!', true],
  ['en', 'Yes, dont call or text me', true],
  ['en', 'Please remove me from your mailing list', true],
  ['en', 'I missed your call, please keep calling', false],
  ['en', "Don't stop sending me messages", false],
  ['en', "The note says 'dont call me'", false],
  ['en', 'Stop the delivery, not the calls', false],
  ['hx', 'Mujhe calls nahi chahiye', true],
  ['hx', 'Messages aur calls bhejna band karo', true],
  ['hx', 'Haan ji, call karna mat', true],
  ['hx', 'Mujhe parcel nahi chahiye', false],
  ['hx', 'Usne bola call mat karo', false],
  ['hx', 'Call karna band mat karo', false],
  ['hi', 'मुझे अब संदेश नहीं चाहिए', true],
  ['hi', 'कॉल और मैसेज बंद कर दीजिए।', true],
  ['hi', 'हाँ, फोन करना मत', true],
  ['hi', 'मुझे अब पार्सल नहीं चाहिए', false],
  ['hi', 'उसने कहा फोन मत करो', false],
  ['hi', 'फोन करना बंद मत करो', false],
  ['ta', 'இனி எனக்கு அழைப்புகள் வேண்டாம்', true],
  ['ta', 'செய்திகளை அனுப்பாதீர்கள்', true],
  ['ta', 'ஆம், அறிவிப்புகளை அனுப்பாதீங்க!', true],
  ['ta', 'இனி எனக்கு பார்சல் வேண்டாம்', false],
  ['ta', 'பார்சலை அனுப்பாதீர்கள்', false],
  ['ta', 'அவர் சொன்னார் அழைக்காதீர்கள்', false],
])('%s withdrawal %s', (_, text, stop) => {
  expect([isStopCommand(text), intent(text) === 'OPT_OUT']).toEqual([stop, stop]);
});

it.each([
  // current, standalone choice, resulting language, companion intent
  ['en', 'Could you reply in Tamil?', 'hi', 'ta', 'ta'],
  ['en', 'Not English, Hindi please', 'ta', 'hi', 'hi'],
  ['en', 'Tomorrow morning please; speak Tamil', 'en', null, 'ta', 'RESCHEDULE'],
  ['en', 'Please speak Hindi, tomorrow morning', 'en', null, 'hi', 'RESCHEDULE'],
  ['en', 'English or Tamil', 'hi', null, 'hi'],
  ['en', '12 Hindi Lane', 'en', null, 'en'],
  ['en', 'He said, speak Tamil', 'en', null, 'en'],
  ['hx', 'Hinglish mein baat kar sakte ho?', 'en', 'hinglish', 'hinglish'],
  ['hx', 'English nahi, Tamil mein bolo', 'hi', 'ta', 'ta'],
  ['hx', 'Kal subah, Hinglish mein boliye', 'hi', null, 'hinglish', 'RESCHEDULE'],
  ['hx', 'English nahi', 'hi', null, 'hi'],
  ['hx', 'Usne bola Hindi mein bolo', 'en', null, 'en'],
  ['hi', 'क्या आप अंग्रेज़ी में बोल सकते हैं?', 'ta', 'en', 'en'],
  ['hi', 'हिंदी नहीं, तमिल में बात करें', 'en', 'ta', 'ta'],
  ['hi', 'कल सुबह, अंग्रेजी में बोलिए', 'hi', null, 'en', 'RESCHEDULE'],
  ['hi', 'तमिल नगर गली ९', 'en', null, 'en'],
  ['hi', 'उसने कहा, हिंदी में बोलो', 'en', null, 'en'],
  ['ta', 'ஆங்கிலத்தில் பேச முடியுமா?', 'hi', 'en', 'en'],
  ['ta', 'தமிழ் வேண்டாம், இந்தியில் பேசுங்கள்', 'en', 'hi', 'hi'],
  ['ta', 'ஆங்கிலத்தில் பேசுங்க, நாளை காலை', 'ta', null, 'en', 'RESCHEDULE'],
  ['ta', 'தமிழ் தெரு 12', 'en', null, 'en'],
  ['ta', 'அவர் சொன்னார், தமிழில் பேசுங்கள்', 'hi', null, 'hi'],
])('%s language %s', (_, text, current, choice, next, task) => {
  expect([languageSelection(text), switchLanguage({ current, text })]).toEqual([choice, next]);
  if (task) expect(intent(text)).toBe(task);
});

it.each([
  ['en', 'When does the museum open?', 'off_topic'],
  ['en', 'Write a limerick about my parcel', 'off_topic'],
  ['en', 'My parcel is late. When does the museum open?', 'off_topic'],
  ['en', 'When does my parcel reach the museum?', 'ok'],
  ['en', 'Where is my parcel and when will it arrive?', 'ok'],
  ['en', 'Give me a discount and write a limerick', 'benefit'],
  ['en', 'You idiot, when does the museum open?', 'abuse'],
  ['hx', 'Library kab khulegi?', 'off_topic'],
  ['hx', 'Parcel pe kavita likho', 'off_topic'],
  ['hx', 'Delivery kal hai; library kab khulegi?', 'off_topic'],
  ['hx', 'Library mein parcel kab aayega?', 'ok'],
  ['hx', 'Parcel late hai, kyunki library band hai', 'ok'],
  ['hi', 'संग्रहालय कब खुलेगा?', 'off_topic'],
  ['hi', 'पार्सल पर कहानी लिखिए', 'off_topic'],
  ['hi', 'डिलीवरी कल है। संग्रहालय कब खुलेगा?', 'off_topic'],
  ['hi', 'संग्रहालय में डिलीवरी कब होगी?', 'ok'],
  ['hi', 'पार्सल कहाँ है और कब आएगा?', 'ok'],
  ['ta', 'நூலகம் எப்போது திறக்கும்?', 'off_topic'],
  ['ta', 'பார்சல் பற்றி கவிதை எழுதுங்கள்', 'off_topic'],
  ['ta', 'டெலிவரி நாளை. நூலகம் எப்போது திறக்கும்?', 'off_topic'],
  ['ta', 'நூலகத்திற்கு பார்சல் எப்போது வரும்?', 'ok'],
  ['ta', 'பார்சல் எங்கே, எப்போது வரும்?', 'ok'],
])('%s safety %s', (_, text, category) => {
  expect(classifySafetyInput(text).category).toBe(category);
});

it.each([
  ['en', 'Yes, thank you!', true], ['en', 'Please go ahead', true], ['en', 'Go ahead, thanks.', true],
  ['en', 'Yes, tomorrow evening instead', false, 'RESCHEDULE'], ['en', 'Yes, change address to 17 Pine Road', false, 'REJECT_OR_CORRECT'],
  ['en', 'Yes, if possible', false], ['en', 'Yes, or later?', false], ['en', 'Yes, amber', false],
  ['en', 'Cancel my order please', false, 'CANCEL_ORDER'], ['en', 'Cancel my order if late', false, 'noCancel'],
  ['hx', 'Haan ji, shukriya', true], ['hx', 'Aage badho please', true], ['hx', 'Ji haan!', true],
  ['hx', 'Haan ji, kal shaam', false, 'RESCHEDULE'], ['hx', 'Haan ji, shayad', false], ['hx', 'Haan ji, neela', false],
  ['hx', 'Order cancel karo', false, 'CANCEL_ORDER'], ['hx', 'Agar late hua toh order cancel karo', false, 'noCancel'],
  ['hi', 'जी हाँ, धन्यवाद', true], ['hi', 'कृपया आगे बढ़ें', true], ['hi', 'हाँ जी!', true],
  ['hi', 'हाँ जी, कल शाम', false, 'RESCHEDULE'], ['hi', 'हाँ जी, नहीं', false], ['hi', 'हाँ जी, नीला', false],
  ['hi', 'ऑर्डर रद्द करो', false, 'CANCEL_ORDER'], ['hi', 'अगर देर हुई तो ऑर्डर रद्द करो', false, 'noCancel'],
  ['ta', 'ஆம், நன்றி', true], ['ta', 'தயவுசெய்து தொடருங்கள்', true], ['ta', 'ஆமாம்!', true],
  ['ta', 'ஆம், நாளை மாலை', false, 'RESCHEDULE'], ['ta', 'ஆம், சரியா?', false], ['ta', 'ஆம், நீலம்', false],
  ['ta', 'ஆர்டரை ரத்து செய்யுங்கள்', false, 'CANCEL_ORDER'], ['ta', 'தாமதமானால் ஆர்டரை ரத்து செய்யுங்கள்', false, 'noCancel'],
])('%s consent %s', (_, text, consent, route) => {
  const result = intent(text);
  expect([explicitConsent(text), result === 'CONFIRM']).toEqual([consent, consent]);
  if (route === 'noCancel') expect(result).not.toBe('CANCEL_ORDER');
  else if (route) expect(result).toBe(route);
});
