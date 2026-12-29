const base={house:'B-34',addressLine:'Cedar Lane, Coral Nagar',landmark:'Clock Tower',city:'Pune',pin:'411001'};
const line='B-34 Cedar Lane, Coral Nagar, near Clock Tower, 411001';
const hi={house:'7A',addressLine:'नील मार्ग, कमल नगर',landmark:'बैंक',pin:'411002',city:'Pune'};
const ta={house:'8/4',addressLine:'மலர் தெரு, அன்பு நகர்',landmark:'பள்ளி',pin:'411003',city:'Pune'};
const item=(language,turns,fields,outcome='address')=>({language,turns,fields,outcome});
export const cases=[
  item('en',[line,'yes'],base),
  item('en',[line,'yes but flat number is 14C','yes'],{...base,house:'14C'}),
  item('en',[line,'no','yes'],base,'unresolved'),
  item('en',['Flat B-34\nCedar Lane\nCoral Nagar','near Clock Tower','OTP 411001','yes'],{...base,pin:''},'unresolved'),
  item('hinglish',['ghar B-34, Cedar Lane, Coral Nagar','Clock Tower ke paas','411001','yes'],base),
  item('hinglish',[line,'pin galat hai, 411002 hai','yes'],{...base,pin:'411002'}),
  item('hinglish',[line,'pin 411002 ya 411003','yes'],{...base,pin:''},'unresolved'),
  item('hinglish',[line,'STOP','yes'],base,'opt_out'),
  item('hi',['मकान नंबर 7A','नील मार्ग, कमल नगर','बैंक के पास','पिन ४११००२','हाँ'],hi),
  item('hi',['7A नील मार्ग, कमल नगर, बैंक के पास, 499999','411002','yes'],hi),
  item('hi',['7A नील मार्ग, कमल नगर, बैंक के पास, 499999','yes'],{...hi,pin:'499999'},'unresolved'),
  item('hi',['मकान 7A, नील मार्ग, कमल नगर, near बैंक, pin 411002','landmark: मंदिर','yes'],{...hi,landmark:'मंदिर'}),
  item('ta',['வீட்டு எண் 8/4','மலர் தெரு, அன்பு நகர்','பள்ளி அருகில்','411003','yes'],ta),
  item('ta',['8/4 மலர் தெரு, அன்பு நகர், பள்ளி அருகே, 411003','STOP'],ta,'opt_out'),
  item('ta',['8/4 மலர் தெரு, அன்பு நகர், பள்ளி அருகே, 411003','பின் கோடு 411001','yes'],{...ta,pin:'411001'}),
  item('ta',['8/4 மலர் தெரு, அன்பு நகர், பள்ளி அருகே, 411003','நகரம் Chennai','yes'],{...ta,city:'Chennai'},'unresolved'),
];
