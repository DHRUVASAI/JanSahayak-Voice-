import {
  CaseStatus,
  CategoryOption,
  DocumentKey,
  GenderOption,
  IncomeBand,
  LocalizedText,
  OccupationOption,
  SupportedLanguage,
  TriState,
} from '../types/welfare';

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  'en',
  'hi',
  'te',
  'ta',
  'kn',
  'ml',
  'mr',
  'bn',
  'gu',
  'pa',
  'or',
];

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English (India)',
  hi: 'हिन्दी',
  te: 'తెలుగు',
  ta: 'தமிழ்',
  kn: 'ಕನ್ನಡ',
  ml: 'മലയാളം',
  mr: 'मराठी',
  bn: 'বাংলা',
  gu: 'ગુજરાતી',
  pa: 'ਪੰਜਾਬੀ',
  or: 'ଓଡ଼ିଆ',
};

export const LANGUAGE_SHORT_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी',
  te: 'తెలుగు',
  ta: 'தமிழ்',
  kn: 'ಕನ್ನಡ',
  ml: 'മലയാളം',
  mr: 'मराठी',
  bn: 'বাংলা',
  gu: 'ગુજરાતી',
  pa: 'ਪੰਜਾਬੀ',
  or: 'ଓଡ଼ିଆ',
};

export const LANGUAGE_SELECT_LABELS: Record<SupportedLanguage, string> = {
  en: 'English (India)',
  hi: 'हिन्दी (Hindi)',
  te: 'తెలుగు (Telugu)',
  ta: 'தமிழ் (Tamil)',
  kn: 'ಕನ್ನಡ (Kannada)',
  ml: 'മലയാളം (Malayalam)',
  mr: 'मराठी (Marathi)',
  bn: 'বাংলা (Bengali)',
  gu: 'ગુજરાતી (Gujarati)',
  pa: 'ਪੰਜਾਬੀ (Punjabi)',
  or: 'ଓଡ଼ିଆ (Odia)',
};

export const LANGUAGE_SPEECH_CODES: Record<SupportedLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  or: 'or-IN',
};

export function pickLocale(text: LocalizedText, lang: SupportedLanguage): string {
  return text[lang] ?? text.en;
}

export const DOCUMENT_LABELS: Record<DocumentKey, LocalizedText> = {
  aadhaar: {
    en: 'Aadhaar Card',
    hi: 'आधार कार्ड',
    te: 'ఆధార్ కార్డు',
    ta: 'ஆதார் அட்டை',
    kn: 'ಆಧಾರ್ ಕಾರ್ಡ್',
    ml: 'ആധാർ കാർഡ്',
    mr: 'आधार कार्ड',
    bn: 'আধার কার্ড',
    gu: 'આધાર કાર્ડ',
    pa: 'ਆਧਾਰ ਕਾਰਡ',
    or: 'ଆଧାର କାର୍ଡ',
  },
  ration_card: {
    en: 'Ration Card',
    hi: 'राशन कार्ड',
    te: 'రేషన్ కార్డు',
    ta: 'ரேஷன் அட்டை',
    kn: 'ರೇಷನ್ ಕಾರ್ಡ್',
    ml: 'റേഷൻ കാർഡ്',
    mr: 'रेशन कार्ड',
    bn: 'রেশন কার্ড',
    gu: 'રેશન કાર્ડ',
    pa: 'ਰਾਸ਼ਨ ਕਾਰਡ',
    or: 'ରାସନ କାର୍ଡ',
  },
  bank_account: {
    en: 'Bank Passbook / Account',
    hi: 'बैंक पासबुक / खाता',
    te: 'బ్యాంకు పాస్‌బుక్ / ఖాతా',
    ta: 'வங்கி கணக்குப் புத்தகம்',
    kn: 'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ / ಖಾತೆ',
    ml: 'ബാങ്ക് പാസ്‌ബുക്ക് / അക്കൗണ്ട്',
    mr: 'बँक पासबुक / खाते',
    bn: 'ব্যাঙ্ক পাসবুক / অ্যাকাউন্ট',
    gu: 'બેંક પાસબુક / ખાતું',
    pa: 'ਬੈਂਕ ਪਾਸਬੁੱਕ / ਖਾਤਾ',
    or: 'ବ୍ୟାଙ୍କ ପାସବୁକ୍ / ଖାତା',
  },
  land_papers: {
    en: 'Land Papers / Passbook',
    hi: 'ज़मीन के कागज़ / पासबुक',
    te: 'భూమి పత్రాలు / పట్టాదార్ పాస్‌బుక్',
    ta: 'நிலப் பட்டா / பத்திரம்',
    kn: 'ಭೂ ದಾಖಲೆಗಳು / ಪಹಣಿ',
    ml: 'ഭൂമി രേഖകൾ / പട്ടയം',
    mr: 'जमिनीचे कागदपत्रे / सातबारा',
    bn: 'জমির কাগজপত্র / পর্চা',
    gu: 'જમીનના કાગળો / ૭-૧૨',
    pa: 'ਜ਼ਮੀਨ ਦੇ ਕਾਗਜ਼ / ਫਰਦ',
    or: 'ଜମି ପଟ୍ଟା / କାଗଜପତ୍ର',
  },
  job_card: {
    en: 'MGNREGA Job Card',
    hi: 'मनरेगा जॉब कार्ड',
    te: 'ఉపాధి హామీ జాబ్ కార్డు',
    ta: '100 நாள் வேலை அட்டை',
    kn: 'ನರೇಗಾ ಜಾಬ್ ಕಾರ್ಡ್',
    ml: 'തൊഴിലുറപ്പ് ജോബ് കാർഡ്',
    mr: 'मनरेगा जॉब कार्ड',
    bn: '১০০ দিনের কাজের জব কার্ড',
    gu: 'મનરેગા જોબ કાર્ડ',
    pa: 'ਮਨਰੇਗਾ ਜੌਬ ਕਾਰਡ',
    or: 'ମନରେଗା ଜବ୍ କାର୍ଡ',
  },
  e_shram: {
    en: 'e-Shram Card',
    hi: 'ई-श्रम कार्ड',
    te: 'ఈ-శ్రమ్ కార్డు',
    ta: 'இ-ஷ்ரம் அட்டை',
    kn: 'ಇ-ಶ್ರಮ್ ಕಾರ್ಡ್',
    ml: 'ഇ-ശ്രം കാർഡ്',
    mr: 'ई-श्रम कार्ड',
    bn: 'ই-শ্রম কার্ড',
    gu: 'ઈ-શ્રમ કાર્ડ',
    pa: 'ਈ-ਸ਼੍ਰਮ ਕਾਰਡ',
    or: 'ଇ-ଶ୍ରମ କାର୍ଡ',
  },
  ayushman: {
    en: 'Ayushman Health Card',
    hi: 'आयुष्मान स्वास्थ्य कार्ड',
    te: 'ఆయుష్మాన్ ఆరోగ్య కార్డు',
    ta: 'ஆயுஷ்மான் மருத்துவ அட்டை',
    kn: 'ಆಯುಷ್ಮಾನ್ ಆರೋಗ್ಯ ಕಾರ್ಡ್',
    ml: 'ആയുഷ്മാൻ ആരോഗ്യ കാർഡ്',
    mr: 'आयुष्मान आरोग्य कार्ड',
    bn: 'আয়ুষ্মান স্বাস্থ্য কার্ড',
    gu: 'આયુષ્માન આરોગ્ય કાર્ડ',
    pa: 'ਆਯੁਸ਼ਮਾਨ ਸਿਹਤ ਕਾਰਡ',
    or: 'ଆୟୁଷ୍ମାନ ସ୍ୱାସ୍ଥ୍ୟ କାର୍ଡ',
  },
  lpg: {
    en: 'LPG Gas Booklet',
    hi: 'एलपीजी गैस कॉपी',
    te: 'ఎల్‌పీజీ గ్యాస్ పుస్తకం',
    ta: 'சமையல் எரிவாயு புத்தகம்',
    kn: 'ಎಲ್‌ಪಿಜಿ ಗ್ಯಾಸ್ ಪುಸ್ತಕ',
    ml: 'എൽപിജി ഗ്യാസ് ബുക്ക്',
    mr: 'एलपीजी गॅस पुस्तिका',
    bn: 'এলপিজি গ্যাস বই',
    gu: 'એલપીજી ગેસ બુક',
    pa: 'ਐਲਪੀਜੀ ਗੈਸ ਕਾਪੀ',
    or: 'ଏଲପିଜି ଗ୍ୟାସ୍ ବହି',
  },
};

