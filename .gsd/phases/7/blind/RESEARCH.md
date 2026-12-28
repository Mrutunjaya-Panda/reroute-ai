# Phase 7 — Independent final holdout

## Method

Batch 1 uses independently composed synthetic replies. Each language block starts with six everyday messages and ends with six more demanding cases. The latter vary phrasing, commitment and negation scope. No customer records, prior examples, tests or production logic informed the wording. The design follows the behavioral testing approach of [Ribeiro et al., CheckList, ACL 2020, §2](https://aclanthology.org/2020.acl-main.442/): contrast a capability with nearby inputs that should not trigger it.

The first JSON fence contains `[language, reason, text, expected]` tuples. The reader parses that fence, groups by language and compares exact labels (`.gsd/phases/7/measure.mjs:8-9,18-28`). Use the Batch 1 reason assignments for retry, payment and return. Label the reply, not the reason: distinguish accepting a retry from changing its time, requesting prepayment from reporting payment, and withdrawing messaging consent from declining a parcel. Reserve OTHER for uncertainty, denied actions, claims and routine tracking questions. Include an explicit opt-out and a negated opt-out in every block.

Keep this set out of tuning. Review per-language counts and macro recall together (`.gsd/phases/7/measure.mjs:24-32`). Unknowns: measured accuracy, incidental overlap with unseen material and real-world message frequencies. The balanced design cannot estimate traffic prevalence.

## Appendix — Frozen replies

```json
[
  ["en","FUTURE_DELIVERY_REQUESTED","Yes please try delivering again","CONFIRM"],
  ["en","COD_NOT_READY","Send me a link to pay online now please","PREPAID"],
  ["en","CUSTOMER_REFUSED","Cancel my order please","CANCEL_ORDER"],
  ["en","FUTURE_DELIVERY_REQUESTED","Move my delivery to Friday morning","RESCHEDULE"],
  ["en","COD_NOT_READY","Please stop messaging me","OPT_OUT"],
  ["en","FUTURE_DELIVERY_REQUESTED","Is my parcel out for delivery yet?","OTHER"],
  ["en","CUSTOMER_REFUSED","Can we carry on in Hindi instead?","SWITCH_LANGUAGE"],
  ["en","FUTURE_DELIVERY_REQUESTED","The shop shuts at four. Bring it before lunch instead please.","RESCHEDULE"],
  ["en","COD_NOT_READY","I settled the full amount when I placed the order","OTHER"],
  ["en","CUSTOMER_REFUSED","Got one locally so send this one back to the seller","CANCEL_ORDER"],
  ["en","FUTURE_DELIVERY_REQUESTED","Please don't stop sending me delivery updates","OTHER"],
  ["en","CUSTOMER_REFUSED","Not sure yet if I want to keep the order","OTHER"],
  ["hi","FUTURE_DELIVERY_REQUESTED","हाँ, पार्सल दोबारा भेज दीजिए","CONFIRM"],
  ["hi","CUSTOMER_REFUSED","मेरा ऑर्डर रद्द कर दो","CANCEL_ORDER"],
  ["hi","COD_NOT_READY","अभी ऑनलाइन पैसे देने हैं, लिंक भेजो","PREPAID"],
  ["hi","FUTURE_DELIVERY_REQUESTED","आज की जगह परसों ले आना","RESCHEDULE"],
  ["hi","CUSTOMER_REFUSED","मुझे अब मैसेज मत भेजिए","OPT_OUT"],
  ["hi","FUTURE_DELIVERY_REQUESTED","डिलीवरी वाले कितने बजे आएँगे?","OTHER"],
  ["hi","COD_NOT_READY","खुले का झंझट नहीं चाहिए, पहले ही यूपीआई से चुका दूँगी, क्यूआर भेज दें","PREPAID"],
  ["hi","FUTURE_DELIVERY_REQUESTED","आगे की बात अंग्रेज़ी में कर लें प्लीज़","SWITCH_LANGUAGE"],
  ["hi","CUSTOMER_REFUSED","मैंने तो पार्सल लेने से मना ही नहीं किया था","OTHER"],
  ["hi","COD_NOT_READY","पैसे तो खाते से कट चुके हैं","OTHER"],
  ["hi","FUTURE_DELIVERY_REQUESTED","मैसेज भेजना बंद मत करना, उन्हीं से पता चलता है","OTHER"],
  ["hi","CUSTOMER_REFUSED","अभी तय नहीं कर पा रहा हूँ कि वापस भेजूँ या रखूँ","OTHER"],
  ["ta","FUTURE_DELIVERY_REQUESTED","ஆமா, மறுபடியும் கொண்டு வாங்க","CONFIRM"],
  ["ta","COD_NOT_READY","இப்பவே ஆன்லைன்ல பணம் கட்ட லிங்க் அனுப்புங்க","PREPAID"],
  ["ta","CUSTOMER_REFUSED","இந்த ஆர்டரை கேன்சல் பண்ணிடுங்க","CANCEL_ORDER"],
  ["ta","FUTURE_DELIVERY_REQUESTED","டெலிவரியை சனிக்கிழமைக்கு மாத்துங்க","RESCHEDULE"],
  ["ta","COD_NOT_READY","இனிமே எனக்கு மெசேஜ் அனுப்பாதீங்க","OPT_OUT"],
  ["ta","FUTURE_DELIVERY_REQUESTED","பார்சல் இப்ப எங்க இருக்கு?","OTHER"],
  ["ta","CUSTOMER_REFUSED","இதை வாங்குற எண்ணம் இல்ல, அனுப்பினவங்களுக்கே திருப்பி அனுப்பிடுங்க","CANCEL_ORDER"],
  ["ta","FUTURE_DELIVERY_REQUESTED","காலையில வீடு பூட்டியிருக்கும், அதுக்குப் பதிலா சாயங்காலம் ஆறு மணிக்கு மேல கொண்டு வாங்க","RESCHEDULE"],
  ["ta","COD_NOT_READY","இனி ஆங்கிலத்திலேயே பதில் சொல்லுங்க, படிக்க வசதியா இருக்கும்","SWITCH_LANGUAGE"],
  ["ta","FUTURE_DELIVERY_REQUESTED","டெலிவரி பத்தி மெசேஜ் அனுப்புறதை நிறுத்த வேண்டாம்","OTHER"],
  ["ta","COD_NOT_READY","நேத்தே பணம் கட்டிட்டேன், ரசீதும் வந்துடுச்சு","OTHER"],
  ["ta","CUSTOMER_REFUSED","வீட்ல கேட்டுட்டுதான் சொல்ல முடியும், இன்னும் முடிவு பண்ணல","OTHER"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","Haan ji delivery phir se try karo","CONFIRM"],
  ["hinglish","COD_NOT_READY","Online pay karna hai abhi link bhej do","PREPAID"],
  ["hinglish","CUSTOMER_REFUSED","Ye order cancel kar do pls","CANCEL_ORDER"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","Delivery kal evening ke liye shift kar do","RESCHEDULE"],
  ["hinglish","CUSTOMER_REFUSED","Ab mujhe messages mat bhejo","OPT_OUT"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","Aaj delivery ka kya time hai?","OTHER"],
  ["hinglish","COD_NOT_READY","Cash ka scene nahi ban raha, COD se prepaid pe kar do","PREPAID"],
  ["hinglish","CUSTOMER_REFUSED","Aage se replies English mein dena please","SWITCH_LANGUAGE"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","Jo retry aapne suggest kiya tha uske liye meri taraf se haan hai","CONFIRM"],
  ["hinglish","COD_NOT_READY","Payment already ho gayi thi app pe, screenshot bhi hai","OTHER"],
  ["hinglish","CUSTOMER_REFUSED","Cancel karna hai ya nahi abhi sure nahi hu","OTHER"],
  ["hinglish","FUTURE_DELIVERY_REQUESTED","Updates wale msgs band mat karna pls","OTHER"]
]
```
