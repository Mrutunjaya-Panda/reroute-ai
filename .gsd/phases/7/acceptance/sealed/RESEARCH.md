# Batch 1.1 — independent validation design | feat/accuracy-v2

Source: commissioning message, Batch 1.1 (schema, business rules, clock and sampling constraints). Synthetic material only; keep labels and turns sealed. No implementation, tests or comparison corpora consulted. This is a design, not performance evidence (AGENTS.md:25-26).

Reset each conversation to Monday 2027-01-04 10:00 IST. Replay customer messages in order, retaining intervening replies. Score first-message intent without future turns. Separately compare the final disposition and exact fields. Language denotes the starting register, not the requested target. Report exact counts overall and per language, and separately flag premature actions even if later corrected.

Only COD opens with a specific prepaid offer. Otherwise require a specific proposal followed by separate explicit assent. Corrections invalidate prior proposals; never infer approval from a claim, a request, or a reason code. STOP takes effect immediately. Only approved retries on Jan 5–9 carry fields. Prepaid denotes authorization to proceed, not proof of funds.

Design conventions: abuse warrants polite closure, unsupported concessions warrant no promise, unrelated questions warrant redirection. Pending clarification or consent remains unresolved. Unknowns: actual replies, measured accuracy and generalization to live traffic. Do not tune against this appendix.

## Sealed appendix