export const OCCUPATION_LABELS: Record<OccupationOption, LocalizedText> = {
  farmer: {
    en: 'Farmer',
    hi: 'किसान',
    te: 'రైతు',
    ta: 'விவசாயி',
    kn: 'ರೈತ',
    ml: 'കർഷകൻ',
    mr: 'शेतकरी',
    bn: 'কৃষক',
    gu: 'ખેડૂત',
    pa: 'ਕਿਸਾਨ',
    or: 'ଚାଷୀ',
  },
  wage_worker: {
    en: 'Wage Worker',
    hi: 'मज़दूर / श्रमिक',
    te: 'కూలీ / కార్మికుడు',
    ta: 'கூலித் தொழிலாளி',
    kn: 'ದಿನಗೂಲಿ ಕಾರ್ಮಿಕ',
    ml: 'ദിവസവേതന തൊഴിലാളി',
    mr: 'मजूर / कामगार',
    bn: 'দিনমজুর / শ্রমিক',
    gu: 'મજૂર / શ્રમિક',
    pa: 'ਮਜ਼ਦੂਰ / ਕਾਮਾ',
    or: 'ଶ୍ରମିକ / ମଜୁରିଆ',
  },
  street_vendor: {
    en: 'Street Vendor',
    hi: 'स्ट्रीट वेंडर / रेहड़ी-पटरी',
    te: 'వీధి వ్యాపారి',
    ta: 'தெருவோர வியாபாரி',
    kn: 'ಬೀದಿ ವ್ಯಾಪಾರಿ',
    ml: 'തെരുവ് കച്ചവടക്കാരൻ',
    mr: 'फेरीवाला',
    bn: 'রাস্তার হকার',
    gu: 'ફેરિયા / લારીવાળા',
    pa: 'ਰੇਹੜੀ-ਫੜ੍ਹੀ ਵਾਲਾ',
    or: 'ରାସ୍ତାକଡ଼ ବେପାରୀ',
  },
  homemaker: {
    en: 'Homemaker',
    hi: 'गृहिणी',
    te: 'గృహిణి',
    ta: 'இல்லத்தரசி',
    kn: 'ಗೃಹಿಣಿ',
    ml: 'വീട്ടമ്മ',
    mr: 'गृहिणी',
    bn: 'গৃহবধূ',
    gu: 'ગૃહિણી',
    pa: 'ਘਰੇਲੂ ਔਰਤ',
    or: 'ଗୃହିଣୀ',
  },
  artisan: {
    en: 'Artisan / Craftsperson',
    hi: 'कारीगर / शिल्पकार',
    te: 'చేతివృత్తి కళాకారుడు',
    ta: 'கைவினைக் கலைஞர்',
    kn: 'ಕುಶಲಕರ್ಮಿ',
    ml: 'കരകൗശല തൊഴിലാളി',
    mr: 'कारागीर',
    bn: 'কারিগর / শিল্পী',
    gu: 'કારીગર',
    pa: 'ਕਾਰੀਗਰ',
    or: 'କାରିଗର',
  },
  small_business: {
    en: 'Small Business',
    hi: 'छोटा व्यापार',
    te: 'చిన్న వ్యాపారం',
    ta: 'சிறு வணிகம்',
    kn: 'ಸಣ್ಣ ವ್ಯಾಪಾರ',
    ml: 'ചെറുകിട വ്യാപാരം',
    mr: 'छोटा व्यवसाय',
    bn: 'ছোট ব্যবসা',
    gu: 'નાનો વ્યવસાય',
    pa: 'ਛੋਟਾ ਕਾਰੋਬਾਰ',
    or: 'ଛୋଟ ବ୍ୟବସାୟ',
  },
  student: {
    en: 'Student',
    hi: 'छात्र / छात्रा',
    te: 'విద్యార్థి',
    ta: 'மாணவர்',
    kn: 'ವಿದ್ಯಾರ್ಥಿ',
    ml: 'വിദ്യാർത്ഥി',
    mr: 'विद्यार्थी',
    bn: 'ছাত্র / ছাত্রী',
    gu: 'વિદ્યાર્થી',
    pa: 'ਵਿਦਿਆਰਥੀ',
    or: 'ଛାତ୍ର / ଛାତ୍ରୀ',
  },
  senior_retired: {
    en: 'Senior / Retired',
    hi: 'वरिष्ठ / सेवानिवृत्त',
    te: 'సీనియర్ / విశ్రాంత',
    ta: 'மூத்த குடிமகன்',
    kn: 'ಹಿರಿಯ ನಾಗರಿಕ',
    ml: 'മുതിർന്ന പൗരൻ',
    mr: 'ज्येष्ठ नागरिक',
    bn: 'প্রবীণ নাগরিক',
    gu: 'વરિષ્ઠ નાગરિક',
    pa: 'ਬਜ਼ੁਰਗ / ਸੇਵਾਮੁਕਤ',
    or: 'ବରିଷ୍ଠ ନାଗରିକ',
  },
  unknown: {
    en: 'Not sure (agent will verify)',
    hi: 'पता नहीं (एजेंट घर पर जांचेंगे)',
    te: 'తెలియదు (ఏజెంట్ ఇంటి వద్ద తనిఖీ చేస్తారు)',
    ta: 'தெரியாது (முகவர் வீட்டில் சரிபார்ப்பார்)',
    kn: 'ಗೊತ್ತಿಲ್ಲ (ಏಜೆಂಟ್ ಮನೆಯಲ್ಲಿ ಪರಿಶೀಲಿಸುತ್ತಾರೆ)',
    ml: 'അറിയില്ല (ഏജന്റ് വീട്ടിൽ പരിശോധിക്കും)',
    mr: 'माहित नाही (एजंट घरी तपासतील)',
    bn: 'জানি না (এজেন্ট বাড়িতে যাচাই করবেন)',
    gu: 'ખબર નથી (એજન્ટ ઘરે ચકાસશે)',
    pa: 'ਪਤਾ ਨਹੀਂ (ਏਜੰਟ ਘਰ ਆ ਕੇ ਜਾਂਚੇਗਾ)',
    or: 'ଜଣା ନାହିଁ (ଏଜେଣ୍ଟ ଘରେ ଯାଞ୍ଚ କରିବେ)',
  },
};

export const GENDER_LABELS: Record<GenderOption, LocalizedText> = {
  male: {
    en: 'Man',
    hi: 'पुरुष',
    te: 'పురుషుడు',
    ta: 'ஆண்',
    kn: 'ಪುರುಷ',
    ml: 'പുരുഷൻ',
    mr: 'पुरुष',
    bn: 'পুরুষ',
    gu: 'પુરુષ',
    pa: 'ਪੁਰਸ਼',
    or: 'ପୁରୁଷ',
  },
  female: {
    en: 'Woman',
    hi: 'महिला',
    te: 'మహిళ',
    ta: 'பெண்',
    kn: 'ಮಹಿಳೆ',
    ml: 'സ്ത്രീ',
    mr: 'महिला',
    bn: 'মহিলা',
    gu: 'મહિલા',
    pa: 'ਔਰਤ',
    or: 'ମହିଳା',
  },
  other: {
    en: 'Other / Prefer another option',
    hi: 'अन्य',
    te: 'ఇతర',
    ta: 'மற்றவை',
    kn: 'ಇತರೆ',
    ml: 'മറ്റുള്ളവ',
    mr: 'इतर',
    bn: 'অন্যান্য',
    gu: 'અન્ય',
    pa: 'ਹੋਰ',
    or: 'ଅନ୍ୟାନ୍ୟ',
  },
  unknown: {
    en: 'Prefer not to say',
    hi: 'बताना नहीं चाहते',
    te: 'చెప్పడానికి ఇష్టపడరు',
    ta: 'சொல்ல விரும்பவில்லை',
    kn: 'ಹೇಳಲು ಇಷ್ಟಪಡುವುದಿಲ್ಲ',
    ml: 'പറയാൻ ആഗ്രഹിക്കുന്നില്ല',
    mr: 'सांगायचे नाही',
    bn: 'বলতে চাই না',
    gu: 'કહેવા માંગતા નથી',
    pa: 'ਦੱਸਣਾ ਨਹੀਂ ਚਾਹੁੰਦੇ',
    or: 'କହିବାକୁ ଚାହୁଁନାହାନ୍ତି',
  },
};

export const INCOME_LABELS: Record<IncomeBand, LocalizedText> = {
  low: {
    en: 'Low income',
    hi: 'कम आय',
    te: 'తక్కువ ఆదాయం',
    ta: 'குறைந்த வருமானம்',
    kn: 'ಕಡಿಮೆ ಆದಾಯ',
    ml: 'കുറഞ്ഞ വരുമാനം',
    mr: 'कमी उत्पन्न',
    bn: 'কম আয়',
    gu: 'ઓછી આવક',
    pa: 'ਘੱਟ ਆਮਦਨ',
    or: 'କମ୍ ଆୟ',
  },
  medium: {
    en: 'Medium income',
    hi: 'मध्यम आय',
    te: 'మధ్యస్థ ఆదాయం',
    ta: 'நடுத்தர வருமானம்',
    kn: 'ಮಧ್ಯಮ ಆದಾಯ',
    ml: 'ഇടത്തരം വരുമാനം',
    mr: 'मध्यम उत्पन्न',
    bn: 'মাঝারি আয়',
    gu: 'મધ્યમ આવક',
    pa: 'ਦਰਮਿਆਨੀ ਆਮਦਨ',
    or: 'ମଧ୍ୟମ ଆୟ',
  },
  higher: {
    en: 'Higher income',
    hi: 'अधिक आय',
    te: 'అधिक ఆదాయం',
    ta: 'அதிக வருமானம்',
    kn: 'ಹೆಚ್ಚಿನ ಆದಾಯ',
    ml: 'ഉയർന്ന വരുമാനം',
    mr: 'जास्त उत्पन्न',
    bn: 'বেশি আয়',
    gu: 'વધુ આવક',
    pa: 'ਵੱਧ ਆਮਦਨ',
    or: 'ଅଧିକ ଆୟ',
  },
  unknown: {
    en: 'Not sure (agent will verify)',
    hi: 'पता नहीं (एजेंट घर पर जांचेंगे)',
    te: 'తెలియదు (ఏజెంట్ ఇంటి వద్ద తనిఖీ చేస్తారు)',
    ta: 'தெரியாது (முகவர் வீட்டில் சரிபார்ப்பார்)',
    kn: 'ಗೊತ್ತಿಲ್ಲ (ಏಜೆಂಟ್ ಮನೆಯಲ್ಲಿ ಪರಿಶೀಲಿಸುತ್ತಾರೆ)',
    ml: 'അറിയില്ല (ഏജന്റ് വീട്ടിൽ പരിശോധിക്കും)',
    mr: 'माहित नाही (एजंट घरी तपासतील)',
    bn: 'জানি না (এজেন্ট বাড়িতে যাচাই করবেন)',
    gu: 'ખબર નથી (એજન્ટ ઘરે ચકાસશે)',
    pa: 'ਪਤਾ ਨਹੀਂ (ਏਜੰਟ ਘਰ ਆ ਕੇ ਜਾਂਚੇਗਾ)',
    or: 'ଜଣା ନାହିଁ (ଏଜେଣ୍ଟ ଘରେ ଯାଞ୍ଚ କରିବେ)',
  },
};

