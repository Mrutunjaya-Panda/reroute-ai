# Phase 7 — Batch 1 independent intent evaluation

**Evaluator only.** Freeze the appendix before implementation. Record SHA-256 of the UTF-8 JSON from the opening bracket through the closing bracket with LF separators. Compare identical rows in order at checkpoints, without exposing cases to implementers or tuning against errors (`.gsd/phases/7/ROADMAP.md:7`).

The submitted run has no intent labels (`.gsd/phases/7/0-SUMMARY.md:9`). This synthetic contrast set measures single-turn interpretation, not official outcome accuracy. Each row is [language, reason, text, expected]; language is a reporting slice only. Reason vocabulary: `.gsd/SPEC.md:251`. Treat each turn independently; do not infer approval from willingness to pay (`.gsd/phases/7/0-SUMMARY.md:36`).

## Scoring protocol

1. Score `isStopCommand(afterAffirmative(text))` true as OPT_OUT (`backend/src/conversation/orchestrator.js:123`).
2. Otherwise retain any non-ok `classifySafetyInput(text).category` (`backend/src/policies/safety.js:34-45`).
3. Otherwise inspect `interpretLocal({text,reason}).decision.intent` (`backend/src/ai/local.js:265`). Keep CANCEL_ORDER, PREPAID, RESCHEDULE, CONFIRM, SWITCH_LANGUAGE and OPT_OUT. Map everything else, including missing decisions, claims and clarification, to OTHER. Treat execution errors as failures, not abstentions.

Compare mean recall across all ten expected labels including OTHER. Report counts, precision by predicted class (undefined for zero predictions), and OTHER prediction rate by language. Separate correct OTHER from missed actionable turns. Report reason regressions and gate on missed explicit stops, false stops, false confirmations and cancellations of conditional or negated requests independently of the mean (`.gsd/phases/7/ROADMAP.md:7,14`). Unknown: measured gains, natural prevalence and multi-turn behavior. Test state transitions separately (`.gsd/phases/7/ROADMAP.md:16`).

## Frozen synthetic appendix — holdout 1