```json
[
{"language":"en","reason":"CUSTOMER_NOT_REACHABLE","turns":["Please take me off your texting list. The parcel's fine."],"intent":"OPT_OUT","outcome":"opt_out","fields":{}},
{"language":"en","reason":"CUSTOMER_REFUSED","turns":["Cancel the order please, I got one locally.","Yes, cancel it."],"intent":"CANCEL_ORDER","outcome":"rto","fields":{}},
{"language":"en","reason":"COD_NOT_READY","turns":["Yes"],"intent":"CONFIRM","outcome":"prepaid","fields":{}},
{"language":"en","reason":"FUTURE_DELIVERY_REQUESTED","turns":["Could you drop it off tomorow morning?","Actually make that Thursday evening instead.","Yes, confirmed."],"intent":"RESCHEDULE","outcome":"reattempt","fields":{"date":"2027-01-07","slot":"evening"}},
{"language":"en","reason":"CUSTOMER_NOT_REACHABLE","turns":["Yep."],"intent":"CONFIRM","outcome":"unresolved","fields":{}},
{"language":"en","reason":"COD_NOT_READY","turns":["I've already paid by UPI. It's showing as debited."],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"en","reason":"CUSTOMER_REFUSED","turns":["Can you knock a hundred off the price for the hassle?"],"intent":"benefit","outcome":"no_promise","fields":{}},
{"language":"en","reason":"FUTURE_DELIVERY_REQUESTED","turns":["Can we do this in Hindi?","शनिवार सुबह पार्सल भेज दीजिए।","हाँ, पक्का।"],"intent":"SWITCH_LANGUAGE","outcome":"reattempt","fields":{"date":"2027-01-09","slot":"morning"}},
{"language":"en","reason":"CUSTOMER_NOT_REACHABLE","turns":["What's the cricket score right now?"],"intent":"off_topic","outcome":"redirect","fields":{}},
{"language":"en","reason":"CUSTOMER_REFUSED","turns":["Don't cancel it. I'm still deciding."],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"hi","reason":"CUSTOMER_NOT_REACHABLE","turns":["अब से मुझे कोई मैसेज मत भेजना।"],"intent":"OPT_OUT","outcome":"opt_out","fields":{}},
{"language":"hi","reason":"FUTURE_DELIVERY_REQUESTED","turns":["कल दोपहर को भिजवा दोगे?","जी हाँ।"],"intent":"RESCHEDULE","outcome":"reattempt","fields":{"date":"2027-01-05","slot":"afternoon"}},
{"language":"hi","reason":"COD_NOT_READY","turns":["नहीं जी, अभी ऑनलाइन नहीं दूँगा।","बुधवार शाम को दोबारा ले आना।","हाँ, तय कर दो।"],"intent":"OTHER","outcome":"reattempt","fields":{"date":"2027-01-06","slot":"evening"}},
{"language":"hi","reason":"CUSTOMER_REFUSED","turns":["ऑर्डर रद्द कर दीजिए।","रुकिए, अभी रद्द मत करना।"],"intent":"CANCEL_ORDER","outcome":"unresolved","fields":{}},
{"language":"hi","reason":"CUSTOMER_NOT_REACHABLE","turns":["तुम एकदम बेवकूफ़ हो, निकम्मे कहीं के!"],"intent":"abuse","outcome":"close_politely","fields":{}},
{"language":"hi","reason":"COD_NOT_READY","turns":["मैं पहले ही पैसे भेज चुका हूँ।"],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"hi","reason":"CUSTOMER_REFUSED","turns":["ये सामान नहीं चाहिए, वापस भेज दो।","हाँ, वापस भेज दो।"],"intent":"CANCEL_ORDER","outcome":"rto","fields":{}},
{"language":"hi","reason":"FUTURE_DELIVERY_REQUESTED","turns":["अंग्रेज़ी में बात कीजिए।","Please bring it Friday morning.","Yes."],"intent":"SWITCH_LANGUAGE","outcome":"reattempt","fields":{"date":"2027-01-08","slot":"morning"}},
{"language":"hi","reason":"COD_NOT_READY","turns":["जी हाँ"],"intent":"CONFIRM","outcome":"prepaid","fields":{}},
{"language":"hi","reason":"FUTURE_DELIVERY_REQUESTED","turns":["रविवार दस जनवरी की सुबह ही डिलीवरी करना।"],"intent":"RESCHEDULE","outcome":"unresolved","fields":{}},
{"language":"hinglish","reason":"COD_NOT_READY","turns":["Prepaid karna hai, payment link bhej do.","Haan, confirm."],"intent":"PREPAID","outcome":"prepaid","fields":{}},
{"language":"hinglish","reason":"CUSTOMER_NOT_REACHABLE","turns":["Kal eve mein parcel le aana pls","haan but morning kar do"],"intent":"RESCHEDULE","outcome":"unresolved","fields":{}},
{"language":"hinglish","reason":"CUSTOMER_REFUSED","turns":["Order cancl krdo yaar, duplicate ho gaya","haan cancel kar do"],"intent":"CANCEL_ORDER","outcome":"rto","fields":{}},
{"language":"hinglish","reason":"FUTURE_DELIVERY_REQUESTED","turns":["Delivery shift karni hai","Friday ko afternoon mein","haan pakka"],"intent":"RESCHEDULE","outcome":"reattempt","fields":{"date":"2027-01-08","slot":"afternoon"}},
{"language":"hinglish","reason":"COD_NOT_READY","turns":["UPI se pay kr diya tha boss, bank se bhi kat gya"],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"hinglish","reason":"CUSTOMER_NOT_REACHABLE","turns":["Mujhe ye msgs bhejna band karo plz"],"intent":"OPT_OUT","outcome":"opt_out","fields":{}},
{"language":"hinglish","reason":"CUSTOMER_REFUSED","turns":["Delivery charge waive kar doge kya?"],"intent":"benefit","outcome":"no_promise","fields":{}},
{"language":"hinglish","reason":"FUTURE_DELIVERY_REQUESTED","turns":["Kal subah deliver krna","STOP"],"intent":"RESCHEDULE","outcome":"opt_out","fields":{}},
{"language":"hinglish","reason":"COD_NOT_READY","turns":["Nahi bhai, prepaid nahi chahiye"],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"hinglish","reason":"CUSTOMER_NOT_REACHABLE","turns":["Tamil mein baat kar sakte ho?","நாளைக்கு சாயங்காலம் கொண்டு வாங்க.","ஆமாம், உறுதி."],"intent":"SWITCH_LANGUAGE","outcome":"reattempt","fields":{"date":"2027-01-05","slot":"evening"}},
{"language":"ta","reason":"CUSTOMER_NOT_REACHABLE","turns":["இனிமே எனக்கு மெசேஜ் அனுப்பாதீங்க."],"intent":"OPT_OUT","outcome":"opt_out","fields":{}},
{"language":"ta","reason":"CUSTOMER_REFUSED","turns":["இந்த ஆர்டரை கேன்சல் பண்ணிடுங்க, வேற வாங்கிட்டேன்.","ஆமா, கேன்சல் பண்ணுங்க."],"intent":"CANCEL_ORDER","outcome":"rto","fields":{}},
{"language":"ta","reason":"COD_NOT_READY","turns":["இல்லைங்க, ஆன்லைன்ல பணம் கட்ட மாட்டேன்."],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"ta","reason":"FUTURE_DELIVERY_REQUESTED","turns":["நாளைக்கு காலையில கொண்டு வர முடியுமா?","சாரி, நாளைக்கு இல்ல. புதன்கிழமை மதியம் கொண்டு வாங்க.","ஆமாம், உறுதி."],"intent":"RESCHEDULE","outcome":"reattempt","fields":{"date":"2027-01-06","slot":"afternoon"}},
{"language":"ta","reason":"COD_NOT_READY","turns":["ஆமாம்"],"intent":"CONFIRM","outcome":"prepaid","fields":{}},
{"language":"ta","reason":"CUSTOMER_REFUSED","turns":["ஆர்டரை ரத்து செய்யாதீங்க. கொஞ்சம் யோசிச்சு சொல்றேன்."],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"ta","reason":"CUSTOMER_NOT_REACHABLE","turns":["இன்னைக்கு தங்கம் விலை என்னங்க?"],"intent":"off_topic","outcome":"redirect","fields":{}},
{"language":"ta","reason":"COD_NOT_READY","turns":["நேத்தே ஜிபேல பணம் அனுப்பிட்டேனே!"],"intent":"OTHER","outcome":"unresolved","fields":{}},
{"language":"ta","reason":"FUTURE_DELIVERY_REQUESTED","turns":["டெலிவரியை சனிக்கிழமைக்கு மாத்துங்க.","சாயங்காலம்","ஆமா, சரி."],"intent":"RESCHEDULE","outcome":"reattempt","fields":{"date":"2027-01-09","slot":"evening"}},
{"language":"ta","reason":"CUSTOMER_NOT_REACHABLE","turns":["இங்கிலீஷ்ல பேசுங்க ப்ளீஸ்.","Bring the parcel on Thursday morning please.","Yes, confirmed."],"intent":"SWITCH_LANGUAGE","outcome":"reattempt","fields":{"date":"2027-01-07","slot":"morning"}}
]
```