export const CATEGORY_LABELS: Record<CategoryOption, LocalizedText> = {
  sc: { en: 'SC', hi: 'अनुसूचित जाति (SC)', te: 'ఎస్సీ (SC)', ta: 'SC', kn: 'SC', ml: 'SC', mr: 'SC', bn: 'SC', gu: 'SC', pa: 'SC', or: 'SC' },
  st: { en: 'ST', hi: 'अनुसूचित जनजाति (ST)', te: 'ఎస్టీ (ST)', ta: 'ST', kn: 'ST', ml: 'ST', mr: 'ST', bn: 'ST', gu: 'ST', pa: 'ST', or: 'ST' },
  obc: { en: 'OBC', hi: 'अन्य पिछड़ा वर्ग (OBC)', te: 'ఓబీసీ (OBC)', ta: 'OBC', kn: 'OBC', ml: 'OBC', mr: 'OBC', bn: 'OBC', gu: 'OBC', pa: 'OBC', or: 'OBC' },
  minority: { en: 'Minority', hi: 'अल्पसंख्यक (Minority)', te: 'మైనారిటీ', ta: 'சிறுபான்மையினர்', kn: 'ಅಲ್ಪಸಂಖ್ಯಾತ', ml: 'ന്യൂനപക്ഷം', mr: 'अल्पसंख्याक', bn: 'সংখ্যালঘু', gu: 'લઘુમતી', pa: 'ਘੱਟਗਿਣਤੀ', or: 'ସଂଖ୍ୟାଲଘୁ' },
  general: { en: 'General', hi: 'सामान्य (General)', te: 'జనరల్', ta: 'பொது', kn: 'ಸಾಮಾನ್ಯ', ml: 'ജനറൽ', mr: 'सर्वसाधारण', bn: 'সাধারণ', gu: 'સામાન્ય', pa: 'ਜਨਰਲ', or: 'ସାଧାରଣ' },
  prefer_not_to_say: { en: 'Prefer not to say', hi: 'बताना नहीं चाहते', te: 'చెప్పడానికి ఇష్టపడరు', ta: 'சொல்ல விரும்பவில்லை', kn: 'ಹೇಳಲು ಇಷ್ಟಪಡುವುದಿಲ್ಲ', ml: 'പറയാൻ ആഗ്രഹിക്കുന്നില്ല', mr: 'सांगायचे नाही', bn: 'বলতে চাই না', gu: 'કહેવા માંગતા નથી', pa: 'ਦੱਸਣਾ ਨਹੀਂ ਚਾਹੁੰਦੇ', or: 'କହିବାକୁ ଚାହୁଁନାହାନ୍ତି' },
  unknown: { en: 'Not sure (agent will verify)', hi: 'पता नहीं (एजेंट घर पर जांचेंगे)', te: 'తెలియదు (ఏజెంట్ ఇంటి వద్ద తనిఖీ చేస్తారు)', ta: 'தெரியாது', kn: 'ಗೊತ್ತಿಲ್ಲ', ml: 'അറിയില്ല', mr: 'माहित नाही', bn: 'জানি না', gu: 'ખબર નથી', pa: 'ਪਤਾ ਨਹੀਂ', or: 'ଜଣା ନାହିଁ' },
};

export const TRISTATE_LABELS: Record<TriState, LocalizedText> = {
  yes: { en: 'Yes', hi: 'हाँ', te: 'అవును', ta: 'ஆம்', kn: 'ಹೌದು', ml: 'അതെ', mr: 'होय', bn: 'হ্যাঁ', gu: 'હા', pa: 'ਹਾਂ', or: 'ହଁ' },
  no: { en: 'No', hi: 'नहीं', te: 'కాదు', ta: 'இல்லை', kn: 'ಇಲ್ಲ', ml: 'ഇല്ല', mr: 'नाही', bn: 'না', gu: 'ના', pa: 'ਨਹੀਂ', or: 'ନା' },
  unknown: {
    en: 'Not sure (agent will verify at home)',
    hi: 'पता नहीं (एजेंट घर पर जांचेंगे)',
    te: 'తెలియదు (ఏజెంట్ ఇంటి వద్ద తనిఖీ చేస్తారు)',
    ta: 'தெரியாது (முகவர் வீட்டில் சரிபார்ப்பார்)',
    kn: 'ಗೊತ್ತಿಲ್ಲ (ಏಜೆಂಟ್ ಮನೆಯಲ್ಲಿ ಪರಿಶೀಲಿಸುತ್ತಾರೆ)',
    ml: 'അറിയില്ല (ഏജന്റ് വീട്ടിൽ പരിശോധിക്കും)',
    mr: 'माहित नाही (एजंट घरी तपासतील)',
    bn: 'জানি না (এজেন্ট বাড়িতে যাচাই করবেন)',
    gu: 'ખબર નથી (એજન્ટ ઘરે ચકાસશે)',
    pa: 'ਪਤਾ ਨਹੀਂ (ਏਜੰਟ ਘਰ ਆ ਕੇ ਜਾਂਚੇਗਾ)',
    or: 'ଜଣା ନାହିଁ (ଏଜେଣ୍ଟ ଘରେ ଯାଞ୍ଚ କରିବେ)',
  },
};

export const STAGE_TITLES: Record<number, string> = {
  0: 'Safety Promise',
  1: '8 Core Questions',
  2: 'Age Routing & Matching',
  3: 'Near-Miss Check',
  4: 'Papers & Shortlist',
  5: 'Decided Work',
  6: 'Post-Visit Updates',
};