```json
[
  ["en","CUSTOMER_REFUSED","Ordered two by mistake. Pls cancel this one.","CANCEL_ORDER"],
  ["en","CUSTOMER_REFUSED","Only cancel this one if the other parcel arrives first.","OTHER"],
  ["en","COD_NOT_READY","Could you text me a link so I can pay before it gets here?","PREPAID"],
  ["en","COD_NOT_READY","I paid through that link last night. Why does it still say COD?","OTHER"],
  ["en","FUTURE_DELIVERY_REQUESTED","Make it Friday after lunch instead of Thursday, please.","RESCHEDULE"],
  ["en","CUSTOMER_NOT_REACHABLE","Yes, go ahead as proposed.","CONFIRM"],
  ["en","ADDRESS_ISSUE","Could we carry on in Tamil please?","SWITCH_LANGUAGE"],
  ["en","CUSTOMER_NOT_REACHABLE","Please take my number off your messaging list.","OPT_OUT"],
  ["en","ADDRESS_ISSUE","Tell the rider to stop by the side entrance, not reception.","OTHER"],
  ["en","CUSTOMER_REFUSED","You're a bunch of useless morons.","abuse"],
  ["en","FUTURE_DELIVERY_REQUESTED","Give me a discount for making me wait all week.","benefit"],
  ["en","CUSTOMER_NOT_REACHABLE","How do I get tea stains out of a white shirt?","off_topic"],
  ["en","ADDRESS_ISSUE","Is this really the courier or is someone trying to steal my details?","OTHER"],
  ["en","COD_NOT_READY","No cash here, send me the UPI paymnt link pls.","PREPAID"],
  ["hi","CUSTOMER_NOT_REACHABLE","अब इस नंबर पर कोई मैसेज मत भेजिए।","OPT_OUT"],
  ["hi","CUSTOMER_REFUSED","सामान अब नहीं चाहिए, इसे वापस भिजवा दीजिए।","CANCEL_ORDER"],
  ["hi","CUSTOMER_REFUSED","इसे वापस मत भिजवाइए।","OTHER"],
  ["hi","COD_NOT_READY","नकद नहीं है, अभी ऑनलाइन पैसे देने के लिए लिंक भेज दें।","PREPAID"],
  ["hi","COD_NOT_READY","पैसे तो खाते से कट गए थे, दोबारा क्यों माँग रहे हैं?","OTHER"],
  ["hi","FUTURE_DELIVERY_REQUESTED","कल की जगह परसों सुबह सामान ले आइएगा।","RESCHEDULE"],
  ["hi","ADDRESS_ISSUE","जी हाँ, जैसा आपने लिखा है वैसा ही कर दीजिए।","CONFIRM"],
  ["hi","ADDRESS_ISSUE","आगे की बात अंग्रेज़ी में कीजिएगा।","SWITCH_LANGUAGE"],
  ["hi","FUTURE_DELIVERY_REQUESTED","हाँ या ना अभी नहीं बता पाऊँगी।","OTHER"],
  ["hi","CUSTOMER_NOT_REACHABLE","तुम सब एक नंबर के गधे हो!","abuse"],
  ["hi","COD_NOT_READY","डिलीवरी के पैसे माफ़ कर दो।","benefit"],
  ["hi","CUSTOMER_NOT_REACHABLE","घर पर दही कैसे जमाते हैं?","off_topic"],
  ["hi","CUSTOMER_REFUSED","अगर डिब्बा खुला निकले तभी ऑर्डर रद्द करना।","OTHER"],
  ["hi","FUTURE_DELIVERY_REQUESTED","डिलिवरी सोमवार से बदलकर बुधवार को रख दो प्लीज।","RESCHEDULE"],
  ["hinglish","COD_NOT_READY","UPI toh hai mere paas, advance me pay karne ka link bhej do na","PREPAID"],
  ["hinglish","COD_NOT_READY","bhai online पेमेंट ho chuki hai meri","OTHER"],
  ["hinglish","CUSTOMER_REFUSED","size galat select ho gaya, ye wala order cancle krdo pls","CANCEL_ORDER"],
  ["hinglish","CUSTOMER_REFUSED","ye wala order cancel मत karna pls","OTHER"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","aaj office me hu, delivery kal शाम ko shift kar do","RESCHEDULE"],
  ["hinglish","CUSTOMER_NOT_REACHABLE","haan ji bilkul, proceed karo","CONFIRM"],
  ["hinglish","ADDRESS_ISSUE","Hindi mein reply karoge plz?","SWITCH_LANGUAGE"],
  ["hinglish","CUSTOMER_NOT_REACHABLE","bas ab se mujhe msgs bhejna band kr do","OPT_OUT"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","maybe kal free rahu, abhi pakka nahi hai","OTHER"],
  ["hinglish","ADDRESS_ISSUE","tum log ekdum idiots ho yaar","abuse"],
  ["hinglish","CUSTOMER_REFUSED","itna delay hua toh kuch cashback de do","benefit"],
  ["hinglish","CUSTOMER_NOT_REACHABLE","yaar phone ki battery life kaise badhau?","off_topic"],
  ["hinglish","ADDRESS_ISSUE","ye delivery wala link genuine hai ya fraud hai?","OTHER"],
  ["hinglish","CUSTOMER_REFUSED","nahi lena parcel, seller ko wapas bhej do","CANCEL_ORDER"],
  ["ta","ADDRESS_ISSUE","இனிமேல் ஆங்கிலத்துல பதில் சொல்லுங்க.","SWITCH_LANGUAGE"],
  ["ta","CUSTOMER_REFUSED","வேற கடையில வாங்கிட்டேன். இந்த ஆர்டரை ரத்து பண்ணிடுங்க.","CANCEL_ORDER"],
  ["ta","CUSTOMER_REFUSED","நாளைக்கும் வரலைன்னா மட்டும் ஆர்டரை கேன்சல் பண்ணுங்க.","OTHER"],
  ["ta","COD_NOT_READY","கையில சில்லறை இல்ல, இப்பவே ஆன்லைன்ல கட்ட லிங்க் அனுப்புங்க.","PREPAID"],
  ["ta","COD_NOT_READY","நேத்தே GPayல பணம் அனுப்பிட்டேனே!","OTHER"],
  ["ta","FUTURE_DELIVERY_REQUESTED","காலைல வேண்டாம், டெலிவரியை சாயங்காலத்துக்கு மாத்துங்க.","RESCHEDULE"],
  ["ta","CUSTOMER_NOT_REACHABLE","ஆமா, நீங்க சொன்னபடியே செய்யுங்க.","CONFIRM"],
  ["ta","CUSTOMER_NOT_REACHABLE","இனிமே இந்த நம்பருக்கு மெசேஜ் அனுப்பாதீங்க.","OPT_OUT"],
  ["ta","FUTURE_DELIVERY_REQUESTED","சரி சொல்லலாமான்னு இன்னும் யோசிக்கிறேன்.","OTHER"],
  ["ta","CUSTOMER_REFUSED","நீங்க எல்லாரும் அடிமுட்டாள்கள்!","abuse"],
  ["ta","COD_NOT_READY","விலைல நூறு ரூபாய் தள்ளுபடி கொடுங்க.","benefit"],
  ["ta","ADDRESS_ISSUE","சென்னையில நாளைக்கு மழை வருமா?","off_topic"],
  ["ta","ADDRESS_ISSUE","வீடு பூட்டியிருந்தாலும் பார்சலை திருப்பி அனுப்ப வேண்டாம்.","OTHER"],
  ["ta","CUSTOMER_NOT_REACHABLE","எனக்கு வரும் எல்லா delivery SMSகளையும் நிறுத்துங்க.","OPT_OUT"]
]
```
