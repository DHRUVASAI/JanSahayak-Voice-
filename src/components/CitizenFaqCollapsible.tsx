import { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { pickLocale } from '../data/i18n';
import { LocalizedText, SupportedLanguage } from '../types/welfare';

interface CitizenFaqItem {
  id: string;
  num: string;
  question: LocalizedText;
  answer: LocalizedText;
}

const FAQ_PANEL_TITLE: LocalizedText = {
  en: 'How JanSahayak Works · Common Questions',
  hi: 'जनसहायक कैसे काम करता है · सामान्य प्रश्न',
  te: 'జనసహాయక్ ఎలా పనిచేస్తుంది · సాధారణ ప్రశ్నలు',
  ta: 'ஜனசகாயக் எவ்வாறு செயல்படுகிறது · பொதுவான கேள்விகள்',
  kn: 'ಜನಸಹಾಯಕ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ · ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳು',
  ml: 'ജനസഹായക് എങ്ങനെ പ്രവർത്തിക്കുന്നു · സാധാരണ ചോദ്യങ്ങൾ',
  mr: 'जनसहायक कसे काम करते · सामान्य प्रश्न',
  bn: 'জনসহায়ক কীভাবে কাজ করে · সাধারণ প্রশ্ন',
  gu: 'જનસહાયક કેવી રીતે કામ કરે છે · સામાન્ય પ્રશ્નો',
  pa: 'ਜਨਸਹਾਇਕ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ · ਆਮ ਸਵਾਲ',
  or: 'ଜନସହାୟକ କିପରି କାମ କରେ · ସାଧାରଣ ପ୍ରଶ୍ନ',
};

export const CITIZEN_FAQS: CitizenFaqItem[] = [
  {
    id: 'how-it-works',
    num: '01',
    question: {
      en: 'How does JanSahayak Voice find my eligible schemes in one call?',
      hi: 'जनसहायक वॉयस एक ही कॉल में मेरी पात्र योजनाएं कैसे खोजता है?',
      te: 'జనసహాయక్ వాయిస్ ఒకే కాల్‌లో నాకు అర్హత ఉన్న పథకాలను ఎలా గుర్తిస్తుంది?',
      ta: 'ஒரே அழைப்பில் எனக்குத் தகுதியான திட்டங்களை ஜனசகாயக் எவ்வாறு கண்டறிகிறது?',
      kn: 'ಒಂದೇ ಕರೆಯಲ್ಲಿ ನನಗೆ ಅರ್ಹವಾದ ಯೋಜನೆಗಳನ್ನು ಜನಸಹಾಯಕ್ ಹೇಗೆ ಹುಡುಕುತ್ತದೆ?',
      mr: 'जनसहायक एकाच कॉलमध्ये माझ्या पात्र योजना कशा शोधते?',
      bn: 'জনসহায়ক একটি কলেই কীভাবে আমার যোগ্য প্রকল্পগুলি খুঁজে বের করে?',
    },
    answer: {
      en: 'You answer 8 simple spoken questions — one at a time, with read-back confirmation. We filter 86 Central and Telangana welfare schemes, ask at most 1–2 follow-up checks for near-miss schemes, and send your complete case file to the nearest verified local village agent.',
      hi: 'आप केवल 8 सरल सवालों के बोलकर जवाब देते हैं — हर जवाब दोहराकर पक्का किया जाता है। हम 86 केंद्रीय और राज्य योजनाओं की जांच करके आपकी पूरी केस फाइल नज़दीकी सत्यापित ग्राम एजेंट को भेजते हैं।',
      te: 'మీరు కేవలం 8 సులభమైన ప్రశ్నలకు మాట్లాడి సమాధానం ఇస్తారు — ప్రతి సమాధానాన్ని తిరిగి చదివి నిర్ధారిస్తాము. 86 కేంద్ర మరియు తెలంగాణ పథకాలను వడపోసి, మీ కేసు ఫైల్‌ను సమీప ధృవీకరించబడిన గ్రామ ఏజెంట్‌కు పంపుతాము.',
      ta: 'நீங்கள் 8 எளிய கேள்விகளுக்கு பேசினால் போதும். 86 மத்திய மற்றும் மாநில திட்டங்களை வடிகட்டி, உங்கள் முழு கோப்பை அருகிலுள்ள சரிபார்க்கப்பட்ட கிராம முகவருக்கு அனுப்புவோம்.',
      kn: 'ನೀವು 8 ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಮಾತನಾಡಿ ಉತ್ತರಿಸಿದರೆ ಸಾಕು. 86 ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ನಿಮ್ಮ ಕೇಸ್ ಫೈಲ್ ಅನ್ನು ಸಮೀಪದ ದೃಢೀಕರಿಸಿದ ಗ್ರಾಮ ಏಜೆಂಟ್‌ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.',
      mr: 'तुम्ही फक्त 8 सोप्या प्रश्नांची बोलून उत्तरे देता. आम्ही 86 केंद्र व राज्य योजनांमधून पात्र योजना शोधून तुमची फाईल जवळच्या सत्यापित ग्राम एजंटकडे पाठवतो.',
      bn: 'আপনি মাত্র ৮টি সহজ প্রশ্নের উত্তর মুখে বলবেন। আমরা ৮৬টি সরকারি প্রকল্প যাচাই করে আপনার সম্পূর্ণ কেস ফাইল নিকটতম যাচাইকৃত গ্রাম এজেন্টের কাছে পাঠিয়ে দিই।',
    },
  },
  {
    id: 'privacy-safety',
    num: '02',
    question: {
      en: 'Will this call ever ask for my Aadhaar number, OTP, or bank account?',
      hi: 'क्या इस कॉल में कभी आधार नंबर, ओटीपी या बैंक खाता नंबर मांगा जाएगा?',
      te: 'ఈ కాల్‌లో ఎప్పుడైనా నా ఆధార్ నంబర్, ఓటీపీ లేదా బ్యాంకు ఖాతా వివరాలు అడుగుతారా?',
      ta: 'இந்த அழைப்பில் ஆதார் எண், OTP அல்லது வங்கி கணக்கு விவரங்கள் கேட்கப்படுமா?',
      kn: 'ಈ ಕರೆಯಲ್ಲಿ ಆಧಾರ್ ಸಂಖ್ಯೆ, ಒಟಿಪಿ ಅಥವಾ ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರ ಕೇಳಲಾಗುತ್ತದೆಯೇ?',
      mr: 'या कॉलमध्ये कधीही आधार क्रमांक, ओटीपी किंवा बँक खाते क्रमांक विचारला जाईल का?',
      bn: 'এই কলে কি কখনো আধার নম্বর, ওটিপি বা ব্যাঙ্ক অ্যাকাউন্ট নম্বর চাওয়া হবে?',
    },
    answer: {
      en: 'Never. We only ask yes or no for which documents you hold. If an Aadhaar number, 6-digit OTP, or IFSC code is accidentally spoken, it is automatically scrubbed to [REDACTED] and never stored. Only show private IDs in person to your verified village agent.',
      hi: 'कभी नहीं। हम केवल हाँ या ना में पूछते हैं कि कौन से कागज़ आपके पास हैं। यदि गलती से आधार नंबर, ओटीपी या आईएफएससी बोला भी जाए तो उसे तुरंत हटा दिया जाता है। निजी कागज़ केवल घर आने वाले सत्यापित एजेंट को ही दिखाएं।',
      te: 'ఎప్పుడూ అడగము. మీ వద్ద ఏ పత్రాలు ఉన్నాయో అవును లేదా కాదు అని మాత్రమే అడుగుతాము. పొరపాటున నంబర్ చెప్పినా వెంటనే తొలగించి [REDACTED] గా మారుస్తాము. అసలు పత్రాలను ఇంటికి వచ్చే ధృవీకరించబడిన ఏజెంట్‌కు మాత్రమే చూపించండి.',
      ta: 'ஒருபோதும் இல்லை. உங்களிடம் உள்ள ஆவணங்களை ஆம்/இல்லை என்று மட்டுமே கேட்போம். தவறுதலாக எண்கள் சொன்னாலும் உடனே மறைக்கப்படும். உங்கள் சரிபார்க்கப்பட்ட முகவரிடம் மட்டுமே நேரில் காட்டுங்கள்.',
      kn: 'ಎಂದಿಗೂ ಇಲ್ಲ. ದಾಖಲೆಗಳಿವೆಯೇ ಎಂದು ಹೌದು/ಇಲ್ಲ ಮಾತ್ರ ಕೇಳಲಾಗುತ್ತದೆ. ತಪ್ಪಾಗಿ ಸಂಖ್ಯೆ ಹೇಳಿದರೂ ತಕ್ಷಣವೇ ಅಳಿಸಲಾಗುತ್ತದೆ. ಮನೆಗೆ ಬರುವ ದೃಢೀಕರಿಸಿದ ಏಜೆಂಟ್‌ಗೆ ಮಾತ್ರ ನೇರವಾಗಿ ತೋರಿಸಿ.',
      mr: 'कधीच नाही. आम्ही फक्त कोणती कागदपत्रे आहेत ते होय/नाही मध्ये विचारतो. चुकून क्रमांक सांगितल्यास तो लगेच काढून टाकला जातो.',
      bn: 'কখনোই না। আমরা শুধু কোন কাগজপত্র আছে তা হ্যাঁ/না তে জিজ্ঞাসা করি। ভুলবশত নম্বর বললেও তা সঙ্গে সঙ্গে মুছে ফেলা হয়।',
    },
  },
  {
    id: 'languages-voice',
    num: '03',
    question: {
      en: 'Which Indian languages and speaking speeds can I use?',
      hi: 'मैं किन भारतीय भाषाओं और बोलने की गति का उपयोग कर सकता हूँ?',
      te: 'నేను ఏ భారతీయ భాషలను మరియు మాట వేగాన్ని ఉపయోగించగలను?',
      ta: 'எந்த இந்திய மொழிகள் மற்றும் குரல் வேகத்தைப் பயன்படுத்தலாம்?',
      kn: 'ಯಾವ ಭಾರತೀಯ ಭಾಷೆಗಳು ಮತ್ತು ಧ್ವನಿ ವೇಗವನ್ನು ಬಳಸಬಹುದು?',
      mr: 'मी कोणत्या भारतीय भाषा आणि आवाजाचा वेग वापरू शकतो?',
      bn: 'আমি কোন কোন ভারতীয় ভাষা এবং বলার গতি ব্যবহার করতে পারি?',
    },
    answer: {
      en: 'You can speak or switch mid-call across 11 major Indian languages — English (India), Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, and Odia. Replies default to a clear, slow Indian voice (0.82×) so every detail is easy to follow.',
      hi: 'आप कॉल के बीच में भी 11 प्रमुख भारतीय भाषाओं — हिन्दी, तेलुगु, तमिल, कन्नड़, मलयालम, मराठी, बांग्ला, गुजराती, पंजाबी, उड़िया और भारतीय अंग्रेज़ी — में बात कर सकते हैं। आवाज़ स्पष्ट और धीमी (0.82×) रहती है।',
      te: 'మీరు కాల్ మధ్యలో కూడా 11 ప్రధాన భారతీయ భాషలలో — తెలుగు, హిందీ, తమిళం, కన్నడ, మలయాళం, మరాఠీ, బెంగాలీ, గుజరాతీ, పంజాబీ, ఒడియా మరియు ఇంగ్లీష్ — మాట్లాడవచ్చు. స్పష్టమైన, నెమ్మదైన (0.82×) భారతీయ గొంతులో సమాధానాలు వినిపిస్తాయి.',
      ta: 'தமிழ், இந்தி, தெலுங்கு, கன்னடம், மலையாளம், மராத்தி, வங்காளம், குஜராத்தி, பஞ்சாபி, ஒடியா மற்றும் இந்திய ஆங்கிலம் ஆகிய 11 மொழிகளில் பேசலாம். தெளிவான மெதுவான (0.82×) இந்தியக் குரலில் பதில்கள் ஒலிக்கும்.',
      kn: 'ಕನ್ನಡ, ಹಿಂದಿ, ತೆಲುಗು, ತಮಿಳು, ಮಲಯಾಳಂ, ಮರಾಠಿ, ಬಂಗಾಳಿ, ಗುಜರಾತಿ, ಪಂಜಾಬಿ, ಒಡಿಯಾ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಸೇರಿದಂತೆ 11 ಪ್ರಮುಖ ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ ಮಾತನಾಡಬಹುದು. ಸ್ಪಷ್ಟ ಮತ್ತು ನಿಧಾನ (0.82×) ಭಾರತೀಯ ಧ್ವನಿಯಲ್ಲಿ ಉತ್ತರ ಸಿಗುತ್ತದೆ.',
      mr: 'तुम्ही मराठी, हिंदी, तेलुगू, तमिळ, कन्नड, मल्याळम, बंगाली, गुजराती, पंजाबी, उडिया आणि भारतीय इंग्रजी या 11 भाषांमध्ये बोलू शकता. स्पष्ट व हळू (0.82×) भारतीय आवाजात उत्तरे मिळतात.',
      bn: 'আপনি বাংলা, হিন্দি, তেলুগু, তামিল, কন্নড়, মালায়ালম, মারাঠি, গুজরাটি, পাঞ্জাবি, ওড়িয়া এবং ভারতীয় ইংরেজি — এই ১১টি ভাষায় কথা বলতে পারবেন। স্পষ্ট ও ধীর (0.82×) ভারতীয় কণ্ঠে উত্তর শোনা যাবে।',
    },
  },
  {
    id: 'agent-visit-trust',
    num: '04',
    question: {
      en: 'How do I verify the local village agent who visits my home?',
      hi: 'मेरे घर आने वाले स्थानीय ग्राम एजेंट की पहचान कैसे पक्की करूँ?',
      te: 'నా ఇంటికి వచ్చే స్థానిక గ్రామ ఏజెంట్‌ను నేను ఎలా గుర్తించాలి?',
      ta: 'என் வீட்டிற்கு வரும் கிராம முகவரை எப்படி உறுதி செய்வது?',
      kn: 'ನನ್ನ ಮನೆಗೆ ಬರುವ ಗ್ರಾಮ ಏಜೆಂಟ್ ಅವರನ್ನು ಹೇಗೆ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳುವುದು?',
      mr: 'माझ्या घरी येणाऱ्या ग्राम एजंटची ओळख कशी खात्री करायची?',
      bn: 'আমার বাড়িতে আসা স্থানীয় গ্রাম এজেন্টকে কীভাবে যাচাই করব?',
    },
    answer: {
      en: 'Every call ends with Decided Work: the agent’s full name, role (CSC VLE, Postman, or Bank Mitra), confirmed visit slot, and a unique case number spoken twice. The agent must repeat that exact case number at your doorstep before checking any document.',
      hi: 'कॉल के अंत में एजेंट का नाम, पद (CSC VLE, डाकिया या बैंक मित्र), तय विजिट समय और एक केस नंबर दो बार बताया जाता है। एजेंट आपके दरवाज़े पर वही केस नंबर दोहराएंगे।',
      te: 'కాల్ ముగింపులో ఏజెంట్ పేరు, హోదా (CSC VLE, పోస్ట్‌మ్యాన్ లేదా బ్యాంకు మిత్ర), సందర్శన సమయం మరియు కేసు నంబర్‌ను రెండుసార్లు చెబుతాము. ఏజెంట్ మీ ఇంటి వద్ద అదే నంబర్‌ను మళ్లీ చెబుతారు.',
      ta: 'அழைப்பின் முடிவில் முகவரின் பெயர், பதவி, வருகை நேரம் மற்றும் வழக்கு எண் இருமுறை சொல்லப்படும். முகவர் உங்கள் வாசலில் அதே எண்ணை மீண்டும் சொல்வார்.',
      kn: 'ಕರೆಯ ಕೊನೆಯಲ್ಲಿ ಏಜೆಂಟ್ ಹೆಸರು, ಭೇಟಿ ಸಮಯ ಮತ್ತು ಕೇಸ್ ಸಂಖ್ಯೆಯನ್ನು ಎರಡು ಬಾರಿ ಹೇಳಲಾಗುತ್ತದೆ. ಏಜೆಂಟ್ ನಿಮ್ಮ ಮನೆ ಬಾಗಿಲಿನಲ್ಲಿ ಅದೇ ಸಂಖ್ಯೆಯನ್ನು ಪುನರಾವರ್ತಿಸುತ್ತಾರೆ.',
      mr: 'कॉलच्या शेवटी एजंटचे नाव, भेटीची वेळ आणि केस क्रमांक दोनदा सांगितला जातो. एजंट तुमच्या दारात तोच क्रमांक पुन्हा सांगतात.',
      bn: 'কলের শেষে এজেন্টের নাম, ভিজিটের সময় এবং কেস নম্বর দুবার বলা হয়। এজেন্ট আপনার দরজায় এসে সেই একই নম্বর বলবেন।',
    },
  },
  {
    id: 'missing-papers',
    num: '05',
    question: {
      en: 'What if I am unsure about an answer or missing some papers?',
      hi: 'अगर मुझे किसी सवाल का जवाब न पता हो या कुछ कागज़ कम हों तो क्या होगा?',
      te: 'నాకు ఏదైనా సమాధానం తెలియకపోతే లేదా కొన్ని పత్రాలు లేకపోతే ఏమవుతుంది?',
      ta: 'எனக்கு ஒரு பதில் தெரியவில்லை அல்லது சில ஆவணங்கள் இல்லை என்றால் என்ன செய்வது?',
      kn: 'ನನಗೆ ಉತ್ತರ ಗೊತ್ತಿಲ್ಲದಿದ್ದರೆ ಅಥವಾ ಕೆಲವು ದಾಖಲೆಗಳು ಇಲ್ಲದಿದ್ದರೆ ಏನಾಗುತ್ತದೆ?',
      mr: 'मला एखाद्या प्रश्नाचे उत्तर माहित नसेल किंवा काही कागदपत्रे नसतील तर काय?',
      bn: 'আমি যদি কোনো উত্তর না জানি বা কিছু কাগজপত্র না থাকে তবে কী হবে?',
    },
    answer: {
      en: 'Just say "I don’t know" — we mark it for your village agent to verify at home without blocking your call. Missing papers are separated into a clear list so the agent brings the right forms and guides you on getting them.',
      hi: 'बस "पता नहीं" कह दें — आपकी कॉल नहीं रुकेगी और एजेंट घर आकर जांच लेंगे। जो कागज़ कम हैं उनकी अलग सूची बनती है ताकि एजेंट सही फॉर्म साथ लाएं।',
      te: 'కేవలం "తెలియదు" అని చెప్పండి — మీ కాల్ ఆగదు, ఏజెంట్ ఇంటి వద్ద తనిఖీ చేస్తారు. లేని పత్రాలను విడిగా జాబితా చేస్తాము, కాబట్టి ఏజెంట్ అవసరమైన ఫారాలను తీసుకువస్తారు.',
      ta: '"தெரியாது" என்று சொன்னால் போதும் — அழைப்பு நிற்காது. இல்லாத ஆவணங்களுக்கு முகவர் படிவங்களைக் கொண்டு வந்து உதவுவார்.',
      kn: '"ಗೊತ್ತಿಲ್ಲ" ಎಂದು ಹೇಳಿದರೆ ಸಾಕು — ಕರೆ ನಿಲ್ಲುವುದಿಲ್ಲ. ಇಲ್ಲದ ದಾಖಲೆಗಳಿಗೆ ಏಜೆಂಟ್ ಫಾರ್ಮ್ ತಂದು ಸಹಾಯ ಮಾಡುತ್ತಾರೆ.',
      mr: 'फक्त "माहित नाही" म्हणा — तुमचा कॉल थांबणार नाही. नसलेल्या कागदपत्रांसाठी एजंट योग्य फॉर्म घेऊन येतात.',
      bn: 'শুধু "জানি না" বলুন — আপনার কল থামবে না। যে কাগজপত্র নেই তার জন্য এজেন্ট প্রয়োজনীয় ফর্ম নিয়ে এসে সাহায্য করবেন।',
    },
  },
];

interface CitizenFaqCollapsibleProps {
  language: SupportedLanguage;
}

export function CitizenFaqCollapsible({ language }: CitizenFaqCollapsibleProps) {
  const [sectionOpen, setSectionOpen] = useState(false);
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(CITIZEN_FAQS[0].id);

  return (
    <div
      data-testid="citizen-faq-collapsible"
      className="mt-1 mb-3 rounded-[12px] border border-[#15181C]/12 bg-[#EAE5DB]/35 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setSectionOpen((prev) => !prev)}
        aria-expanded={sectionOpen}
        aria-controls="citizen-faq-panel"
        data-testid="citizen-faq-toggle"
        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-semibold text-[#15181C] hover:bg-[#EAE5DB]/70 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <HelpCircle className="h-3.5 w-3.5 text-[#C85A3A] shrink-0" />
          <span className="break-words">{pickLocale(FAQ_PANEL_TITLE, language)}</span>
        </span>
        <span className="inline-flex items-center gap-2 shrink-0 text-[11px] font-medium text-[#4D535E]">
          <span className="tabular-mono">{CITIZEN_FAQS.length} Q&amp;As</span>
          {sectionOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#4D535E]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#4D535E]" />
          )}
        </span>
      </button>

      {sectionOpen && (
        <div
          id="citizen-faq-panel"
          data-testid="citizen-faq-content"
          className="border-t border-[#15181C]/10 bg-[#FCFBF8]/90 divide-y divide-[#15181C]/8"
        >
          {CITIZEN_FAQS.map((item) => {
            const expanded = openQuestionId === item.id;
            return (
              <div key={item.id} className="px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenQuestionId(expanded ? null : item.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-start justify-between gap-3 text-left cursor-pointer group"
                >
                  <span className="flex items-baseline gap-2.5 min-w-0">
                    <span className="tabular-mono text-[11px] font-semibold text-[#C85A3A] shrink-0">
                      {item.num}
                    </span>
                    <span className="text-xs sm:text-[13px] font-semibold text-[#15181C] group-hover:text-[#C85A3A] transition-colors leading-snug">
                      {pickLocale(item.question, language)}
                    </span>
                  </span>
                  {expanded ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[#4D535E] shrink-0 mt-0.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#4D535E] shrink-0 mt-0.5" />
                  )}
                </button>
                {expanded && (
                  <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#4D535E] max-w-[60ch]">
                    {pickLocale(item.answer, language)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