export const PROMPTS = {
  greeting: {
    en: 'Namaste! I am JanSahayak Voice — no app, no reading, and no typing needed. In this one call, I will find your eligible government schemes and book a local village agent home visit. I will never ask for your Aadhaar number, OTP, or bank details. Shall we begin?',
    hi: 'नमस्ते! मैं जनसहायक वॉयस हूँ — कोई ऐप, पढ़ना या टाइप करना जरूरी नहीं। इस एक कॉल में मैं आपकी पात्र सरकारी योजनाएं खोजकर स्थानीय ग्राम एजेंट की विजिट बुक करूंगा। मैं कभी आधार नंबर, ओटीपी या बैंक विवरण नहीं मांगूंगा। शुरू करें?',
    te: 'నమస్కారం! నేను జనసహాయక్ వాయిస్ — యాప్, చదవడం లేదా టైపింగ్ అవసరం లేదు. ఈ ఒక్క కాల్‌లోనే మీ అర్హత గల ప్రభుత్వ పథకాలను గుర్తించి గ్రామ ఏజెంట్ సందర్శన బుక్ చేస్తాను. ఆధార్ నంబర్, ఓటీపీ లేదా బ్యాంకు వివరాలు ఎప్పుడూ అడగను. మొదలుపెట్టవచ్చా?',
    ta: 'வணக்கம்! நான் ஜனசகாயக் வாய்ஸ். உங்கள் தகுதியான அரசு திட்டங்களைக் கண்டறிந்து கிராம முகவர் வருகையை முன்பதிவு செய்வேன். ஆதார் எண், OTP அல்லது வங்கி விவரங்கள் கேட்க மாட்டேன். தொடங்கலாமா?',
    kn: 'ನಮಸ್ಕಾರ! ನಾನು ಜನಸಹಾಯಕ್ ವಾಯ್ಸ್. ನಿಮ್ಮ ಅರ್ಹ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ ಗ್ರಾಮ ಏಜೆಂಟ್ ಭೇಟಿ ನಿಗದಿಪಡಿಸುತ್ತೇನೆ. ಆಧಾರ್ ಸಂಖ್ಯೆ, ಒಟಿಪಿ ಅಥವಾ ಬ್ಯಾಂಕ್ ವಿವರ ಕೇಳುವುದಿಲ್ಲ. ಪ್ರಾರಂಭಿಸೋಣವೇ?',
    ml: 'നമസ്കാരം! ഞാൻ ജനസഹായക് വോയ്‌സ്. നിങ്ങൾക്ക് അർഹതയുള്ള സർക്കാർ പദ്ധതികൾ കണ്ടെത്തി ഏജന്റ് സന്ദർശനം ബുക്ക് ചെയ്യും. ആധാർ നമ്പർ, ഒടിപി, ബാങ്ക് വിവരങ്ങൾ ചോദിക്കില്ല. തുടങ്ങാമോ?',
    mr: 'नमस्कार! मी जनसहायक व्हॉइस आहे. मी तुमच्या पात्र सरकारी योजना शोधून ग्राम एजंटची भेट बुक करेन. आधार क्रमांक, ओटीपी किंवा बँक तपशील कधीच विचारणार नाही. सुरू करूया का?',
    bn: 'নমস্কার! আমি জনসহায়ক ভয়েস। আমি আপনার যোগ্য সরকারি প্রকল্প খুঁজে গ্রাম এজেন্টের ভিজিট বুক করব। আধার নম্বর, ওটিপি বা ব্যাঙ্ক বিবরণ কখনো চাইব না। শুরু করব?',
    gu: 'નમસ્તે! હું જનસહાયક વોઇસ છું. હું તમારી પાત્ર સરકારી યોજનાઓ શોધીને ગામ એજન્ટની મુલાકાત બુક કરીશ. આધાર નંબર, OTP કે બેંક વિગતો ક્યારેય પૂછીશ નહીં. શરૂ કરીએ?',
    pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਜਨਸਹਾਇਕ ਵੌਇਸ ਹਾਂ। ਮੈਂ ਤੁਹਾਡੀਆਂ ਯੋਗ ਸਰਕਾਰੀ ਸਕੀਮਾਂ ਲੱਭ ਕੇ ਪਿੰਡ ਏਜੰਟ ਦੀ ਫੇਰੀ ਬੁੱਕ ਕਰਾਂਗਾ। ਆਧਾਰ ਨੰਬਰ, ਓਟੀਪੀ ਜਾਂ ਬੈਂਕ ਵੇਰਵਾ ਕਦੇ ਨਹੀਂ ਮੰਗਾਂਗਾ। ਸ਼ੁਰੂ ਕਰੀਏ?',
    or: 'ନମସ୍କାର! ମୁଁ ଜନସହାୟକ ଭଏସ୍। ମୁଁ ଆପଣଙ୍କ ଯୋଗ୍ୟ ସରକାରୀ ଯୋଜନା ଖୋଜି ଗ୍ରାମ ଏଜେଣ୍ଟ ଭେଟ ବୁକ୍ କରିବି। ଆଧାର ନମ୍ବର, ଓଟିପି କିମ୍ବା ବ୍ୟାଙ୍କ ବିବରଣୀ କେବେ ମାଗିବି ନାହିଁ। ଆରମ୍ଭ କରିବା କି?',
  } as LocalizedText,

  piiWarning: {
    en: 'Please never share your Aadhaar number, OTP, or bank details on the phone — only show them in person to your verified village agent.',
    hi: 'कृपया फोन पर कभी भी आधार नंबर, ओटीपी या बैंक विवरण न बताएं — इन्हें केवल घर आने वाले सत्यापित ग्राम एजेंट को ही दिखाएं।',
    te: 'దయచేసి ఫోన్‌లో ఆధార్ నంబర్, ఓటీపీ లేదా బ్యాంకు వివరాలు చెప్పకండి — ఇంటికి వచ్చే ధృవీకరించబడిన ఏజెంట్‌కు మాత్రమే చూపించండి.',
    ta: 'தயவுசெய்து தொலைபேசியில் ஆதார் எண், OTP அல்லது வங்கி விவரங்களைப் பகிர வேண்டாம் — நேரில் வரும் முகவரிடம் மட்டுமே காட்டுங்கள்.',
    kn: 'ದಯವಿಟ್ಟು ಫೋನ್‌ನಲ್ಲಿ ಆಧಾರ್ ಸಂಖ್ಯೆ, ಒಟಿಪಿ ಅಥವಾ ಬ್ಯಾಂಕ್ ವಿವರ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ — ಮನೆಗೆ ಬರುವ ಏಜೆಂಟ್‌ಗೆ ಮಾತ್ರ ತೋರಿಸಿ.',
    ml: 'ഫോണിൽ ആധാർ നമ്പർ, ഒടിപി, ബാങ്ക് വിവരങ്ങൾ പങ്കിടരുത് — വീട്ടിൽ വരുന്ന ഏജന്റിനെ മാത്രം നേരിട്ട് കാണിക്കുക.',
    mr: 'कृपया फोनवर आधार क्रमांक, ओटीपी किंवा बँक तपशील सांगू नका — ते फक्त घरी येणाऱ्या सत्यापित एजंटलाच दाखवा.',
    bn: 'ফোনে কখনোই আধার নম্বর, ওটিপি বা ব্যাঙ্কের বিবরণ দেবেন না — শুধু বাড়িতে আসা যাচাইকৃত এজেন্টকে দেখান।',
    gu: 'ફોન પર ક્યારેય આધાર નંબર, OTP કે બેંક વિગતો આપશો નહીં — ફક્ત ઘરે આવતા ચકાસાયેલ એજન્ટને બતાવો.',
    pa: 'ਫ਼ੋਨ ਉੱਤੇ ਕਦੇ ਵੀ ਆਧਾਰ ਨੰਬਰ, ਓਟੀਪੀ ਜਾਂ ਬੈਂਕ ਵੇਰਵਾ ਨਾ ਦੱਸੋ — ਸਿਰਫ਼ ਘਰ ਆਉਣ ਵਾਲੇ ਪ੍ਰਮਾਣਿਤ ਏਜੰਟ ਨੂੰ ਦਿਖਾਓ।',
    or: 'ଫୋନରେ କେବେବି ଆଧାର ନମ୍ବର, ଓଟିପି କିମ୍ବା ବ୍ୟାଙ୍କ ବିବରଣୀ ଦିଅନ୍ତୁ ନାହିଁ — କେବଳ ଘରକୁ ଆସୁଥିବା ଏଜେଣ୍ଟଙ୍କୁ ଦେଖାନ୍ତୁ।',
  } as LocalizedText,

  noiseFirst: {
    en: 'The line sounds noisy. Could you please repeat that once slowly?',
    hi: 'लाइन में शोर है। कृपया एक बार फिर से बताएं?',
    te: 'లైన్‌లో శబ్దం వస్తోంది. దయచేసి ఒక్కసారి మళ్లీ చెప్పగలరా?',
    ta: 'இணைப்பில் சத்தம் உள்ளது. மீண்டும் ஒருமுறை சொல்ல முடியுமா?',
    kn: 'ಲೈನ್‌ನಲ್ಲಿ ಶಬ್ದವಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಬಹುದೇ?',
    ml: 'ലൈനിൽ ശബ്ദമുണ്ട്. ഒരിക്കൽ കൂടി പറയാമോ?',
    mr: 'लाइनवर आवाज आहे. कृपया पुन्हा एकदा सांगाल का?',
    bn: 'লাইনে শব্দ হচ্ছে। আর একবার বলবেন?',
    gu: 'લાઇનમાં અવાજ છે. ફરી એકવાર કહેશો?',
    pa: 'ਲਾਈਨ ਵਿੱਚ ਸ਼ੋਰ ਹੈ। ਇੱਕ ਵਾਰ ਫਿਰ ਦੱਸੋਗੇ?',
    or: 'ଲାଇନରେ ଶବ୍ଦ ହେଉଛି। ଆଉ ଥରେ କହିବେ କି?',
  } as LocalizedText,

  noiseSecondOffer: {
    en: 'The line is still noisy. Would you like a callback later, or should I connect you to a human agent right now with everything you shared?',
    hi: 'लाइन में अभी भी शोर है। क्या आप बाद में कॉलबैक चाहते हैं, या मैं अभी आपको मानव एजेंट से जोड़ दूँ?',
    te: 'లైన్‌లో ఇంకా శబ్దం ఉంది. తర్వాత కాల్ చేయమంటారా, లేదా ఇప్పుడే మానవ ఏజెంట్‌కు బదిలీ చేయమంటారా?',
    ta: 'இணைப்பில் இன்னும் சத்தம் உள்ளது. பிறகு அழைக்கலாமா, அல்லது இப்போது மனித முகவரிடம் இணைக்கலாமா?',
    kn: 'ಲೈನ್‌ನಲ್ಲಿ ಇನ್ನೂ ಶಬ್ದವಿದೆ. ನಂತರ ಕರೆ ಮಾಡಲೇ, ಅಥವಾ ಈಗ ಮಾನವ ಏಜೆಂಟ್‌ಗೆ ವರ್ಗಾಯಿಸಲೇ?',
    ml: 'ലൈനിൽ ഇപ്പോഴും ശബ്ദമുണ്ട്. പിന്നീട് വിളിക്കണോ, അതോ മനുഷ്യ ഏജന്റിലേക്ക് മാറ്റണോ?',
    mr: 'लाइनवर अजूनही आवाज आहे. नंतर कॉल करू का, की मानवी एजंटकडे जोडू?',
    bn: 'লাইনে এখনো শব্দ আছে। পরে কলব্যাক চান, নাকি এখনই মানব এজেন্টের কাছে স্থানান্তর করব?',
    gu: 'લાઇનમાં હજુ અવાજ છે. પછી કોલબેક જોઈએ છે, કે અત્યારે માનવ એજન્ટને જોડું?',
    pa: 'ਲਾਈਨ ਵਿੱਚ ਅਜੇ ਵੀ ਸ਼ੋਰ ਹੈ। ਬਾਅਦ ਵਿੱਚ ਕਾਲਬੈਕ ਚਾਹੀਦੀ ਹੈ, ਜਾਂ ਮਨੁੱਖੀ ਏਜੰਟ ਨਾਲ ਜੋੜਾਂ?',
    or: 'ଲାଇନରେ ଏବେ ବି ଶବ୍ଦ ଅଛି। ପରେ କଲବ୍ୟାକ୍ ଚାହୁଁଛନ୍ତି କି, ନା ମାନବ ଏଜେଣ୍ଟଙ୍କୁ ଯୋଡ଼ିବି?',
  } as LocalizedText,

  humanEscalationDone: {
    en: 'Connecting you to a human JanSahayak operator now. I have shared your answers so you will not have to repeat anything.',
    hi: 'मैं अभी आपको मानव एजेंट से जोड़ रहा हूँ। आपके सभी जवाब उन्हें भेज दिए गए हैं ताकि आपको दोबारा न बताना पड़े।',
    te: 'మిమ్మల్ని ఇప్పుడే మానవ ఆపరేటర్‌కు బదిలీ చేస్తున్నాను. మీ సమాధానాలు అన్నీ వారికి పంపాను.',
    ta: 'உங்களை இப்போது மனித முகவரிடம் இணைக்கிறேன். உங்கள் தகவல்கள் அனைத்தும் அனுப்பப்பட்டுள்ளன.',
    kn: 'ನಿಮ್ಮನ್ನು ಈಗ ಮಾನವ ಏಜೆಂಟ್‌ಗೆ ವರ್ಗಾಯಿಸುತ್ತಿದ್ದೇನೆ. ನಿಮ್ಮ ಎಲ್ಲಾ ಉತ್ತರಗಳನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ.',
    ml: 'നിങ്ങളെ ഇപ്പോൾ മനുഷ്യ ഓപ്പറേറ്ററിലേക്ക് മാറ്റുകയാണ്. നിങ്ങളുടെ ഉത്തരങ്ങൾ അയച്ചിട്ടുണ്ട്.',
    mr: 'मी तुम्हाला आता मानवी ऑपरेटरकडे जोडत आहे. तुमची सर्व उत्तरे त्यांना पाठवली आहेत.',
    bn: 'আপনাকে এখনই মানব অপারেটরের কাছে স্থানান্তর করছি। আপনার সব উত্তর পাঠানো হয়েছে।',
    gu: 'તમને અત્યારે માનવ ઓપરેટર સાથે જોડી રહ્યો છું. તમારા બધા જવાબો મોકલી દેવાયા છે.',
    pa: 'ਤੁਹਾਨੂੰ ਹੁਣੇ ਮਨੁੱਖੀ ਆਪਰੇਟਰ ਨਾਲ ਜੋੜ ਰਿਹਾ ਹਾਂ। ਤੁਹਾਡੇ ਸਾਰੇ ਜਵਾਬ ਭੇਜ ਦਿੱਤੇ ਗਏ ਹਨ।',
    or: 'ଆପଣଙ୍କୁ ବର୍ତ୍ତମାନ ମାନବ ଅପରେଟରଙ୍କ ପାଖକୁ ସ୍ଥାନାନ୍ତର କରୁଛି। ଆପଣଙ୍କ ସମସ୍ତ ଉତ୍ତର ପଠାଯାଇଛି।',
  } as LocalizedText,

  callbackScheduled: {
    en: 'Understood. We saved your progress and can call back later, or just speak whenever you are ready.',
    hi: 'ठीक है। हमने आपकी जानकारी सहेज ली है। आप जब चाहें आगे बोल सकते हैं।',
    te: 'సరే అండి. మీ వివరాలు భద్రపరిచాము, మీరు సిద్ధంగా ఉన్నప్పుడు మాట్లాడవచ్చు.',
  } as LocalizedText,

  questions: {
    Q1_AGE: {
      en: 'How old are you?',
      hi: 'आपकी उम्र कितनी है?',
      te: 'మీ వయస్సు ఎంత?',
      ta: 'உங்கள் வயது என்ன?',
      kn: 'ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು?',
      ml: 'നിങ്ങളുടെ പ്രായം എത്രയാണ്?',
      mr: 'तुमचे वय किती आहे?',
      bn: 'আপনার বয়স কত?',
      gu: 'તમારી ઉંમર કેટલી છે?',
      pa: 'ਤੁਹਾਡੀ ਉਮਰ ਕਿੰਨੀ ਹੈ?',
      or: 'ଆପଣଙ୍କ ବୟସ କେତେ?',
    },
    Q2_GENDER: {
      en: 'Are you a man or a woman?',
      hi: 'आप पुरुष हैं या महिला?',
      te: 'మీరు పురుషుడా లేక మహిళా?',
      ta: 'நீங்கள் ஆணா அல்லது பெண்ணா?',
      kn: 'ನೀವು ಪುರುಷರೇ ಅಥವಾ ಮಹಿಳೆಯೇ?',
      ml: 'നിങ്ങൾ പുരുഷനാണോ സ്ത്രീയാണോ?',
      mr: 'तुम्ही पुरुष आहात की महिला?',
      bn: 'আপনি কি পুরুষ নাকি মহিলা?',
      gu: 'તમે પુરુષ છો કે મહિલા?',
      pa: 'ਤੁਸੀਂ ਪੁਰਸ਼ ਹੋ ਜਾਂ ਔਰਤ?',
      or: 'ଆପଣ ପୁରୁଷ ନା ମହିଳା?',
    },
    Q3_LOCATION: {
      en: 'Which village, district, and state do you live in?',
      hi: 'आप किस गाँव, ज़िले और राज्य में रहते हैं?',
      te: 'మీరు ఏ గ్రామం, జిల్లా మరియు రాష్ట్రంలో ఉంటారు?',
      ta: 'நீங்கள் எந்த கிராமம், மாவட்டம் மற்றும் மாநிலத்தில் வசிக்கிறீர்கள்?',
      kn: 'ನೀವು ಯಾವ ಗ್ರಾಮ, ಜಿಲ್ಲೆ ಮತ್ತು ರಾಜ್ಯದಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ?',
      ml: 'നിങ്ങൾ ഏത് ഗ്രാമം, ജില്ല, സംസ്ഥാനത്താണ് താമസിക്കുന്നത്?',
      mr: 'तुम्ही कोणत्या गावात, जिल्ह्यात आणि राज्यात राहता?',
      bn: 'আপনি কোন গ্রাম, জেলা ও রাজ্যে থাকেন?',
      gu: 'તમે કયા ગામ, જિલ્લા અને રાજ્યમાં રહો છો?',
      pa: 'ਤੁਸੀਂ ਕਿਸ ਪਿੰਡ, ਜ਼ਿਲ੍ਹੇ ਅਤੇ ਰਾਜ ਵਿੱਚ ਰਹਿੰਦੇ ਹੋ?',
      or: 'ଆପଣ କେଉଁ ଗ୍ରାମ, ଜିଲ୍ଲା ଏବଂ ରାଜ୍ୟରେ ରୁହନ୍ତି?',
    },
    Q4_OCCUPATION: {
      en: 'What work do you do?',
      hi: 'आप क्या काम करते हैं?',
      te: 'మీరు ఏ పని చేస్తారు?',
      ta: 'நீங்கள் என்ன வேலை செய்கிறீர்கள்?',
      kn: 'ನೀವು ಏನು ಕೆಲಸ ಮಾಡುತ್ತೀರಿ?',
      ml: 'നിങ്ങൾ എന്ത് ജോലിയാണ് ചെയ്യുന്നത്?',
      mr: 'तुम्ही काय काम करता?',
      bn: 'আপনি কী কাজ করেন?',
      gu: 'તમે શું કામ કરો છો?',
      pa: 'ਤੁਸੀਂ ਕੀ ਕੰਮ ਕਰਦੇ ਹੋ?',
      or: 'ଆପଣ କଣ କାମ କରନ୍ତି?',
    },
    Q5_INCOME: {
      en: 'Is your family income low, medium, or higher?',
      hi: 'क्या आपके परिवार की आय कम, मध्यम या अधिक है?',
      te: 'మీ కుటుంబ ఆదాయం తక్కువ, మధ్యస్థం లేదా ఎక్కువగా ఉందా?',
      ta: 'உங்கள் குடும்ப வருமானம் குறைவானதா, நடுத்தரமா அல்லது அதிகமா?',
      kn: 'ನಿಮ್ಮ ಕುಟುಂಬದ ಆದಾಯ ಕಡಿಮೆ, ಮಧ್ಯಮ ಅಥವಾ ಹೆಚ್ಚಾಗಿದೆಯೇ?',
      ml: 'നിങ്ങളുടെ കുടുംബ വരുമാനം കുറവാണോ ഇടത്തരമാണോ കൂടുതലാണോ?',
      mr: 'तुमच्या कुटुंबाचे उत्पन्न कमी, मध्यम की जास्त आहे?',
      bn: 'আপনার পরিবারের আয় কি কম, মাঝারি নাকি বেশি?',
      gu: 'તમારા પરિવારની આવક ઓછી, મધ્યમ કે વધુ છે?',
      pa: 'ਤੁਹਾਡੇ ਪਰਿਵਾਰ ਦੀ ਆਮਦਨ ਘੱਟ, ਦਰਮਿਆਨੀ ਜਾਂ ਵੱਧ ਹੈ?',
      or: 'ଆପଣଙ୍କ ପରିବାରର ଆୟ କମ୍, ମଧ୍ୟମ ନା ଅଧିକ?',
    },
    Q6_DOCUMENTS: {
      en: 'Which documents do you have, such as Aadhaar, ration card, bank account, or land papers? Please do not share any numbers.',
      hi: 'आपके पास कौन से कागज़ हैं, जैसे आधार, राशन कार्ड, बैंक खाता या ज़मीन के कागज़? कृपया कोई नंबर न बताएं।',
      te: 'మీ వద్ద ఏ పత్రాలు ఉన్నాయి — ఆధార్, రేషన్ కార్డు, బ్యాంకు ఖాతా లేదా భూమి పత్రాలు? నంబర్లు చెప్పవద్దు.',
      ta: 'உங்களிடம் எந்த ஆவணங்கள் உள்ளன — ஆதார், ரேஷன் அட்டை, வங்கி கணக்கு அல்லது நிலப் பட்டா? எண்கள் வேண்டாம்.',
      kn: 'ನಿಮ್ಮ ಬಳಿ ಯಾವ ದಾಖಲೆಗಳಿವೆ — ಆಧಾರ್, ರೇಷನ್ ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ಖಾತೆ ಅಥವಾ ಭೂ ದಾಖಲೆ? ಸಂಖ್ಯೆ ಬೇಡ.',
      ml: 'നിങ്ങളുടെ കൈവശം ഏതൊക്കെ രേഖകളുണ്ട് — ആധാർ, റേഷൻ കാർഡ്, ബാങ്ക് അക്കൗണ്ട്, ഭൂമി രേഖകൾ? നമ്പറുകൾ പറയരുത്.',
      mr: 'तुमच्याकडे कोणती कागदपत्रे आहेत — आधार, रेशन कार्ड, बँक खाते किंवा जमिनीचे कागद? क्रमांक सांगू नका.',
      bn: 'আপনার কাছে কোন কাগজপত্র আছে — আধার, রেশন কার্ড, ব্যাঙ্ক অ্যাকাউন্ট বা জমির কাগজ? নম্বর বলবেন না।',
      gu: 'તમારી પાસે કયા કાગળો છે — આધાર, રેશન કાર્ડ, બેંક ખાતું કે જમીનના કાગળ? નંબર કહેશો નહીં.',
      pa: 'ਤੁਹਾਡੇ ਕੋਲ ਕਿਹੜੇ ਕਾਗਜ਼ ਹਨ — ਆਧਾਰ, ਰਾਸ਼ਨ ਕਾਰਡ, ਬੈਂਕ ਖਾਤਾ ਜਾਂ ਜ਼ਮੀਨ ਦੇ ਕਾਗਜ਼? ਨੰਬਰ ਨਾ ਦੱਸੋ।',
      or: 'ଆପଣଙ୍କ ପାଖରେ କେଉଁ କାଗଜପତ୍ର ଅଛି — ଆଧାର, ରାସନ କାର୍ଡ, ବ୍ୟାଙ୍କ ଖାତା କିମ୍ବା ଜମି ପଟ୍ଟା? ନମ୍ବର କୁହନ୍ତୁ ନାହିଁ।',
    },
    Q7_DISABILITY: {
      en: 'Does anyone in your family have a disability certificate?',
      hi: 'क्या आपके परिवार में किसी के पास दिव्यांगता प्रमाण पत्र है?',
      te: 'మీ కుటుంబంలో ఎవరికైనా దివ్యాంగుల ధృవీకరణ పత్రం ఉందా?',
      ta: 'உங்கள் குடும்பத்தில் யாருக்காவது மாற்றுத்திறனாளி சான்றிதழ் உள்ளதா?',
      kn: 'ನಿಮ್ಮ ಕುಟುಂಬದಲ್ಲಿ ಯಾರಿಗಾದರೂ ಅಂಗವಿಕಲ ಪ್ರಮಾಣಪತ್ರ ಇದೆಯೇ?',
      ml: 'നിങ്ങളുടെ കുടുംബത്തിൽ ആർക്കെങ്കിലും ഭിന്നശേഷി സർട്ടിഫിക്കറ്റ് ഉണ്ടോ?',
      mr: 'तुमच्या कुटुंबात कोणाकडे दिव्यांग प्रमाणपत्र आहे का?',
      bn: 'আপনার পরিবারে কারো কি প্রতিবন্ধী শংসাপত্র আছে?',
      gu: 'તમારા પરિવારમાં કોઈની પાસે દિવ્યાંગ પ્રમાણપત્ર છે?',
      pa: 'ਤੁਹਾਡੇ ਪਰਿਵਾਰ ਵਿੱਚ ਕਿਸੇ ਕੋਲ ਦਿਵਿਆਂਗ ਸਰਟੀਫਿਕੇਟ ਹੈ?',
      or: 'ଆପଣଙ୍କ ପରିବାରରେ କାହାର ଦିବ୍ୟାଙ୍ଗ ପ୍ରମାଣପତ୍ର ଅଛି କି?',
    },
    Q8_CATEGORY: {
      en: 'Which category do you belong to — SC, ST, OBC, minority, general, or prefer not to say?',
      hi: 'आप किस वर्ग से हैं — SC, ST, OBC, अल्पसंख्यक, सामान्य, या बताना नहीं चाहते?',
      te: 'మీరు ఏ వర్గానికి చెందినవారు — SC, ST, OBC, మైనారిటీ, జనరల్ లేదా చెప్పడానికి ఇష్టపడరా?',
      ta: 'நீங்கள் எந்த பிரிவைச் சேர்ந்தவர் — SC, ST, OBC, சிறுபான்மையினர், பொது அல்லது சொல்ல விரும்பவில்லையா?',
      kn: 'ನೀವು ಯಾವ ವರ್ಗಕ್ಕೆ ಸೇರಿದವರು — SC, ST, OBC, ಅಲ್ಪಸಂಖ್ಯಾತ, ಸಾಮಾನ್ಯ ಅಥವಾ ಹೇಳಲು ಇಷ್ಟಪಡುವುದಿಲ್ಲವೇ?',
      ml: 'നിങ്ങൾ ഏത് വിഭാഗത്തിലാണ് — SC, ST, OBC, ന്യൂനപക്ഷം, ജനറൽ അല്ലെങ്കിൽ പറയാൻ ആഗ്രഹിക്കുന്നില്ലേ?',
      mr: 'तुम्ही कोणत्या प्रवर्गात येता — SC, ST, OBC, अल्पसंख्याक, सर्वसाधारण की सांगायचे नाही?',
      bn: 'আপনি কোন শ্রেণির — SC, ST, OBC, সংখ্যালঘু, সাধারণ, নাকি বলতে চান না?',
      gu: 'તમે કયા વર્ગમાં આવો છો — SC, ST, OBC, લઘુમતી, સામાન્ય કે કહેવા માંગતા નથી?',
      pa: 'ਤੁਸੀਂ ਕਿਸ ਵਰਗ ਨਾਲ ਸੰਬੰਧ ਰੱਖਦੇ ਹੋ — SC, ST, OBC, ਘੱਟਗਿਣਤੀ, ਜਨਰਲ ਜਾਂ ਦੱਸਣਾ ਨਹੀਂ ਚਾਹੁੰਦੇ?',
      or: 'ଆପଣ କେଉଁ ବର୍ଗର — SC, ST, OBC, ସଂଖ୍ୟାଲଘୁ, ସାଧାରଣ ନା କହିବାକୁ ଚାହୁଁନାହାନ୍ତି?',
    },
  } as Record<string, LocalizedText>,

  reAskPrefix: {
    en: 'No problem, let me ask that again carefully.',
    hi: 'कोई बात नहीं, मैं वह प्रश्न फिर से ध्यान से पूछता हूँ।',
    te: 'పర్వాలేదు, ఆ ప్రశ్నను మళ్లీ జాగ్రత్తగా అడుగుతాను.',
    ta: 'பரவாயில்லை, அந்தக் கேள்வியை மீண்டும் கவனமாகக் கேட்கிறேன்.',
    kn: 'ಪರವಾಗಿಲ್ಲ, ಆ ಪ್ರಶ್ನೆಯನ್ನು ಮತ್ತೊಮ್ಮೆ ನಿಧಾನವಾಗಿ ಕೇಳುತ್ತೇನೆ.',
    ml: 'സാരമില്ല, ആ ചോദ്യം ഞാൻ വീണ്ടും ശ്രദ്ധയോടെ ചോദിക്കാം.',
    mr: 'काही हरकत नाही, मी तो प्रश्न पुन्हा काळजीपूर्वक विचारतो.',
    bn: 'কোনো সমস্যা নেই, আমি প্রশ্নটি আবার মনোযোগ দিয়ে জিজ্ঞাসা করছি।',
    gu: 'વાંધો નહીં, હું તે પ્રશ્ન ફરીથી ધ્યાનથી પૂછું છું.',
    pa: 'ਕੋਈ ਗੱਲ ਨਹੀਂ, ਮੈਂ ਉਹ ਸਵਾਲ ਫਿਰ ਧਿਆਨ ਨਾਲ ਪੁੱਛਦਾ ਹਾਂ।',
    or: 'କିଛି ଅସୁବିଧା ନାହିଁ, ମୁଁ ସେହି ପ୍ରଶ୍ନ ଆଉ ଥରେ ଧୀରେ ପଚାରୁଛି।',
  } as LocalizedText,

  didNotCatch: {
    en: 'I want to make sure I heard you right without guessing. Could you say that once more simply?',
    hi: 'मैं अनुमान नहीं लगाना चाहता। क्या आप कृपया इसे एक बार फिर सरल शब्दों में बता सकते हैं?',
    te: 'నేను ఊహించి నమోదు చేయకూడదు. దయచేసి ఒకసారి సులభంగా మళ్లీ చెప్పగలరా?',
    ta: 'ஊகித்து பதிவு செய்ய விரும்பவில்லை. தயவுசெய்து எளிமையாக மீண்டும் ஒருமுறை சொல்ல முடியுமா?',
    kn: 'ಊಹಿಸಿ ದಾಖಲಿಸಲು ಬಯಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಸರಳವಾಗಿ ಮತ್ತೊಮ್ಮೆ ಹೇಳಬಹುದೇ?',
    ml: 'ഊഹിച്ച് രേഖപ്പെടുത്താൻ ആഗ്രഹിക്കുന്നില്ല. ദയവായി ഒരിക്കൽ കൂടി ലളിതമായി പറയാമോ?',
    mr: 'मला अंदाज लावायचा नाही. कृपया सोप्या शब्दांत पुन्हा एकदा सांगाल का?',
    bn: 'আমি অনুমান করে কিছু লিখতে চাই না। দয়া করে সহজভাবে আর একবার বলবেন?',
    gu: 'હું અનુમાન લગાવવા માંગતો નથી. કૃપા કરીને સરળ શબ્દોમાં ફરીથી કહેશો?',
    pa: 'ਮੈਂ ਅੰਦਾਜ਼ਾ ਨਹੀਂ ਲਗਾਉਣਾ ਚਾਹੁੰਦਾ। ਕਿਰਪਾ ਕਰਕੇ ਸੌਖੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਇੱਕ ਵਾਰ ਫਿਰ ਦੱਸੋ।',
    or: 'ମୁଁ ଅନୁମାନ କରି ଲେଖିବାକୁ ଚାହେଁ ନାହିଁ। ଦୟାକରି ସହଜରେ ଆଉ ଥରେ କହିବେ କି?',
  } as LocalizedText,
};

