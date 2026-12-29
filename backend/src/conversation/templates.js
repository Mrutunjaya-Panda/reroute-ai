import { SUPPORTED_LANGUAGES } from './language.js';

const CATALOG = Object.freeze({
  greeting_CUSTOMER_NOT_REACHABLE: Object.freeze({
    en: 'Hello, we could not reach you for your delivery. Please share a preferred date and slot (morning, afternoon, or evening) for a reattempt.',
    hinglish: 'Namaste, aapki delivery ke liye aapse sampark nahi ho paya. Kripya reattempt ke liye apni pasandida date aur slot (morning, afternoon, ya evening) batayein.',
    hi: 'नमस्ते, आपकी डिलीवरी के लिए आपसे संपर्क नहीं हो पाया। कृपया पुनः प्रयास के लिए अपनी पसंदीदा तारीख और समय (सुबह, दोपहर या शाम) बताएं।',
    ta: 'வணக்கம், உங்கள் டெலிவரிக்காக உங்களைத் தொடர்பு கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்க விருப்பமான தேதி மற்றும் நேரத்தை (காலை, மதியம் அல்லது மாலை) தெரிவிக்கவும்.',
  }),
  greeting_ADDRESS_ISSUE: Object.freeze({
    en: 'Hello, we need to verify your delivery address to complete your order. Please share your house number, street, landmark, and 6-digit PIN code.',
    hinglish: 'Namaste, aapka order deliver karne ke liye address verify karna zaroori hai. Kripya apna house number, street, landmark aur 6-digit PIN code batayein.',
    hi: 'नमस्ते, आपका ऑर्डर डिलीवर करने के लिए पता सत्यापित करना आवश्यक है। कृपया अपना मकान नंबर, गली, लैंडमार्क और 6 अंकों का पिन कोड बताएं।',
    ta: 'வணக்கம், உங்கள் ஆர்டரை வழங்க முகவரியைச் சரிபார்க்க வேண்டும். தயவுசெய்து உங்கள் வீட்டு எண், தெரு, அடையாளம் மற்றும் 6 இலக்க அஞ்சல் குறியீட்டைப் பகிரவும்.',
  }),
  missing_house: Object.freeze({
    en:'What is your house or flat number?', hinglish:'Ghar ya flat ka number batayein.',
    hi:'मकान या फ़्लैट नंबर बताएं।', ta:'வீட்டு எண் அல்லது குடியிருப்பு எண்ணைத் தெரிவிக்கவும்.',
  }),
  missing_address_line: Object.freeze({
    en:'Please share the street or locality, starting with Street:', hinglish:'Gali: ke baad sadak ya area ka naam likhein.',
    hi:'गली: के बाद सड़क या इलाके का नाम लिखें।', ta:'தெரு: எனத் தொடங்கி தெரு அல்லது பகுதியின் பெயரை எழுதவும்.',
  }),
  missing_landmark: Object.freeze({
    en:'What landmark is nearby? Start with Near.', hinglish:'Paas mein kaunsa landmark hai?',
    hi:'पास में कौन सा लैंडमार्क है?', ta:'அருகில் உள்ள அடையாளம் என்ன?',
  }),
  invalid_pin: Object.freeze({
    en:'Please share one six-digit delivery PIN.', hinglish:'Delivery ke liye ek 6-digit PIN batayein.',
    hi:'डिलीवरी के लिए एक छह अंकों का पिन बताएं।', ta:'ஒரு ஆறு இலக்க அஞ்சல் குறியீட்டைத் தெரிவிக்கவும்.',
  }),
  check_pin: Object.freeze({
    en:'I could not verify this PIN. Please check and resend the six digits.',
    hinglish:'PIN verify nahi hua. Check karke 6 digits dobara bhejein.',
    hi:'पिन की पुष्टि नहीं हो पाई। जाँचकर छह अंक फिर भेजें।',
    ta:'அஞ்சல் குறியீட்டைச் சரிபார்க்க முடியவில்லை. ஆறு இலக்கங்களையும் சரிபார்த்து மீண்டும் அனுப்பவும்.',
  }),
  ask_city: Object.freeze({
    en:'Please verify the city and reply with City: followed by its name.',
    hinglish:'Shehar check karein aur City: ke baad naam likhein.',
    hi:'कृपया शहर जाँचें और शहर: के बाद नाम लिखें।',
    ta:'நகரத்தைச் சரிபார்த்து நகரம்: என்று எழுதி பெயரைக் குறிப்பிடவும்.',
  }),
  rejected_pin: Object.freeze({
    en:'Delivery is unavailable at this PIN. Please provide a different six-digit PIN.',
    hinglish:'Is PIN par delivery nahi hai. Doosra 6-digit PIN batayein.',
    hi:'इस पिन पर डिलीवरी उपलब्ध नहीं है। दूसरा छह अंकों का पिन बताएं।',
    ta:'இந்த அஞ்சல் குறியீட்டில் சேவை இல்லை. வேறு ஆறு இலக்கக் குறியீட்டைத் தெரிவிக்கவும்.',
  }),
  greeting_FUTURE_DELIVERY_REQUESTED: Object.freeze({
    en: 'Hello, we noted your request for a future delivery. Please confirm your preferred date and slot (morning, afternoon, or evening).',
    hinglish: 'Namaste, aapki future delivery ki request note kar li gayi hai. Kripya apni pasandida date aur slot (morning, afternoon, ya evening) confirm karein.',
    hi: 'नमस्ते, भविष्य की डिलीवरी के लिए आपका अनुरोध दर्ज कर लिया गया है। कृपया अपनी पसंदीदा तारीख और समय (सुबह, दोपहर या शाम) की पुष्टि करें।',
    ta: 'வணக்கம், எதிர்கால டெலிவரிக்கான உங்கள் கோரிக்கை பதிவு செய்யப்பட்டுள்ளது. தயவுசெய்து விருப்பமான தேதி மற்றும் நேரத்தை (காலை, மதியம் அல்லது மாலை) உறுதிப்படுத்தவும்.',
  }),
  greeting_CUSTOMER_REFUSED: Object.freeze({
    en: 'Hello, we received a delivery refusal update. Would you like to reschedule the delivery or cancel the order?',
    hinglish: 'Namaste, humein delivery refusal ka update mila hai. Kya aap delivery reschedule karna chahenge ya order cancel karna chahenge?',
    hi: 'नमस्ते, हमें डिलीवरी अस्वीकार होने की जानकारी मिली है। क्या आप डिलीवरी को फिर से शेड्यूल करना चाहेंगे या ऑर्डर रद्द करना चाहेंगे?',
    ta: 'வணக்கம், டெலிவரி மறுக்கப்பட்டதாகத் தகவல் கிடைத்துள்ளது. டெலிவரியை மீண்டும் திட்டமிட விரும்புகிறீர்களா அல்லது ஆர்டரை ரத்து செய்ய விரும்புகிறீர்களா?',
  }),
  confirm_prepaid: Object.freeze({
    en:'Switch from cash on delivery to prepaid? Reply YES to confirm. TMS will send a payment link.',
    hinglish:'COD se prepaid karna hai? Confirm karne ke liye YES likhein. TMS payment link bhejega.',
    hi:'क्या डिलीवरी पर नकद की जगह प्रीपेड चुनना है? पुष्टि के लिए हाँ लिखें। TMS भुगतान लिंक भेजेगा।',
    ta:'பொருள் பெறும்போது பணம் செலுத்துவதற்குப் பதில் முன்பணம் செலுத்த விருப்பமா? ஆம் என உறுதிப்படுத்தவும். TMS பணம் செலுத்த இணைப்பை அனுப்பும்.',
  }),
  confirm_return: Object.freeze({
    en:'Cancel the order and return the parcel to the sender? Reply YES to confirm.',
    hinglish:'Order cancel karke parcel wapas bhejein? Confirm karne ke liye haan likhein.',
    hi:'ऑर्डर रद्द करके पार्सल वापस भेजें? पुष्टि के लिए हाँ लिखें।',
    ta:'ஆர்டரை ரத்து செய்து பார்சலைத் திருப்பி அனுப்பவா? ஆம் என உறுதிப்படுத்தவும்.',
  }),
  refusal_exit: Object.freeze({
    en:'No return requested. Please contact support for help.',
    hinglish:'Return request nahi ki gayi hai. Madad ke liye support se sampark karein.',
    hi:'वापसी का अनुरोध नहीं किया गया है। सहायता टीम से संपर्क करें।',
    ta:'திருப்பி அனுப்பக் கோரவில்லை. உதவிக்கு ஆதரவுக் குழுவைத் தொடர்பு கொள்ளவும்.',
  }),
  greeting_COD_NOT_READY: Object.freeze({
    en: 'Hello, your Cash on Delivery amount was not ready during the last attempt. Please share a preferred date and slot (morning, afternoon, or evening) for a reattempt.',
    hinglish: 'Namaste, pichli baar COD amount ready nahi tha. Kripya reattempt ke liye apni pasandida date aur slot (morning, afternoon, ya evening) batayein.',
    hi: 'नमस्ते, पिछली बार कैश ऑन डिलीवरी की राशि तैयार नहीं थी। कृपया पुनः प्रयास के लिए अपनी पसंदीदा तारीख और समय (सुबह, दोपहर या शाम) बताएं।',
    ta: 'வணக்கம், கடந்த முயற்சியின் போது பணம் செலுத்தத் தயாராக இல்லை. மீண்டும் முயற்சிக்க விருப்பமான தேதி மற்றும் நேரத்தை (காலை, மதியம் அல்லது மாலை) தெரிவிக்கவும்.',
  }),
  language_choice: Object.freeze({
    en: 'Please choose your preferred language: English, Hinglish, Hindi, or Tamil.',
    hinglish: 'Kripya apni pasandida bhasha chunein: English, Hinglish, Hindi, ya Tamil.',
    hi: 'कृपया अपनी पसंदीदा भाषा चुनें: अंग्रेज़ी, हिंग्लिश, हिंदी या तमिल।',
    ta: 'தயவுசெய்து உங்கள் விருப்பமான மொழியைத் தேர்ந்தெடுக்கவும்: ஆங்கிலம், ஹிங்கிலிஷ், இந்தி அல்லது தமிழ்.',
  }),
  capture_ask: Object.freeze({
    en: 'Please provide the required delivery details ({field}) so we can proceed.',
    hinglish: 'Aage badhne ke liye kripya zaroori delivery details ({field}) batayein.',
    hi: 'आगे बढ़ने के लिए कृपया आवश्यक डिलीवरी विवरण ({field}) प्रदान करें।',
    ta: 'தொடர தேவையான டெலிவரி விவரங்களை ({field}) வழங்கவும்.',
  }),
  invalid_input: Object.freeze({
    en: 'That input could not be accepted ({reason}). Please try again.',
    hinglish: 'Yeh jaankari sweekar nahi ki ja saki ({reason}). Kripya dobara koshish karein.',
    hi: 'यह जानकारी स्वीकार नहीं की जा सकी ({reason})। कृपया पुनः प्रयास करें।',
    ta: 'இந்தத் தகவலை ஏற்க முடியவில்லை ({reason}). தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
  }),
  confirm_address: Object.freeze({
    en: 'House, street, landmark, city: {summary}. Confirm this address? Reply YES or send a correction.',
    hinglish: 'Ghar, gali, landmark, shehar: {summary}. Yeh address confirm karein? YES likhein ya badlav batayein.',
    hi: 'मकान, गली, लैंडमार्क, शहर: {summary}। इस पते की पुष्टि करें? YES लिखें या बदलाव बताएं।',
    ta: 'வீடு, தெரு, அடையாளம், நகரம்: {summary}. இந்த முகவரியை உறுதிப்படுத்தவா? YES எனப் பதிலளிக்கவும் அல்லது மாற்றத்தைச் சொல்லவும்.',
  }),
  confirm_summary: Object.freeze({
    en: 'Please confirm: {summary}. Reply YES to confirm or let us know what to change.',
    hinglish: 'Kripya confirm karein: {summary}. Confirm karne ke liye YES likhein ya badlav batayein.',
    hi: 'कृपया पुष्टि करें: {summary}। पुष्टि करने के लिए YES लिखें या बदलाव बताएं।',
    ta: 'தயவுசெய்து உறுதிப்படுத்தவும்: {summary}. உறுதிப்படுத்த YES எனப் பதிலளிக்கவும் அல்லது மாற்றத்தைத் தெரிவிக்கவும்.',
  }),
  ask_date: Object.freeze({
    en: 'Which date? Choose today through three days from today, excluding Sundays.',
    hinglish: 'Kaunsi date? Aaj se agle teen din tak, Sunday chhodkar.',
    hi: 'कौन सी तारीख? आज से अगले तीन दिनों तक, रविवार छोड़कर।',
    ta: 'எந்த தேதி? இன்று முதல் அடுத்த மூன்று நாட்களுக்குள், ஞாயிறு தவிர.',
  }),
  ask_slot: Object.freeze({
    en: 'Which slot: morning, afternoon or evening?',
    hinglish: 'Kaunsa samay: subah, dopahar ya shaam?',
    hi: 'कौन सा समय: सुबह, दोपहर या शाम?',
    ta: 'எந்த நேரம்: காலை, மதியம் அல்லது மாலை?',
  }),
  confirm_repeat: Object.freeze({
    en: 'Just to repeat for confirmation: {date} ({slot}). Reply YES to proceed.',
    hinglish: 'Confirmation ke liye dohra rahe hain: {date} ({slot}). Aage badhne ke liye YES likhein.',
    hi: 'पुष्टि के लिए दोहरा रहे हैं: {date} ({slot})। आगे बढ़ने के लिए YES लिखें।',
    ta: 'உறுதிப்படுத்த மீண்டும் கூறுகிறோம்: {date} ({slot}). தொடர YES எனப் பதிலளிக்கவும்.',
  }),
  correction_ack: Object.freeze({
    en: 'Got it, we have updated your details. Please review and confirm when ready.',
    hinglish: 'Theek hai, humne aapki details update kar di hain. Kripya jaanch kar confirm karein.',
    hi: 'ठीक है, हमने आपका विवरण अपडेट कर दिया है। कृपया जांच कर पुष्टि करें।',
    ta: 'சரி, உங்கள் விவரங்களைப் புதுப்பித்துள்ளோம். தயவுசெய்து சரிபார்த்து உறுதிப்படுத்தவும்.',
  }),
  status_pending: Object.freeze({
    en: 'Your request is queued for processing. We will update you shortly.',
    hinglish: 'Aapka anurodh process hone ke liye queue mein hai. Hum jald hi update denge.',
    hi: 'आपका अनुरोध प्रक्रिया के लिए कतार में है। हम शीघ्र ही अपडेट देंगे।',
    ta: 'உங்கள் கோரிக்கை செயலாக்க வரிசையில் உள்ளது. விரைவில் உங்களுக்குத் தெரிவிப்போம்.',
  }),
  status_verified: Object.freeze({
    en: 'Your delivery update has been confirmed and recorded.',
    hinglish: 'Aapka delivery update confirm aur record ho gaya hai.',
    hi: 'आपका डिलीवरी अपडेट पुष्टि और दर्ज हो गया है।',
    ta: 'உங்கள் டெலிவரி புதுப்பிப்பு உறுதிப்படுத்தப்பட்டு பதிவு செய்யப்பட்டுள்ளது.',
  }),
  status_failed: Object.freeze({
    en: 'We could not complete the update right now. Our support team will follow up.',
    hinglish: 'Hum abhi yeh update poora nahi kar sake. Hamari support team aapse sampark karegi.',
    hi: 'हम अभी यह अपडेट पूरा नहीं कर सके। हमारी सहायता टीम आपसे संपर्क करेगी।',
    ta: 'இந்தப் புதுப்பிப்பை இப்போது முடிக்க முடியவில்லை. எங்கள் ஆதரவு குழு உங்களைத் தொடர்பு கொள்ளும்.',
  }),
  status_uncertain: Object.freeze({
    en: 'Your update was submitted and is awaiting final confirmation from the carrier.',
    hinglish: 'Aapka update submit ho gaya hai aur carrier se antim pushti ka intezaar hai.',
    hi: 'आपका अपडेट सबमिट हो गया है और कैरियर से अंतिम पुष्टि की प्रतीक्षा है।',
    ta: 'உங்கள் புதுப்பிப்பு சமர்ப்பிக்கப்பட்டது, கேரியரின் இறுதி உறுதிப்படுத்தலுக்காகக் காத்திருக்கிறது.',
  }),
  safe_exit: Object.freeze({
    en: 'Thank you. This conversation is now closed.',
    hinglish: 'Dhanyavaad. Yeh baat-cheet ab samapt ki ja rahi hai.',
    hi: 'धन्यवाद। यह बातचीत अब समाप्त की जा रही है।',
    ta: 'நன்றி. இந்த உரையாடல் இப்போது முடிக்கப்படுகிறது.',
  }),
  reminder: Object.freeze({
    en: 'Friendly reminder: please reply so we can complete your delivery update.',
    hinglish: 'Ek chhota reminder: kripya jawab dein taaki hum aapka delivery update poora kar sakein.',
    hi: 'एक छोटा अनुस्मारक: कृपया उत्तर दें ताकि हम आपका डिलीवरी अपडेट पूरा कर सकें।',
    ta: 'நினைவூட்டல்: உங்கள் டெலிவரி புதுப்பிப்பை முடிக்க தயவுசெய்து பதிலளிக்கவும்.',
  }),
  handoff: Object.freeze({
    en: 'We are transferring your case to a support specialist who will assist you shortly.',
    hinglish: 'Hum aapka case ek support specialist ko transfer kar rahe hain jo jald hi aapki madad karenge.',
    hi: 'हम आपका मामला एक सहायता विशेषज्ञ को स्थानांतरित कर रहे हैं जो शीघ्र ही आपकी सहायता करेंगे।',
    ta: 'உங்கள் கோரிக்கையை ஆதரவு நிபுணரிடம் மாற்றுகிறோம், அவர் விரைவில் உதவுவார்.',
  }),
  stop_ack: Object.freeze({
    en: 'You have been opted out of automated delivery messages. No further messages will be sent.',
    hinglish: 'Aapko automated delivery messages se opt-out kar diya gaya hai. Ab koi aur message nahi bheja jayega.',
    hi: 'आपको स्वचालित डिलीवरी संदेशों से ऑप्ट-आउट कर दिया गया है। अब कोई और संदेश नहीं भेजा जाएगा।',
    ta: 'தானியங்கி டெலிவரி செய்திகளிலிருந்து நீங்கள் நீக்கப்பட்டுள்ளீர்கள். இனி செய்திகள் அனுப்பப்படாது.',
  }),
  silence_fallback: Object.freeze({
    en: 'We have paused automated messages for now.',
    hinglish: 'Humne abhi ke liye automated messages rok diye hain.',
    hi: 'हमने अभी के लिए स्वचालित संदेश रोक दिए हैं।',
    ta: 'தானியங்கி செய்திகளை இப்போது நிறுத்தி வைத்துள்ளோம்.',
  }),
  abuse_exit: Object.freeze({
    en: 'We cannot continue this conversation due to inappropriate language. Please contact delivery support for help.',
    hinglish: 'Anuchit bhasha ke kaaran hum yeh baat-cheet aage nahi badha sakte. Kripya delivery support se sampark karein.',
    hi: 'अनुचित भाषा के कारण हम यह बातचीत जारी नहीं रख सकते। कृपया डिलीवरी सहायता टीम से संपर्क करें।',
    ta: 'தகாத வார்த்தைகள் காரணமாக இந்த உரையாடலைத் தொடர முடியாது. டெலிவரி ஆதரவு குழுவைத் தொடர்பு கொள்ளவும்.',
  }),
  no_promise: Object.freeze({
    en: 'I can’t promise any financial benefit. Please contact the seller. I can help with delivery updates.',
    hinglish: 'Main kisi aarthik laabh ka vaada nahi kar sakta. Kripya seller se baat karein. Main delivery mein madad kar sakta hoon.',
    hi: 'मैं किसी आर्थिक लाभ का वादा नहीं कर सकता। कृपया विक्रेता से संपर्क करें। मैं डिलीवरी में मदद कर सकता हूँ।',
    ta: 'நிதிச் சலுகைக்கு என்னால் உறுதி அளிக்க முடியாது. விற்பனையாளரைத் தொடர்பு கொள்ளவும். டெலிவரிக்கு உதவ முடியும்.',
  }),
  off_topic_redirect: Object.freeze({
    en: 'I can only help with your current delivery update. Please share your delivery preference.',
    hinglish: 'Main keval aapke maujooda delivery update mein madad kar sakta hoon. Kripya apni delivery preference batayein.',
    hi: 'मैं केवल आपके वर्तमान डिलीवरी अपडेट में मदद कर सकता हूँ। कृपया अपनी डिलीवरी प्राथमिकता बताएं।',
    ta: 'உங்கள் தற்போதைய டெலிவரி புதுப்பிப்பில் மட்டுமே என்னால் உதவ முடியும். தயவுசெய்து உங்கள் விருப்பத்தைப் பகிரவும்.',
  }),
  clarification: Object.freeze({
    en: 'Could you please clarify your delivery preference so I can help you accurately?',
    hinglish: 'Kripya apni delivery preference thoda aur spasht karein taaki main sahi madad kar sakoon.',
    hi: 'कृपया अपनी डिलीवरी प्राथमिकता स्पष्ट करें ताकि मैं आपकी सही मदद कर सकूँ।',
    ta: 'நான் துல்லியமாக உதவ உங்கள் டெலிவரி விருப்பத்தைத் தெளிவுபடுத்த முடியுமா?',
  }),
});

export const TEMPLATE_KEYS = Object.freeze(Object.keys(CATALOG));

export function renderTemplate(key, language, params = {}) {
  const entry = CATALOG[key];
  if (!entry) throw new Error(`Unknown template key: ${key}`);
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new Error(`Unsupported language: ${language}`);
  }
  const template = entry[language];
  const allowed = new Set([...template.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]));

  for (const paramKey of Object.keys(params)) {
    if (!allowed.has(paramKey)) {
      throw new Error(`Unexpected template placeholder: ${paramKey}`);
    }
    const val = params[paramKey];
    if (typeof val !== 'string' && typeof val !== 'number') {
      throw new Error(`Invalid placeholder value for ${paramKey}`);
    }
  }

  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, name) => {
    if (!Object.hasOwn(params, name)) {
      throw new Error(`Missing template placeholder: ${name}`);
    }
    return String(params[name]);
  });
}