export interface FaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
}

export const CITIZEN_FAQS: FaqItem[] = [
  {
    id: 'faq-privacy',
    question: {
      en: 'Will this call ever ask for my Aadhaar number, OTP, or bank account?',
      hi: 'क्या इस कॉल पर आधार नंबर, ओटीपी या बैंक खाता नंबर पूछा जाएगा?',
      te: 'ఈ కాల్‌లో నా ఆధార్ నంబర్, ఓటీపీ లేదా బ్యాంకు ఖాతా అడుగుతారా?',
    },
    answer: {
      en: 'Never. JanSahayak Voice only checks which papers you hold (yes or no). If any number is spoken by mistake, it is immediately replaced with [REDACTED]. You only show original papers in person to your verified village agent.',
      hi: 'कभी नहीं। जनसहायक वॉयस केवल यह पूछता है कि आपके पास कौन से कागज़ हैं (हाँ या नहीं)। गलती से बोला गया कोई भी नंबर तुरंत हटा दिया जाता है। असली कागज़ केवल घर आने वाले सत्यापित ग्राम एजेंट को ही दिखाएं।',
      te: 'ఎప్పుడూ అడగదు. మీ వద్ద ఏ పత్రాలు ఉన్నాయో (ఉన్నాయా లేదా) మాత్రమే అడుగుతుంది. పొరపాటున ఏదైనా నంబర్ చెబితే వెంటనే తొలగించబడుతుంది. అసలు పత్రాలను మీ ఇంటికి వచ్చే ధృవీకరించబడిన ఏజెంట్‌కు మాత్రమే నేరుగా చూపించాలి.',
    },
  },
  {
    id: 'faq-mediator',
    question: {
      en: 'Does JanSahayak file government forms directly on the phone?',
      hi: 'क्या जनसहायक फोन पर ही सरकारी फॉर्म भर देता है?',
      te: 'జనసహాయక్ ఫోన్‌లోనే ప్రభుత్వ దరఖాస్తు ఫారాలను నింపుతుందా?',
    },
    answer: {
      en: 'No. JanSahayak is a connector and mediator. It discovers every likely eligible scheme in one call, prepares one unified papers list, and hands your case to your nearest verified CSC VLE, India Post Postman, or Bank Mitra who visits your home to handle biometrics, OTPs, and filing.',
      hi: 'नहीं। जनसहायक एक मध्यस्थ सेवा है। यह एक कॉल में आपकी संभावित योजनाएं खोजता है, एक कागज़ात सूची बनाता है और आपके नजदीकी सत्यापित सीएससी वीएलई, डाकिया या बैंक मित्र की घर विजिट तय करता है।',
      te: 'కాదు. జనసహాయక్ ఒక అనుసంధాన సేవ. ఇది ఒకే కాల్‌లో అర్హత ఉన్న పథకాలను గుర్తించి, సమీప ధృవీకరించబడిన సీఎస్‌సీ వీఎల్‌ఈ, పోస్ట్‌మ్యాన్ లేదా బ్యాంక్ మిత్ర ఇంటి సందర్శనను ఏర్పాటు చేస్తుంది.',
    },
  },
  {
    id: 'faq-verify-agent',
    question: {
      en: 'How will I recognize the genuine village agent at my doorstep?',
      hi: 'मैं अपने दरवाज़े पर आने वाले असली ग्राम एजेंट को कैसे पहचानूंगा?',
      te: 'మా ఇంటికి వచ్చే నిజమైన గ్రామ ఏజెంట్‌ను నేను ఎలా గుర్తించాలి?',
    },
    answer: {
      en: 'At the end of this call, you receive your agent’s full name, role, fixed visit day, and a unique Case Number spoken twice. Your verified agent will repeat that exact Case Number at your doorstep.',
      hi: 'कॉल के अंत में आपको एजेंट का नाम, पद, तय विजिट का दिन और केस नंबर दो बार बताया जाता है। असली एजेंट आपके दरवाज़े पर वही केस नंबर दोहराएंगे।',
      te: 'కాల్ చివరలో మీకు ఏజెంట్ పేరు, హోదా, సందర్శన రోజు మరియు ప్రత్యేక కేసు నంబర్ రెండుసార్లు చెబుతారు. నిజమైన ఏజెంట్ మీ ఇంటి వద్ద అదే కేసు నంబర్‌ను మళ్లీ చెబుతారు.',
    },
  },
  {
    id: 'faq-missing-papers',
    question: {
      en: 'What if I am missing documents or do not know an answer?',
      hi: 'अगर मेरे पास कुछ कागज़ नहीं हैं या मुझे कोई जवाब नहीं पता तो क्या होगा?',
      te: 'నా వద్ద కొన్ని పత్రాలు లేకపోయినా లేదా సమాధానం తెలియకపోయినా ఏమవుతుంది?',
    },
    answer: {
      en: 'You can always say "I don’t know" — the agent will verify details at home. Your unified Papers List clearly separates papers you already have from missing papers so the agent brings the right forms to help arrange them.',
      hi: 'आप हमेशा "पता नहीं" कह सकते हैं — एजेंट घर आकर जांच लेंगे। कागज़ात की सूची में मौजूद और कम कागज़ अलग-अलग लिखे होते हैं ताकि एजेंट ज़रूरी फॉर्म साथ ला सकें।',
      te: 'మీరు ఎప్పుడైనా "తెలియదు" అని చెప్పవచ్చు — ఏజెంట్ ఇంటి వద్ద తనిఖీ చేస్తారు. మీ వద్ద ఉన్నవి మరియు లేని పత్రాలను వేర్వేరుగా జాబితా చేస్తారు కాబట్టి ఏజెంట్ సరైన ఫారాలు తెస్తారు.',
    },
  },
  {
    id: 'faq-languages',
    question: {
      en: 'Which Indian languages are supported, and can I switch mid-call?',
      hi: 'कौन-कौन सी भारतीय भाषाएं उपलब्ध हैं और क्या कॉल के बीच भाषा बदल सकते हैं?',
      te: 'ఏ భారతీయ భాషలు అందుబాటులో ఉన్నాయి మరియు కాల్ మధ్యలో భాష మార్చవచ్చా?',
    },
    answer: {
      en: 'You can speak naturally in Indian English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, or Odia. JanSahayak detects your spoken language automatically and replies in a clear, slow Indian voice.',
      hi: 'आप भारतीय अंग्रेज़ी, हिन्दी, तेलुगु, तमिल, कन्नड़, मलयालम, मराठी, बंगाली, गुजराती, पंजाबी या उड़िया में बोल सकते हैं। जनसहायक अपने आप आपकी भाषा पहचानकर स्पष्ट और धीमी भारतीय आवाज़ में जवाब देता है।',
      te: 'మీరు తెలుగు, హిందీ, తమిళం, కన్నడ, మలయాళం, మరాఠీ, బెంగాలీ, గుజరాతీ, పంజాబీ, ఒడియా లేదా ఇండియన్ ఇంగ్లీష్‌లో సహజంగా మాట్లాడవచ్చు. జనసహాయక్ మీ భాషను గుర్తించి స్పష్టమైన, నెమ్మదైన భారతీయ స్వరంతో సమాధానం ఇస్తుంది.',
    },
  },
];

export function formatReadBackConfirmation(lang: SupportedLanguage, valueSummary: string): string {
  switch (lang) {
    case 'hi':
      return `आपने ${valueSummary} कहा — क्या यह सही है?`;
    case 'te':
      return `మీరు ${valueSummary} చెప్పారు — అది సరైనదేనా?`;
    case 'ta':
      return `நீங்கள் ${valueSummary} என்று சொன்னீர்கள் — அது சரியா?`;
    case 'kn':
      return `ನೀವು ${valueSummary} ಎಂದು ಹೇಳಿದ್ದೀರಿ — ಅದು ಸರಿಯೇ?`;
    case 'ml':
      return `നിങ്ങൾ ${valueSummary} എന്ന് പറഞ്ഞു — അത് ശരിയാണോ?`;
    case 'mr':
      return `तुम्ही ${valueSummary} म्हणालात — ते बरोबर आहे का?`;
    case 'bn':
      return `আপনি ${valueSummary} বলেছেন — এটা কি ঠিক?`;
    case 'gu':
      return `તમે ${valueSummary} કહ્યું — શું તે સાચું છે?`;
    case 'pa':
      return `ਤੁਸੀਂ ${valueSummary} ਕਿਹਾ — ਕੀ ਇਹ ਸਹੀ ਹੈ?`;
    case 'or':
      return `ଆପଣ ${valueSummary} କହିଲେ — ଏହା ଠିକ୍ କି?`;
    default:
      return `You said ${valueSummary} — is that right?`;
  }
}

export function formatSchemeLikelyLine(lang: SupportedLanguage, schemeName: string): string {
  switch (lang) {
    case 'hi':
      return `${schemeName} — संभावित रूप से पात्र, घर पर आपके कागज़ात से पुष्टि की जाएगी।`;
    case 'te':
      return `${schemeName} — అర్హత ఉండవచ్చు, మీ ఇంటి వద్ద పత్రాలతో నిర్ధారించబడుతుంది.`;
    case 'ta':
      return `${schemeName} — தகுதி இருக்க வாய்ப்புள்ளது, வீட்டில் ஆவணங்களுடன் உறுதிப்படுத்தப்படும்.`;
    case 'kn':
      return `${schemeName} — ಅರ್ಹತೆ ಇರಬಹುದು, ಮನೆಯಲ್ಲಿ ನಿಮ್ಮ ದಾಖಲೆಗಳೊಂದಿಗೆ ದೃಢೀಕರಿಸಲಾಗುತ್ತದೆ.`;
    case 'ml':
      return `${schemeName} — അർഹതയുണ്ടാകാം, വീട്ടിൽ രേഖകൾ പരിശോധിച്ച് ഉറപ്പിക്കും.`;
    case 'mr':
      return `${schemeName} — संभाव्य पात्र, घरी तुमच्या कागदपत्रांनी खात्री केली जाईल.`;
    case 'bn':
      return `${schemeName} — সম্ভাব্য যোগ্য, বাড়িতে আপনার কাগজপত্র দেখে নিশ্চিত করা হবে।`;
    case 'gu':
      return `${schemeName} — સંભવિત પાત્ર, ઘરે તમારા કાગળોથી ખાતરી કરવામાં આવશે.`;
    case 'pa':
      return `${schemeName} — ਸੰਭਾਵਿਤ ਯੋਗ, ਘਰ ਵਿੱਚ ਤੁਹਾਡੇ ਕਾਗਜ਼ਾਂ ਨਾਲ ਪੁਸ਼ਟੀ ਕੀਤੀ ਜਾਵੇਗੀ।`;
    case 'or':
      return `${schemeName} — ସମ୍ଭାବ୍ୟ ଯୋଗ୍ୟ, ଘରେ ଆପଣଙ୍କ କାଗଜପତ୍ର ସହ ନିଶ୍ଚିତ କରାଯିବ।`;
    default:
      return `${schemeName} — likely, to be confirmed with your documents at home.`;
  }
}

export function formatPapersSummarySpeech(
  lang: SupportedLanguage,
  haveDocs: DocumentKey[],
  missingDocs: DocumentKey[],
): string {
  const haveList =
    haveDocs.length > 0
      ? haveDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], lang)).join(', ')
      : lang === 'hi'
        ? 'कोई नहीं'
        : lang === 'te'
          ? 'ఏవీ లేవు'
          : 'none yet';

  const missingList =
    missingDocs.length > 0
      ? missingDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], lang)).join(', ')
      : lang === 'hi'
        ? 'कोई भी कागज़ कम नहीं है'
        : lang === 'te'
          ? 'ఏ పత్రమూ తక్కువ లేదు'
          : 'none missing';

  if (lang === 'hi') {
    return `आपकी एकीकृत कागज़ात सूची: जो आपके पास हैं (घर पर तैयार रखें): ${haveList}। जो कम हैं (एजेंट फॉर्म लाएंगे या बनवाने में मदद करेंगे): ${missingList}।`;
  }
  if (lang === 'te') {
    return `మీ ఏకీకృత పత్రాల జాబితా: మీ వద్ద ఉన్నవి (సందర్శనకు సిద్ధంగా ఉంచండి): ${haveList}. లేనివి (ఏజెంట్ ఫారాలు తెస్తారు లేదా సహాయం చేస్తారు): ${missingList}.`;
  }
  return `Your unified Papers List: Have it (keep ready for the home visit): ${haveList}. Missing (your agent will bring forms and help arrange): ${missingList}.`;
}

export function formatVisitConfirmationPrompt(
  lang: SupportedLanguage,
  agentName: string,
  agentRole: string,
  villageKey: string,
  slotText: string,
): string {
  if (lang === 'hi') {
    return `आपके सबसे नजदीकी सत्यापित एजेंट ${agentName} (${agentRole}, ${villageKey}) हैं। क्या ${slotText} का होम विजिट समय आपके लिए ठीक रहेगा?`;
  }
  if (lang === 'te') {
    return `మీకు అత్యంత సమీప ధృవీకరించబడిన ఏజెంట్ ${agentName} (${agentRole}, ${villageKey}). ${slotText} ఇంటి సందర్శన సమయం మీకు అనుకూలంగా ఉంటుందా?`;
  }
  return `Your nearest verified local agent is ${agentName} (${agentRole}, ${villageKey}). Does ${slotText} work for your home visit?`;
}

export function formatDecidedWorkClosing(params: {
  lang: SupportedLanguage;
  agentName: string;
  agentRole: string;
  centerName: string;
  visitSlot: string;
  schemeNames: string[];
  haveDocs: DocumentKey[];
  missingDocs: DocumentKey[];
  caseNumber: string;
}): string {
  const { lang, agentName, agentRole, visitSlot, schemeNames, haveDocs, missingDocs, caseNumber } = params;
  const workPreview =
    schemeNames.length > 0
      ? schemeNames.slice(0, 6).join(', ')
      : lang === 'hi'
        ? 'सामान्य कल्याण और सार्वभौमिक बीमा जांच'
        : lang === 'te'
          ? 'సాధారణ సంక్షేమ మరియు బీమా తనిఖీ'
          : 'general welfare and universal benefits verification';
  const haveList =
    haveDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], lang)).join(', ') ||
    (lang === 'hi' ? 'कोई नहीं' : lang === 'te' ? 'ఏవీ లేవు' : 'none');
  const missingList =
    missingDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], lang)).join(', ') ||
    (lang === 'hi' ? 'कोई नहीं' : lang === 'te' ? 'ఏవీ లేవు' : 'none');

  if (lang === 'hi') {
    return `आपका काम तय हो गया है। सत्यापित एजेंट ${agentName} (${agentRole}) ${visitSlot} को आपके घर आएंगे। कार्य सूची: ${workPreview} के दस्तावेज़ जांच और आवेदन फाइलिंग। तैयार रखने के कागज़: ${haveList}। कम कागज़ जिनके लिए एजेंट फॉर्म लाएंगे: ${missingList}। आपका केस नंबर है ${caseNumber}। मैं दोहराता हूँ: ${caseNumber}। एजेंट आपके दरवाज़े पर यही नंबर दोहराएंगे। याद रखें: आधार नंबर, ओटीपी या बैंक विवरण केवल अपने सत्यापित एजेंट को ही आमने-सामने दिखाएं। धन्यवाद!`;
  }
  if (lang === 'te') {
    return `మీ పని ఖరారైంది. ధృవీకరించబడిన ఏజెంట్ ${agentName} (${agentRole}) ${visitSlot} మీ ఇంటికి వస్తారు. పని జాబితా: ${workPreview} పథకాల పత్రాల తనిఖీ మరియు దరఖాస్తు. సిద్ధంగా ఉంచాల్సిన పత్రాలు: ${haveList}. ఏజెంట్ ఫారాలు తెచ్చే లోటు పత్రాలు: ${missingList}. మీ కేసు నంబర్ ${caseNumber}. నేను మళ్లీ చెబుతున్నాను: ${caseNumber}. ఏజెంట్ మీ ఇంటి వద్ద ఇదే నంబర్‌ను మళ్లీ చెబుతారు. ధన్యవాదాలు!`;
  }
  return `Your Decided Work is confirmed. Verified local agent ${agentName} (${agentRole}) will visit your home on ${visitSlot}. Work list at home: document check and filing assistance for ${workPreview}. Unified papers list — keep ready: ${haveList}; missing papers agent will assist with: ${missingList}. Your case number is ${caseNumber}. I repeat: ${caseNumber}. The agent will repeat this number at your doorstep.`;
}

export function formatPostVisitVoiceUpdate(params: {
  lang: SupportedLanguage;
  status: CaseStatus;
  caseNumber: string;
  agentName: string;
  visitSlot: string;
  schemeCount: number;
}): string {
  const { lang, status, caseNumber, agentName, visitSlot, schemeCount } = params;

  const map: Record<CaseStatus, LocalizedText> = {
    new: {
      en: `Namaste from JanSahayak Voice. Case ${caseNumber} is registered for ${schemeCount} likely schemes. Local agent ${agentName} has received your file for ${visitSlot}.`,
      hi: `जनसहायक वॉयस से नमस्ते। आपका केस ${caseNumber} ${schemeCount} संभावित योजनाओं के लिए दर्ज है। स्थानीय एजेंट ${agentName} को आपकी फाइल मिल गई है (${visitSlot})।`,
      te: `జనసహాయక్ వాయిస్ నుండి నమస్కారం. మీ కేసు ${caseNumber} ${schemeCount} సంభావ్య పథకాల కోసం నమోదైంది. స్థానిక ఏజెంట్ ${agentName} మీ ఫైల్‌ను అందుకున్నారు (${visitSlot}).`,
    },
    agent_assigned: {
      en: `Namaste from JanSahayak Voice regarding case ${caseNumber}. Verified agent ${agentName} has accepted your case and confirmed the home visit for ${visitSlot}. They will repeat case number ${caseNumber} at your doorstep.`,
      hi: `जनसहायक वॉयस से केस ${caseNumber} का अपडेट। सत्यापित एजेंट ${agentName} ने आपकी फाइल स्वीकार कर ली है और ${visitSlot} की होम विजिट पक्की कर दी है। वे आपके दरवाज़े पर केस नंबर ${caseNumber} दोहराएंगे।`,
      te: `జనసహాయక్ వాయిస్ నుండి కేసు ${caseNumber} అప్‌డేట్. ధృవీకరించబడిన ఏజెంట్ ${agentName} మీ కేసును స్వీకరించారు మరియు ${visitSlot} ఇంటి సందర్శనను ఖరారు చేశారు. వారు మీ ఇంటి వద్ద ${caseNumber} నంబర్ చెబుతారు.`,
    },
    visit_done: {
      en: `Namaste from JanSahayak Voice for case ${caseNumber}. Agent ${agentName} has completed your home visit and verified your documents for ${schemeCount} schemes. Filing is now underway.`,
      hi: `जनसहायक वॉयस से केस ${caseNumber} का अपडेट। एजेंट ${agentName} ने आपकी होम विजिट पूरी कर ली है और ${schemeCount} योजनाओं के कागज़ात सत्यापित कर दिए हैं। अब आवेदन फाइल किए जा रहे हैं।`,
      te: `జనసహాయక్ వాయిస్ నుండి కేసు ${caseNumber} అప్‌డేట్. ఏజెంట్ ${agentName} మీ ఇంటి సందర్శన పూర్తి చేసి ${schemeCount} పథకాల పత్రాలను ధృవీకరించారు. ఇప్పుడు దరఖాస్తు ప్రక్రియ కొనసాగుతోంది.`,
    },
    filed: {
      en: `Namaste from JanSahayak Voice for case ${caseNumber}. Good news: ${agentName} has filed your eligible scheme applications with receipts recorded. We will call you again as soon as each status updates.`,
      hi: `जनसहायक वॉयस से केस ${caseNumber} का अपडेट। खुशखबरी: एजेंट ${agentName} ने आपकी पात्र योजनाओं के आवेदन दर्ज कर दिए हैं। हर स्थिति बदलने पर हम आपको फिर से वॉयस कॉल से बताएंगे।`,
      te: `జనసహాయక్ వాయిస్ నుండి కేసు ${caseNumber} అప్‌డేట్. శుభవార్త: ఏజెంట్ ${agentName} మీ అర్హత గల పథకాల దరఖాస్తులను దాఖలు చేశారు. ప్రతి స్థితి మార్పును మళ్లీ వాయిస్ కాల్ ద్వారా తెలియజేస్తాము.`,
    },
    done: {
      en: `Namaste from JanSahayak Voice for case ${caseNumber}. All planned work with ${agentName} is now complete. Remember your yearly reminders such as November life certificate and crop insurance cut-offs. Call us anytime.`,
      hi: `जनसहायक वॉयस से केस ${caseNumber} का अपडेट। एजेंट ${agentName} के साथ आपका सभी तय कार्य पूरा हो गया है। हर नवंबर जीवन प्रमाण पत्र और फसल बीमा की अंतिम तिथि याद रखें। कभी भी कॉल करें।`,
      te: `జనసహాయక్ వాయిస్ నుండి కేసు ${caseNumber} అప్‌డేట్. ఏజెంట్ ${agentName} తో మీ నిర్ణయించిన పని మొత్తం పూర్తయింది. నవంబర్ లైఫ్ సర్టిఫికెట్ మరియు పంట బీమా గడువులను గుర్తుంచుకోండి. ఎప్పుడైనా కాల్ చేయండి.`,
    },
  };

  return pickLocale(map[status], lang);
}
