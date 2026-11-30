import { SchemeDefinition } from '../types/welfare';

/**
 * Complete JanSahayak Voice Welfare Scheme Catalogue
 * 70 Central Government schemes across 14 central categories + 11 Telangana State schemes = 81 schemes.
 */
export const SCHEMES_CATALOGUE: SchemeDefinition[] = [
  // =========================================================================
  // 1. HEALTH (6 Central Schemes)
  // =========================================================================
  {
    id: 'pm-jay',
    name: 'Ayushman Bharat PM-JAY',
    localName: {
      en: 'Ayushman Bharat PM-JAY Health Cover',
      hi: 'आयुष्मान भारत पीएम-जय स्वास्थ्य बीमा',
      te: 'ఆయుష్మాన్ భారత్ పీఎం-జేఏవై ఆరోగ్య బీమా',
    },
    category: 'Health',
    level: 'central',
    universal: true,
    summary: {
      en: 'Up to Rs 5 lakh per family per year cashless hospitalisation cover.',
      hi: 'प्रति परिवार सालाना 5 लाख रुपये तक का कैशलेस अस्पताल इलाज।',
      te: 'ప్రతి కుటుంబానికి ఏడాదికి రూ. 5 లక్షల వరకు ఉచిత ఆసుపత్రి చికిత్స.',
    },
    agentAction: {
      en: 'Verify ration card and family eligibility, complete biometric e-KYC, and print Ayushman card.',
      hi: 'राशन कार्ड और परिवार पात्रता जांचकर बायोमेट्रिक ई-केवाईसी पूरा करें और आयुष्मान कार्ड दें।',
      te: 'రేషన్ కార్డు ద్వారా అర్హత తనిఖీ చేసి బయోమెట్రిక్ ఈ-కేవైసీ పూర్తి చేసి ఆయుష్మాన్ కార్డు ఇవ్వడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { incomeBands: ['low', 'medium', 'unknown'] },
  },
  {
    id: 'pm-jay-70-plus',
    name: 'Ayushman Vaya Vandana (PM-JAY 70+)',
    localName: {
      en: 'Ayushman Vaya Vandana 70+ Free Health Cover',
      hi: 'आयुष्मान वय वंदना 70+ मुफ्त स्वास्थ्य कवर',
      te: 'ఆయుష్మాన్ వయ వందన 70+ ఉచిత ఆరోగ్య బీమా',
    },
    category: 'Health',
    level: 'central',
    summary: {
      en: 'Free Rs 5 lakh annual health cover for all senior citizens aged 70 and above regardless of income.',
      hi: '70 वर्ष से ऊपर के सभी वरिष्ठ नागरिकों के लिए आय की सीमा के बिना 5 लाख रुपये का स्वास्थ्य बीमा।',
      te: '70 ఏళ్లు పైబడిన సీనియర్ సిటిజన్లందరికీ ఆదాయంతో సంబంధం లేకుండా రూ. 5 లక్షల ఆరోగ్య బీమా.',
    },
    agentAction: {
      en: 'Register senior citizen on Ayushman 70+ portal with face/fingerprint KYC at home.',
      hi: 'घर पर फेस/फिंगरप्रिंट केवाईसी से आयुष्मान 70+ पोर्टल पर पंजीकरण करें।',
      te: 'ఇంటి వద్దే బయోమెట్రిక్ కేవైసీతో ఆయుష్మాన్ 70+ కార్డు నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { minAge: 70 },
  },
  {
    id: 'pm-bjp',
    name: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana',
    localName: {
      en: 'PM Janaushadhi Affordable Medicines',
      hi: 'प्रधानमंत्री भारतीय जनऔषधि परियोजना',
      te: 'ప్రధానమంత్రి జనౌషధి తక్కువ ధర మందులు',
    },
    category: 'Health',
    level: 'central',
    summary: {
      en: 'Quality generic medicines at 50–90% lower cost at Janaushadhi Kendras.',
      hi: 'जनऔषधि केंद्रों पर 50 से 90% कम कीमत पर गुणवत्तापूर्ण दवाएं।',
      te: 'జనౌషధి కేంద్రాలలో 50-90% తక్కువ ధరకే నాణ్యమైన మందులు.',
    },
    agentAction: {
      en: 'Share nearest Janaushadhi Kendra address and help match regular prescriptions.',
      hi: 'नजदीकी जनऔषधि केंद्र का पता और नियमित दवाओं की जानकारी दें।',
      te: 'సమీప జనౌషధి కేంద్రం చిరునామా మరియు మందుల వివరాలను అందించడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { ageBands: ['60_plus'], incomeBands: ['low', 'medium'] },
  },
  {
    id: 'jsy',
    name: 'Janani Suraksha Yojana (JSY)',
    localName: {
      en: 'Janani Suraksha Yojana Maternal Cash Aid',
      hi: 'जननी सुरक्षा योजना मातृत्व सहायता',
      te: 'జననీ సురక్ష యోజన ప్రసూతి సహాయం',
    },
    category: 'Health',
    level: 'central',
    summary: {
      en: 'Cash assistance for institutional delivery for rural pregnant women.',
      hi: 'ग्रामीण गर्भवती महिलाओं को अस्पताल में प्रसव के लिए नकद सहायता।',
      te: 'గ్రామీణ గర్భిణీ స్త్రీలకు ఆసుపత్రి ప్రసవం కోసం ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Link ASHA maternal card and bank account for JSY cash transfer.',
      hi: 'आशा कार्ड और बैंक खाते को जेएसवाई सहायता से जोड़ें।',
      te: 'ఆశా కార్డు మరియు బ్యాంకు ఖాతాను జేఎస్వై సహాయానికి అనుసంధానించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: {
      genders: ['female'],
      minAge: 21,
      maxAge: 45,
      occupations: ['homemaker', 'farmer', 'wage_worker', 'artisan', 'street_vendor', 'small_business'],
      incomeBands: ['low'],
    },
  },
  {
    id: 'nikshay-poshan',
    name: 'Nikshay Poshan Yojana (TB Nutrition)',
    localName: {
      en: 'Nikshay Poshan Yojana Nutrition Aid',
      hi: 'निक्षय पोषण योजना पोषण सहायता',
      te: 'నిక్షయ్ పోషణ్ యోజన పోషకాహార సహాయం',
    },
    category: 'Health',
    level: 'central',
    summary: {
      en: 'Rs 1,000/month nutritional support for notified TB patients during treatment.',
      hi: 'टीबी मरीजों को इलाज के दौरान प्रति माह 1,000 रुपये की पोषण सहायता।',
      te: 'టీబీ చికిత్స పొందుతున్న వారికి నెలకు రూ. 1,000 పోషకాహార సహాయం.',
    },
    agentAction: {
      en: 'Confirm PHC notification status and link bank account for monthly DBT.',
      hi: 'पीएचसी पंजीकरण जांचकर मासिक डीबीटी के लिए बैंक खाता जोड़ें।',
      te: 'పీహెచ్‌సీ నమోదు తనిఖీ చేసి నెలవారీ డీబీటీకి బ్యాంకు ఖాతా లింక్ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { incomeBands: ['low'], occupations: ['wage_worker'] },
  },
  {
    id: 'abdm-abha',
    name: 'Ayushman Bharat Health Account (ABHA)',
    localName: {
      en: 'ABHA Digital Health ID',
      hi: 'आभा डिजिटल स्वास्थ्य पहचान पत्र',
      te: 'ఆభా డిజిటల్ ఆరోగ్య కార్డు',
    },
    category: 'Health',
    level: 'central',
    summary: {
      en: 'Portable digital health ID to store prescriptions and lab reports across public clinics.',
      hi: 'सरकारी अस्पतालों में पर्चों और जांच रिपोर्ट के लिए डिजिटल हेल्थ आईडी।',
      te: 'ప్రభుత్వ ఆసుపత్రులలో వైద్య నివేదికలను భద్రపరిచే డిజిటల్ ఆరోగ్య కార్డు.',
    },
    agentAction: {
      en: 'Create ABHA card during home visit and hand over laminated print.',
      hi: 'घर पर आभा आईडी बनाएं और प्रिंट कॉपी दें।',
      te: 'ఇంటి వద్దే ఆభా కార్డు తయారు చేసి ప్రింట్ కాపీ ఇవ్వడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { ageBands: ['18_30', '18_59'], incomeBands: ['low', 'medium'] },
  },

  // =========================================================================
  // 2. FOOD (4 Central Schemes)
  // =========================================================================
  {
    id: 'nfsa-ration',
    name: 'NFSA Subsidised Ration & PMGKAY Free Foodgrains',
    localName: {
      en: 'NFSA Ration Card & Free Monthly Grains',
      hi: 'एनएफएसए राशन कार्ड और मुफ्त अनाज (पीएमजीकेएवाई)',
      te: 'ఎన్‌ఎఫ్‌ఎస్‌ఏ రేషన్ కార్డు మరియు ఉచిత బియ్యం',
    },
    category: 'Food',
    level: 'central',
    universal: true,
    summary: {
      en: 'Free monthly rice/wheat entitlement (5 kg per member) under National Food Security Act.',
      hi: 'राष्ट्रीय खाद्य सुरक्षा कानून के तहत प्रति सदस्य हर माह 5 किलो मुफ्त अनाज।',
      te: 'జాతీయ ఆహార భద్రతా చట్టం కింద ప్రతి సభ్యునికి నెలకు 5 కిలోల ఉచిత బియ్యం.',
    },
    agentAction: {
      en: 'Check ration card status, complete pending 5-year e-KYC, or file new/member-addition request.',
      hi: 'राशन कार्ड की स्थिति जांचें, ई-केवाईसी पूरा करें या नए कार्ड/सदस्य जोड़ने का आवेदन करें।',
      te: 'రేషన్ కార్డు స్థితిని తనిఖీ చేసి, పెండింగ్ ఈ-కేవైసీ పూర్తి చేయడం లేదా కొత్త దరఖాస్తు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { incomeBands: ['low', 'medium', 'unknown'] },
    deadlineNote: {
      en: 'Ration e-KYC renewal is required every 5 years so grain delivery never pauses.',
      hi: 'अनाज वितरण जारी रखने के लिए हर 5 साल में राशन ई-केवाईसी जरूरी है।',
      te: 'రేషన్ ఆగకుండా ఉండటానికి ప్రతి 5 ఏళ్లకు ఒకసారి రేషన్ ఈ-కేవైసీ చేయించుకోవాలి.',
    },
  },
  {
    id: 'aay-ration',
    name: 'Antyodaya Anna Yojana (AAY)',
    localName: {
      en: 'Antyodaya Anna Yojana (35 kg Family Grains)',
      hi: 'अंत्योदय अन्न योजना (35 किलो अनाज)',
      te: 'అంత్యోదయ అన్న యోజన (35 కిలోల ఆహార ధాన్యాలు)',
    },
    category: 'Food',
    level: 'central',
    summary: {
      en: '35 kg of monthly foodgrains per household for the poorest rural families.',
      hi: 'सबसे जरूरतमंद ग्रामीण परिवारों को हर महीने 35 किलो अनाज।',
      te: 'అత్యంత పేద గ్రామీణ కుటుంబాలకు నెలకు 35 కిలోల ఆహార ధాన్యాలు.',
    },
    agentAction: {
      en: 'Assess AAY priority upgrade eligibility with Tahsildar office paperwork.',
      hi: 'तहसीलदार कार्यालय के लिए अंत्योदय श्रेणी अपग्रेड आवेदन तैयार करें।',
      te: 'అంత్యోదయ కార్డు అప్‌గ్రేడ్ అర్హత కోసం తహసీల్దార్ దరఖాస్తు సిద్ధం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { incomeBands: ['low'], occupations: ['wage_worker', 'senior_retired'] },
  },
  {
    id: 'annapurna-food',
    name: 'Annapurna Scheme (Seniors Without Pension)',
    localName: {
      en: 'Annapurna Free Grain Scheme for Seniors',
      hi: 'अन्नपूर्णा योजना (पेंशन रहित बुजुर्गों के लिए अनाज)',
      te: 'అన్నపూర్ణ పథకం (పెన్షన్ లేని వృద్ధులకు ఉచిత బియ్యం)',
    },
    category: 'Food',
    level: 'central',
    summary: {
      en: '10 kg free foodgrains per month for destitute senior citizens aged 65+ not receiving IGNOAPS.',
      hi: '65+ आयु के जिन बुजुर्गों को वृद्धावस्था पेंशन नहीं मिलती, उन्हें हर माह 10 किलो मुफ्त अनाज।',
      te: 'వృద్ధాప్య పెన్షన్ పొందని 65 ఏళ్లు పైబడిన వారికి నెలకు 10 కిలోల ఉచిత బియ్యం.',
    },
    agentAction: {
      en: 'Verify pension non-receipt status and submit Annapurna entitlement form if eligible.',
      hi: 'पेंशन स्थिति की पुष्टि करके अन्नपूर्णा योजना का फॉर्म जमा करें।',
      te: 'పెన్షన్ లేని పక్షంలో అన్నపూర్ణ పథకం కోసం దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { minAge: 65, incomeBands: ['low'] },
  },
  {
    id: 'onorc-portability',
    name: 'One Nation One Ration Card (ONORC)',
    localName: {
      en: 'One Nation One Ration Card Portability',
      hi: 'वन नेशन वन राशन कार्ड पोर्टेबिलिटी',
      te: 'వన్ నేషన్ వన్ రేషన్ కార్డు సదుపాయం',
    },
    category: 'Food',
    level: 'central',
    summary: {
      en: 'Draw your ration quota from any fair price shop across India when migrating for work.',
      hi: 'काम के लिए बाहर जाने पर देश की किसी भी राशन दुकान से अनाज लेने की सुविधा।',
      te: 'ఉపాధి కోసం ఇతర ప్రాంతాలకు వెళ్లినప్పుడు దేశంలో ఎక్కడి నుండైనా రేషన్ తీసుకునే సదుపాయం.',
    },
    agentAction: {
      en: 'Verify Aadhaar seeding on ration card so migrant portability works smoothly.',
      hi: 'राशन कार्ड में आधार सीडिंग जांचें ताकि पोर्टेबिलिटी सुचारू चले।',
      te: 'రేషన్ కార్డుకు ఆధార్ లింక్ సరిచూసి పోర్టబిలిటీని ప్రారంభించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { occupations: ['wage_worker', 'street_vendor'], incomeBands: ['low'] },
  },

  // =========================================================================
  // 3. HOUSING (4 Central Schemes)
  // =========================================================================
  {
    id: 'pmay-g',
    name: 'Pradhan Mantri Awaas Yojana – Gramin (PMAY-G)',
    localName: {
      en: 'PMAY-Gramin Rural Housing Grant',
      hi: 'प्रधानमंत्री आवास योजना - ग्रामीण (पक्का मकान)',
      te: 'ప్రధానమంత్రి ఆవాస్ యోజన - గ్రామీణ గృహ నిర్మాణం',
    },
    category: 'Housing',
    level: 'central',
    universal: true,
    summary: {
      en: 'Financial assistance of Rs 1.20 lakh (plains) for building a pucca rural house with toilet.',
      hi: 'ग्रामीण परिवारों को पक्का मकान बनाने के लिए 1.20 लाख रुपये की सहायता।',
      te: 'గ్రామీణ కుటుంబాలకు పక్కా ఇల్లు నిర్మించుకోవడానికి రూ. 1.20 లక్షల ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Check AwaasPlus waitlist status, capture geo-tagged house verification, and assist Gram Sabha enrolment.',
      hi: 'आवास प्लस सूची जांचें और ग्राम सभा के माध्यम से पक्के मकान का आवेदन तैयार करें।',
      te: 'ఆవాస్ ప్లస్ జాబితాను తనిఖీ చేసి గ్రామసభ ద్వారా పక్కా ఇంటి దరఖాస్తును సిద్ధం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account', 'job_card'],
    eligibility: { incomeBands: ['low', 'medium', 'unknown'] },
  },
  {
    id: 'pmay-u',
    name: 'Pradhan Mantri Awas Yojana – Urban (PMAY-U 2.0)',
    localName: {
      en: 'PMAY-Urban Affordable Housing Aid',
      hi: 'प्रधानमंत्री आवास योजना - शहरी',
      te: 'ప్రధానమంత్రి ఆవాస్ యోజన - పట్టణ గృహ సహాయం',
    },
    category: 'Housing',
    level: 'central',
    summary: {
      en: 'Interest subsidy or beneficiary-led house construction support for town/semi-urban families.',
      hi: 'कस्बे व शहरी गरीब परिवारों को घर निर्माण या ब्याज सब्सिडी सहायता।',
      te: 'పట్టణ ప్రాంత పేద కుటుంబాలకు ఇంటి నిర్మాణం లేదా వడ్డీ రాయితీ సహాయం.',
    },
    agentAction: {
      en: 'Check municipal town eligibility and prepare PMAY-U 2.0 survey application.',
      hi: 'नगरपालिका पात्रता जांचकर पीएमएवाई-शहरी आवेदन तैयार करें।',
      te: 'మునిసిపల్ పట్టణ అర్హత తనిఖీ చేసి దరఖాస్తును సిద్ధం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { incomeBands: ['medium'], occupations: ['street_vendor', 'small_business'] },
  },
  {
    id: 'sbm-gramin',
    name: 'Swachh Bharat Mission – Gramin (IHHL Toilet Grant)',
    localName: {
      en: 'Swachh Bharat Household Toilet Grant',
      hi: 'स्वच्छ भारत मिशन - ग्रामीण शौचालय सहायता',
      te: 'స్వచ్ఛ భారత్ గ్రామీణ మరుగుదొడ్డి సహాయం',
    },
    category: 'Housing',
    level: 'central',
    summary: {
      en: 'Rs 12,000 incentive for constructing an individual household latrine.',
      hi: 'घर में शौचालय निर्माण के लिए 12,000 रुपये की प्रोत्साहन राशि।',
      te: 'ఇంటి వద్ద మరుగుదొడ్డి నిర్మాణానికి రూ. 12,000 ప్రోత్సాహక నిధి.',
    },
    agentAction: {
      en: 'Submit Gram Panchayat IHHL request if household lacks a functional toilet.',
      hi: 'यदि घर में शौचालय नहीं है तो ग्राम पंचायत में आवेदन दर्ज करें।',
      te: 'ఇంట్లో మరుగుదొడ్డి లేకుంటే గ్రామ పంచాయతీలో దరఖాస్తు నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { incomeBands: ['low'], occupations: ['wage_worker', 'homemaker'] },
  },
  {
    id: 'svamitva',
    name: 'SVAMITVA Rural Property Card',
    localName: {
      en: 'SVAMITVA Village House Property Card',
      hi: 'स्वामित्व ग्रामीण संपत्ति कार्ड',
      te: 'స్వామిత్వ గ్రామీణ ఇంటి ఆస్తి కార్డు',
    },
    category: 'Housing',
    level: 'central',
    summary: {
      en: 'Official legal ownership property card for rural abadi residential land.',
      hi: 'गांव के आवासीय मकान की कानूनी मालिकाना पर्ची (प्रॉपर्टी कार्ड)।',
      te: 'గ్రామీణ నివాస గృహాలకు చట్టబద్ధమైన యాజమాన్య ఆస్తి కార్డు.',
    },
    agentAction: {
      en: 'Check village drone-survey status and download property card from Panchayat portal.',
      hi: 'गांव का ड्रोन सर्वे स्टेटस जांचकर प्रॉपर्टी कार्ड डाउनलोड करें।',
      te: 'గ్రామ డ్రోన్ సర్వే స్థితిని తనిఖీ చేసి ఆస్తి కార్డును డౌన్‌లోడ్ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'land_papers'],
    eligibility: { occupations: ['farmer', 'artisan'], incomeBands: ['low', 'medium'] },
  },

  // =========================================================================
  // 4. PENSIONS (5 Central Schemes)
  // =========================================================================
  {
    id: 'ignoaps',
    name: 'IGNOAPS Old-Age Pension (NSAP)',
    localName: {
      en: 'IGNOAPS Old-Age Monthly Pension',
      hi: 'इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना (IGNOAPS)',
      te: 'ఇందిరా గాంధీ జాతీయ వృద్ధాప్య పెన్షన్ (IGNOAPS)',
    },
    category: 'Pensions',
    level: 'central',
    summary: {
      en: 'Monthly old-age pension for BPL / low-income citizens aged 60 years and above (topped up by state pension).',
      hi: '60 वर्ष और उससे अधिक आयु के कम आय वाले नागरिकों के लिए मासिक वृद्धावस्था पेंशन।',
      te: '60 ఏళ్లు మరియు అంతకంటే ఎక్కువ వయస్సు ఉన్న పేద వృద్ధులకు నెలవారీ వృద్ధాప్య పెన్షన్.',
    },
    agentAction: {
      en: 'Verify age proof and income eligibility, fill NSAP/state pension form, and set up annual life-certificate reminder.',
      hi: 'आयु प्रमाण और पात्रता जांचकर वृद्धावस्था पेंशन फॉर्म भरें और जीवन प्रमाण पत्र अनुस्मारक सेट करें।',
      te: 'వయస్సు ధ్రువీకరణ తనిఖీ చేసి వృద్ధాప్య పెన్షన్ ఫారం పూర్తి చేసి వార్షిక లైఫ్ సర్టిఫికెట్ గుర్తు సెట్ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account'],
    eligibility: { minAge: 60, incomeBands: ['low', 'unknown'] },
    deadlineNote: {
      en: 'Every November: submit your annual Jeevan Pramaan (life certificate) so IGNOAPS pension keeps arriving.',
      hi: 'हर नवंबर: वृद्धावस्था पेंशन जारी रखने के लिए वार्षिक जीवन प्रमाण पत्र जमा करें।',
      te: 'ప్రతి నవంబర్‌లో: వృద్ధాప్య పెన్షన్ ఆగకుండా వార్షిక లైఫ్ సర్టిఫికెట్ సమర్పించాలి.',
    },
  },
  {
    id: 'ignwps',
    name: 'IGNWPS National Widow Pension',
    localName: {
      en: 'Indira Gandhi National Widow Pension',
      hi: 'इंदिरा गांधी राष्ट्रीय विधवा पेंशन योजना',
      te: 'ఇందిరా గాంధీ జాతీయ వితంతు పెన్షన్ పథకం',
    },
    category: 'Pensions',
    level: 'central',
    summary: {
      en: 'Monthly social security pension for widowed women aged 40–79 from BPL households.',
      hi: 'बीपीएल परिवारों की 40 से 79 वर्ष की विधवा महिलाओं को मासिक पेंशन।',
      te: 'పేద కుటుంబాలలోని 40–79 ఏళ్ల వితంతు మహిళలకు నెలవారీ పెన్షన్.',
    },
    agentAction: {
      en: 'Verify widow certificate and submit NSAP widow pension file.',
      hi: 'विधवा प्रमाण पत्र जांचकर एनएसएपी पेंशन आवेदन जमा करें।',
      te: 'వితంతు ధ్రువీకరణ పత్రం తనిఖీ చేసి పెన్షన్ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account'],
    eligibility: { genders: ['female'], minAge: 40, maxAge: 79, incomeBands: ['low'] },
  },
  {
    id: 'apy',
    name: 'Atal Pension Yojana (APY)',
    localName: {
      en: 'Atal Pension Yojana Guaranteed Pension',
      hi: 'अटल पेंशन योजना',
      te: 'అటల్ పెన్షన్ యోజన',
    },
    category: 'Pensions',
    level: 'central',
    summary: {
      en: 'Guaranteed monthly pension of Rs 1,000–5,000 after age 60 for citizens aged 18–40.',
      hi: '18 से 40 वर्ष के नागरिकों के लिए 60 वर्ष के बाद 1,000 से 5,000 रुपये मासिक गारंटीड पेंशन।',
      te: '18–40 ఏళ్ల వారికి 60 ఏళ్ల తర్వాత నెలకు రూ. 1,000 నుండి 5,000 హామీ పెన్షన్.',
    },
    agentAction: {
      en: 'Enrol through Bank Mitra / Post Office savings account with auto-debit consent.',
      hi: 'बैंक मित्र या डाकघर खाते के माध्यम से अटल पेंशन योजना में नामांकन करें।',
      te: 'బ్యాంక్ మిత్ర లేదా పోస్ట్ ఆఫీస్ ఖాతా ద్వారా అటల్ పెన్షన్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: {
      minAge: 18,
      maxAge: 40,
      occupations: ['farmer', 'wage_worker', 'job_seeker', 'street_vendor', 'homemaker', 'artisan', 'small_business'],
      incomeBands: ['low', 'medium'],
    },
    deadlineNote: {
      en: 'APY entry closes at age 40 — enrol early for lower monthly contributions.',
      hi: 'अटल पेंशन योजना में प्रवेश 40 वर्ष की आयु तक ही खुलता है — जल्दी जुड़ें।',
      te: 'అటల్ పెన్షన్ యోజనలో చేరడానికి గరిష్ట వయస్సు 40 ఏళ్లు — త్వరగా చేరండి.',
    },
  },
  {
    id: 'pm-sym',
    name: 'PM Shram Yogi Maan-Dhan (PM-SYM)',
    localName: {
      en: 'PM Shram Yogi Maan-Dhan Worker Pension',
      hi: 'प्रधानमंत्री श्रम योगी मान-धन पेंशन',
      te: 'పీఎం శ్రమ్ యోగి మాన్-ధన్ కార్మిక పెన్షన్',
    },
    category: 'Pensions',
    level: 'central',
    summary: {
      en: 'Rs 3,000/month pension at age 60 for unorganised workers aged 18–40 with matching govt contribution.',
      hi: 'असंगठित क्षेत्र के 18-40 वर्ष के श्रमिकों को 60 वर्ष की आयु पर 3,000 रुपये मासिक पेंशन।',
      te: '18–40 ఏళ్ల అసంఘటిత కార్మికులకు 60 ఏళ్ల తర్వాత నెలకు రూ. 3,000 పెన్షన్.',
    },
    agentAction: {
      en: 'Register worker via CSC using e-Shram / Aadhaar and bank passbook.',
      hi: 'ई-श्रम/आधार और बैंक पासबुक से सीएससी पर पंजीकरण करें।',
      te: 'ఈ-శ్రమ్/ఆధార్ మరియు బ్యాంకు పాస్‌బుక్‌తో సీఎస్‌సీలో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'e_shram'],
    eligibility: {
      minAge: 18,
      maxAge: 40,
      occupations: ['wage_worker', 'street_vendor', 'artisan'],
      incomeBands: ['low'],
    },
    deadlineNote: {
      en: 'PM-SYM entry closes at age 40 — join early to lock lower monthly dues.',
      hi: 'पीएम-एसवाईएम में प्रवेश 40 वर्ष की आयु तक सीमित है।',
      te: 'పీఎం-ఎస్‌వైఎమ్ ప్రవేశం 40 ఏళ్ల వయస్సుతో ముగుస్తుంది.',
    },
  },
  {
    id: 'pm-kmy',
    name: 'PM Kisan Maan-Dhan Yojana (PM-KMY)',
    localName: {
      en: 'PM Kisan Maan-Dhan Farmer Pension',
      hi: 'प्रधानमंत्री किसान मान-धन पेंशन योजना',
      te: 'పీఎం కిసాన్ మాన్-ధన్ రైతు పెన్షన్',
    },
    category: 'Pensions',
    level: 'central',
    summary: {
      en: 'Rs 3,000/month pension after age 60 for small & marginal farmers enrolling between ages 18 and 40.',
      hi: '18 से 40 वर्ष के लघु व सीमांत किसानों के लिए 60 वर्ष के बाद 3,000 रुपये मासिक पेंशन।',
      te: '18 నుండి 40 ఏళ్ల చిన్న, సన్నకారు రైతులకు 60 ఏళ్ల తర్వాత నెలకు రూ. 3,000 పెన్షన్.',
    },
    agentAction: {
      en: 'Register small farmer at home via CSC and link optional PM-KISAN deduction.',
      hi: 'सीएससी के जरिए घर पर किसान का नामांकन करें।',
      te: 'సీఎస్‌సీ ద్వారా ఇంటి వద్దే రైతు పెన్షన్ నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'land_papers'],
    eligibility: { minAge: 18, maxAge: 40, occupations: ['farmer'], incomeBands: ['low', 'medium'] },
  },

  // =========================================================================
  // 5. FARMING (7 Central Schemes — includes PM-KISAN & mandatory PMFBY near-miss!)
  // =========================================================================
  {
    id: 'pm-kisan',
    name: 'PM-KISAN Samman Nidhi',
    localName: {
      en: 'PM-KISAN Samman Nidhi (Rs 6,000/yr)',
      hi: 'पीएम-किसान सम्मान निधि (6,000 रुपये सालाना)',
      te: 'పీఎం-కిసాన్ సమ్మాన్ నిధి (ఏడాదికి రూ. 6,000)',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Rs 6,000 per year income support in 3 equal instalments directly to farmer family bank accounts.',
      hi: 'किसान परिवारों को तीन किस्तों में सालाना 6,000 रुपये की सीधी आर्थिक सहायता।',
      te: 'రైతు కుటుంబాలకు మూడు విడతల్లో ఏడాదికి రూ. 6,000 నేరుగా బ్యాంకు ఖాతాలో జమ.',
    },
    agentAction: {
      en: 'Check PM-KISAN beneficiary status, complete land-seeding & e-KYC, or register farmer with land passbook.',
      hi: 'पीएम-किसान स्टेटस जांचें, भूमि सीडिंग व ई-केवाईसी पूरा करें या नया पंजीकरण करें।',
      te: 'పీఎం-కిసాన్ స్థితిని తనిఖీ చేసి, భూమి సీడింగ్ మరియు ఈ-కేవైసీ పూర్తి చేయడం లేదా కొత్త నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'land_papers'],
    eligibility: { occupations: ['farmer'], minAge: 18 },
  },
  {
    id: 'pmfby',
    name: 'PM Fasal Bima Yojana (PMFBY Crop Insurance)',
    localName: {
      en: 'PMFBY Crop Insurance',
      hi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
      te: 'ప్రధానమంత్రి ఫసల్ బీమా యోజన (పంట బీమా)',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Low-premium crop insurance protecting against flood, drought, hail, and pest loss (1.5%–2% farmer share).',
      hi: 'सूखा, बाढ़ या कीट से फसल नुकसान पर कम प्रीमियम (1.5%–2%) में फसल बीमा सुरक्षा।',
      te: 'వరదలు, కరువు లేదా తెగుళ్ల వల్ల పంట నష్టానికి తక్కువ ప్రీమియంతో పంట బీమా రక్షణ.',
    },
    agentAction: {
      en: 'Complete crop-sowing declaration and enrol insured acreage on NCIP before seasonal cut-off.',
      hi: 'बुवाई प्रमाण पत्र के साथ कट-ऑफ से पहले फसल बीमा पोर्टल पर पंजीकरण करें।',
      te: 'పంట సాగు ధ్రువీకరణతో గడువు లోపు ఫసల్ బీమా పోర్టల్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'land_papers'],
    eligibility: { occupations: ['farmer'], minAge: 18 },
    nearMiss: {
      factKey: 'sowed_crop_this_season',
      expectedAnswer: 'yes',
      requiresSchemeId: 'pm-kisan',
      question: {
        en: 'Did you sow a crop this season?',
        hi: 'क्या आपने इस मौसम में फसल बोई है?',
        te: 'ఈ సీజన్‌లో మీరు పంట వేశారా?',
      },
    },
    deadlineNote: {
      en: 'PMFBY cut-offs: Kharif ~31 July / Rabi ~31 December — report crop loss within 72 hours.',
      hi: 'पीएमएफबीवाई अंतिम तिथि: खरीफ ~31 जुलाई / रबी ~31 दिसंबर — नुकसान की सूचना 72 घंटे में दें।',
      te: 'పీఎంఎఫ్‌బీవై గడువు: ఖరీఫ్ ~జూలై 31 / రబీ ~డిసెంబర్ 31 — పంట నష్టాన్ని 72 గంటల్లో తెలియజేయాలి.',
    },
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC)',
    localName: {
      en: 'Kisan Credit Card Low-Interest Crop Loan',
      hi: 'किसान क्रेडिट कार्ड (कम ब्याज फसल ऋण)',
      te: 'కిసాన్ క్రెడిట్ కార్డు (తక్కువ వడ్డీ పంట రుణం)',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Short-term crop and allied credit at effective 4% interest on timely repayment.',
      hi: 'समय पर भुगतान करने पर मात्र 4% प्रभावी ब्याज दर पर फसल और पशुपालन ऋण।',
      te: 'సకాలంలో చెల్లిస్తే కేవలం 4% వడ్డీతో పంట మరియు అనుబంధ రుణ సదుపాయం.',
    },
    agentAction: {
      en: 'Prepare KCC application kit with Bank Mitra using land record and Aadhaar.',
      hi: 'भूमि रिकॉर्ड और आधार के साथ बैंक मित्र के जरिए केसीसी आवेदन तैयार करें।',
      te: 'భూమి పత్రాలు మరియు ఆధార్‌తో బ్యాంక్ మిత్ర ద్వారా కేసీసీ దరఖాస్తు సిద్ధం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'land_papers'],
    eligibility: { occupations: ['farmer'], minAge: 18, maxAge: 75 },
  },
  {
    id: 'soil-health-card',
    name: 'Soil Health Card Scheme',
    localName: {
      en: 'Soil Health Card Free Soil Testing',
      hi: 'मृदा स्वास्थ्य कार्ड योजना',
      te: 'సాయిల్ హెల్త్ కార్డు (భూసార పరీక్ష)',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Free soil nutrient testing and crop-wise fertiliser recommendations every 2 years.',
      hi: 'हर 2 साल में मुफ्त मिट्टी जांच और फसल अनुसार खाद की सटीक सलाह।',
      te: 'ప్రతి రెండేళ్లకు ఉచిత మట్టి పరీక్ష మరియు ఎరువుల సూచనలు.',
    },
    agentAction: {
      en: 'Register plot with Mandal Agriculture Officer for soil sample collection.',
      hi: 'मिट्टी नमूना जांच के लिए मंडल कृषि अधिकारी के पास खेत दर्ज कराएं।',
      te: 'మట్టి నమూనా పరీక్ష కోసం మండల వ్యవసాయ అధికారి వద్ద నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'land_papers'],
    eligibility: { occupations: ['farmer'] },
  },
  {
    id: 'pm-kusum',
    name: 'PM-KUSUM Solar Pump Subsidy',
    localName: {
      en: 'PM-KUSUM Solar Irrigation Pump',
      hi: 'पीएम-कुसुम सोलर पंप सब्सिडी',
      te: 'పీఎం-కుసుమ్ సోలార్ పంపు సబ్సిడీ',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Up to 60% subsidy on standalone solar agricultural water pumps.',
      hi: 'खेत में सोलर सिंचाई पंप लगवाने पर 60% तक सरकारी सब्सिडी।',
      te: 'వ్యవసాయ సోలార్ పంపు సెట్లపై 60% వరకు ప్రభుత్వ రాయితీ.',
    },
    agentAction: {
      en: 'Check state solar pump quota and submit land + borewell declaration.',
      hi: 'राज्य सोलर पंप कोटा जांचकर आवेदन दर्ज करें।',
      te: 'రాష్ట్ర సోలార్ పంపు కోటా తనిఖీ చేసి దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'land_papers'],
    eligibility: { occupations: ['farmer'], incomeBands: ['low', 'medium'] },
  },
  {
    id: 'e-nam',
    name: 'e-NAM National Agriculture Market',
    localName: {
      en: 'e-NAM Transparent Mandi Selling',
      hi: 'ई-नाम ऑनलाइन कृषि मंडी पंजीकरण',
      te: 'ఈ-నామ్ జాతీయ వ్యవసాయ మార్కెట్',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Sell farm produce transparently across linked mandis with direct bank payment.',
      hi: 'जुड़ी हुई मंडियों में पारदर्शी बोली और सीधे बैंक भुगतान के साथ फसल बिक्री।',
      te: 'అనుసంధానిత మార్కెట్లలో పారదర్శక ధరతో పంట విక్రయం మరియు నేరుగా బ్యాంకు చెల్లింపు.',
    },
    agentAction: {
      en: 'Register farmer ID on nearest e-NAM mandi portal.',
      hi: 'नजदीकी ई-नाम मंडी पोर्टल पर किसान आईडी बनाएं।',
      te: 'సమీప ఈ-నామ్ మార్కెట్ పోర్టల్‌లో రైతు ఐడీ నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { occupations: ['farmer'] },
  },
  {
    id: 'pkvy-organic',
    name: 'Paramparagat Krishi Vikas Yojana (PKVY)',
    localName: {
      en: 'PKVY Organic Farming Support',
      hi: 'परंपरागत कृषि विकास योजना (जैविक खेती)',
      te: 'పరంపరాగత కృషి వికాస్ యోజన (సేంద్రియ వ్యవసాయం)',
    },
    category: 'Farming',
    level: 'central',
    summary: {
      en: 'Cluster support and input assistance for adopting certified organic farming.',
      hi: 'प्रमाणित जैविक खेती अपनाने के लिए समूह सहायता और इनपुट अनुदान।',
      te: 'సేంద్రియ వ్యవసాయం కోసం సమూహ మద్దతు మరియు పెట్టుబడి సహాయం.',
    },
    agentAction: {
      en: 'Connect farmer with village FPO/organic cluster list.',
      hi: 'किसान को गांव के जैविक खेती समूह (एफपीओ) से जोड़ें।',
      te: 'రైతును గ్రామ సేంద్రియ వ్యవసాయ సమూహంతో అనుసంధానించడం.',
    },
    requiredPapers: ['aadhaar', 'land_papers'],
    eligibility: { occupations: ['farmer'], incomeBands: ['medium'] },
  },

  // =========================================================================
  // 6. WORK & SKILLS (6 Central Schemes)
  // =========================================================================
  {
    id: 'mgnrega',
    name: 'MGNREGA 100-Day Wage Guarantee',
    localName: {
      en: 'MGNREGA 100-Day Rural Work Guarantee',
      hi: 'मनरेगा 100 दिन का रोजगार गारंटी कार्ड',
      te: 'ఉపాధి హామీ (MGNREGA) 100 రోజుల పని కార్డు',
    },
    category: 'Work & Skills',
    level: 'central',
    summary: {
      en: 'Guaranteed 100 days of unskilled rural wage employment per household every financial year.',
      hi: 'हर ग्रामीण परिवार को साल में 100 दिनों के गारंटीड मजदूरी रोजगार का अधिकार।',
      te: 'ప్రతి గ్రామీణ కుటుంబానికి ఏడాదికి 100 రోజుల హామీ కూలీ ఉపాధి.',
    },
    agentAction: {
      en: 'Apply for or renew Gram Panchayat Job Card and log active work demand.',
      hi: 'ग्राम पंचायत जॉब कार्ड बनवाएं/नवीनीकरण करें और काम की मांग दर्ज करें।',
      te: 'గ్రామ పంచాయతీ జాబ్ కార్డు దరఖాస్తు లేదా పునరుద్ధరణ చేసి పని డిమాండ్ నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'job_card'],
    eligibility: { occupations: ['wage_worker', 'job_seeker', 'farmer', 'homemaker'], incomeBands: ['low'], minAge: 18 },
  },
  {
    id: 'e-shram',
    name: 'e-Shram National Unorganised Worker Card',
    localName: {
      en: 'e-Shram Worker Card & Accident Cover',
      hi: 'ई-श्रम श्रमिक कार्ड और दुर्घटना बीमा',
      te: 'ఈ-శ్రమ్ కార్మిక కార్డు మరియు ప్రమాద బీమా',
    },
    category: 'Work & Skills',
    level: 'central',
    summary: {
      en: 'Universal worker ID with Rs 2 lakh accidental insurance and linkage to welfare schemes.',
      hi: '2 लाख रुपये के दुर्घटना बीमा और कल्याण योजनाओं से जुड़ा श्रमिक पहचान पत्र।',
      te: 'రూ. 2 లక్షల ప్రమాద బీమా మరియు సంక్షేమ పథకాలతో అనుసంధానమయ్యే కార్మిక కార్డు.',
    },
    agentAction: {
      en: 'Register worker on e-Shram portal via CSC biometrics and hand over UAN card.',
      hi: 'सीएससी बायोमेट्रिक से ई-श्रम पोर्टल पर पंजीकरण करके यूएएन कार्ड दें।',
      te: 'సీఎస్‌సీ బయోమెట్రిక్ ద్వారా ఈ-శ్రమ్ పోర్టల్‌లో నమోదు చేసి యూఏఎన్ కార్డు ఇవ్వడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'e_shram'],
    eligibility: {
      minAge: 16,
      maxAge: 59,
      occupations: ['wage_worker', 'job_seeker', 'street_vendor', 'artisan', 'farmer'],
      incomeBands: ['low', 'medium'],
    },
  },
  {
    id: 'pm-vishwakarma',
    name: 'PM Vishwakarma Scheme (18 Traditional Trades)',
    localName: {
      en: 'PM Vishwakarma Artisan Toolkit & Credit',
      hi: 'पीएम विश्वकर्मा योजना (कारीगर टूलकिट और ऋण)',
      te: 'పీఎం విశ్వకర్మ పథకం (చేతివృత్తుల టూల్‌కిట్ మరియు రుణం)',
    },
    category: 'Work & Skills',
    level: 'central',
    summary: {
      en: 'Rs 15,000 toolkit grant, skill stipend, and 5% collateral-free loan for 18 traditional artisan trades.',
      hi: '18 पारंपरिक कारीगरों को 15,000 रुपये का टूलकिट, प्रशिक्षण भत्ता और 5% ब्याज पर ऋण।',
      te: '18 సాంప్రదాయ చేతివృత్తుల వారికి రూ. 15,000 టూల్‌కిట్, శిక్షణ మరియు 5% వడ్డీ రుణం.',
    },
    agentAction: {
      en: 'Complete CSC biometric registration and Gram Panchayat trade verification.',
      hi: 'सीएससी बायोमेट्रिक पंजीकरण और ग्राम पंचायत सत्यापन पूरा करें।',
      te: 'సీఎస్‌సీ బయోమెట్రిక్ నమోదు మరియు గ్రామ పంచాయతీ ధ్రువీకరణ పూర్తి చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { minAge: 18, occupations: ['artisan'] },
  },
  {
    id: 'pmkvy',
    name: 'Pradhan Mantri Kaushal Vikas Yojana (PMKVY 4.0)',
    localName: {
      en: 'PMKVY Free Skill Training & Certificate',
      hi: 'प्रधानमंत्री कौशल विकास योजना (मुफ्त प्रशिक्षण)',
      te: 'ప్రధానమంత్రి కౌశల్ వికాస్ యోజన (ఉచిత నైపుణ్య శిక్షణ)',
    },
    category: 'Work & Skills',
    level: 'central',
    summary: {
      en: 'Free short-term industry skill training and certification for youth.',
      hi: 'युवाओं के लिए मुफ्त कौशल प्रशिक्षण और सरकारी प्रमाण पत्र।',
      te: 'యువతకు ఉచిత వృత్తి నైపుణ్య శిక్షణ మరియు ప్రభుత్వ ధ్రువపత్రం.',
    },
    agentAction: {
      en: 'Register youth on Skill India Digital and list nearest training centre batches.',
      hi: 'स्किल इंडिया डिजिटल पर पंजीकरण कर नजदीकी केंद्र की जानकारी दें।',
      te: 'స్కిల్ ఇండియా డిజిటల్‌లో నమోదు చేసి సమీప శిక్షణ కేంద్రం వివరాలు ఇవ్వడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { ageBands: ['18_30'], occupations: ['student', 'wage_worker', 'job_seeker', 'artisan'] },
  },
  {
    id: 'ddu-gky',
    name: 'Deen Dayal Upadhyaya Grameen Kaushalya Yojana (DDU-GKY)',
    localName: {
      en: 'DDU-GKY Rural Youth Placement Training',
      hi: 'दीन दयाल उपाध्याय ग्रामीण कौशल्य योजना',
      te: 'దీన్ దయాళ్ ఉపాధ్యాయ గ్రామీణ కౌశల్య యోజన',
    },
    category: 'Work & Skills',
    level: 'central',
    summary: {
      en: 'Free residential skill training with guaranteed job placement support for rural youth.',
      hi: 'ग्रामीण युवाओं के लिए मुफ्त आवासीय कौशल प्रशिक्षण और नौकरी प्लेसमेंट सहायता।',
      te: 'గ్రామీణ యువతకు ఉచిత వసతితో కూడిన నైపుణ్య శిక్షణ మరియు ఉద్యోగ సహాయం.',
    },
    agentAction: {
      en: 'Register candidate in district rural skill mobilisation roster.',
      hi: 'जिला ग्रामीण कौशल शिविर सूची में नाम दर्ज करें।',
      te: 'జిల్లా గ్రామీణ నైపుణ్య శిక్షణ జాబితాలో పేరు నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { minAge: 18, maxAge: 35, incomeBands: ['low'], occupations: ['student', 'wage_worker', 'job_seeker'] },
  },
  {
    id: 'naps-nats',
    name: 'NAPS / NATS National Apprenticeship Scheme',
    localName: {
      en: 'National Apprenticeship Paid Training',
      hi: 'राष्ट्रीय शिक्षुता (अप्रेंटिसशिप) योजना',
      te: 'జాతీయ అప్రెంటిస్‌షిప్ శిక్షణ పథకం',
    },
    category: 'Work & Skills',
    level: 'central',
    summary: {
      en: 'Paid on-the-job apprenticeship training with monthly stipend for young graduates and ITI holders.',
      hi: 'युवाओं और आईटीआई पास छात्रों के लिए मासिक स्टाइपेंड के साथ ऑन-द-जॉब प्रशिक्षण।',
      te: 'యువతకు నెలవారీ స్టైఫండ్‌తో కూడిన ఉద్యోగ అనుభవ శిక్షణ.',
    },
    agentAction: {
      en: 'Set up Apprenticeship India profile with educational certificates.',
      hi: 'शैक्षिक प्रमाण पत्रों के साथ अप्रेंटिसशिप पोर्टल पर प्रोफाइल बनाएं।',
      te: 'విద్యా ధ్రువపత్రాలతో అప్రెంటిస్‌షిప్ పోర్టల్‌లో ప్రొఫైల్ సృష్టించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { ageBands: ['18_30'], occupations: ['student', 'job_seeker'] },
  },

  // =========================================================================
  // 7. BUSINESS (5 Central Schemes)
  // =========================================================================
  {
    id: 'pm-svanidhi',
    name: 'PM SVANidhi Street Vendor Micro-Credit',
    localName: {
      en: 'PM SVANidhi Street Vendor Working Capital Loan',
      hi: 'पीएम स्वनिधि स्ट्रीट वेंडर ऋण योजना',
      te: 'పీఎం స్వనిధి వీధి వ్యాపారుల రుణ పథకం',
    },
    category: 'Business',
    level: 'central',
    summary: {
      en: 'Collateral-free working capital loans starting at Rs 10,000, scaling to Rs 20,000 and Rs 50,000.',
      hi: 'स्ट्रीट वेंडरों के लिए बिना गारंटी 10,000 से 50,000 रुपये तक कार्यशील पूंजी ऋण।',
      te: 'వీధి వ్యాపారులకు పూచీకత్తు లేకుండా రూ. 10,000 నుండి రూ. 50,000 వరకు రుణం.',
    },
    agentAction: {
      en: 'Obtain municipal Letter of Recommendation and submit SVANidhi loan file.',
      hi: 'नगर निकाय अनुशंसा पत्र प्राप्त कर पीएम स्वनिधि ऋण आवेदन जमा करें।',
      te: 'మునిసిపల్ సిఫార్సు పత్రం పొంది స్వనిధి రుణ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { occupations: ['street_vendor'], minAge: 18 },
  },
  {
    id: 'pm-mudra',
    name: 'PM Mudra Yojana (Shishu / Kishor / Tarun)',
    localName: {
      en: 'PM Mudra Micro-Enterprise Loan',
      hi: 'प्रधानमंत्री मुद्रा लोन (शिशु / किशोर / तरुण)',
      te: 'ప్రధానమంత్రి ముద్ర వ్యాపార రుణం',
    },
    category: 'Business',
    level: 'central',
    summary: {
      en: 'Collateral-free micro-business loans up to Rs 10 lakh (Shishu up to Rs 50,000 for starters).',
      hi: 'छोटे व्यापार शुरू करने के लिए बिना गारंटी 50,000 से 10 लाख रुपये तक का मुद्रा ऋण।',
      te: 'చిన్న వ్యాపారాల కోసం పూచీకత్తు లేకుండా రూ. 50,000 నుండి రూ. 10 లక్షల వరకు ముద్ర రుణం.',
    },
    agentAction: {
      en: 'Prepare JanSamarth / Mudra Shishu application with Bank Mitra.',
      hi: 'बैंक मित्र के साथ जनसमर्थ / मुद्रा शिशु आवेदन तैयार करें।',
      te: 'బ్యాంక్ మిత్రతో కలిసి ముద్ర రుణ దరఖాస్తు సిద్ధం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { occupations: ['small_business', 'artisan', 'street_vendor', 'job_seeker'], minAge: 18 },
  },
  {
    id: 'pmegp',
    name: 'Prime Minister’s Employment Generation Programme (PMEGP)',
    localName: {
      en: 'PMEGP Rural Enterprise Subsidy Loan',
      hi: 'प्रधानमंत्री रोजगार सृजन कार्यक्रम (PMEGP)',
      te: 'ప్రధానమంత్రి ఉపాధి కల్పన కార్యక్రమం (PMEGP)',
    },
    category: 'Business',
    level: 'central',
    summary: {
      en: '25% to 35% capital subsidy on setting up rural micro-manufacturing or service enterprises.',
      hi: 'ग्रामीण लघु उद्योग या सेवा व्यवसाय शुरू करने पर 25% से 35% तक सरकारी सब्सिडी।',
      te: 'గ్రామీణ చిన్న పరిశ్రమలు లేదా సేవా వ్యాపారాలకు 25% నుండి 35% వరకు ప్రభుత్వ రాయితీ.',
    },
    agentAction: {
      en: 'Draft simple 1-page project report and upload on KVIC PMEGP portal.',
      hi: '1 पेज की प्रोजेक्ट रिपोर्ट तैयार कर केवीआईसी पोर्टल पर अपलोड करें।',
      te: 'ప్రాజెక్ట్ నివేదిక సిద్ధం చేసి కేవీఐసీ పోర్టల్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { occupations: ['small_business', 'artisan', 'job_seeker'], minAge: 18 },
  },
  {
    id: 'stand-up-india',
    name: 'Stand-Up India Enterprise Loan',
    localName: {
      en: 'Stand-Up India Women / SC / ST Business Loan',
      hi: 'स्टैंड-अप इंडिया उद्यम ऋण (महिला / एससी / एसटी)',
      te: 'స్టాండ్-అప్ ఇండియా మహిళా / ఎస్సీ / ఎస్టీ వ్యాపార రుణం',
    },
    category: 'Business',
    level: 'central',
    summary: {
      en: 'Bank loans from Rs 10 lakh to Rs 1 crore for greenfield enterprises by women, SC, or ST entrepreneurs.',
      hi: 'महिला, एससी या एसटी उद्यमियों को नए व्यवसाय के लिए 10 लाख से 1 करोड़ रुपये तक का बैंक ऋण।',
      te: 'మహిళలు, ఎస్సీ లేదా ఎస్టీ పారిశ్రామికవేత్తలకు కొత్త వ్యాపారం కోసం బ్యాంకు రుణం.',
    },
    agentAction: {
      en: 'Coordinate lead bank manager appointment with business plan.',
      hi: 'व्यवसाय योजना के साथ लीड बैंक प्रबंधक से बैठक तय करें।',
      te: 'వ్యాపార ప్రణాళికతో బ్యాంక్ మేనేజర్ అపాయింట్‌మెంట్ ఏర్పాటు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { occupations: ['small_business'], categories: ['sc', 'st'], minAge: 18 },
  },
  {
    id: 'udyam-assist',
    name: 'Udyam Assist Micro-Enterprise Registration',
    localName: {
      en: 'Udyam Assist Free Business Registration',
      hi: 'उद्यम असिस्ट सूक्ष्म व्यवसाय पंजीकरण',
      te: 'ఉద్యమ్ అసిస్ట్ చిన్న వ్యాపార నమోదు',
    },
    category: 'Business',
    level: 'central',
    summary: {
      en: 'Free formal MSME certificate for informal micro-enterprises to unlock priority bank lending.',
      hi: 'छोटे व्यवसायों को प्राथमिकता बैंक ऋण दिलाने हेतु मुफ्त एमएसएमई प्रमाण पत्र।',
      te: 'చిన్న వ్యాపారులకు బ్యాంకు రుణాలు సులభంగా పొందడానికి ఉచిత ఎంఎస్‌ఎంఈ ధ్రువపత్రం.',
    },
    agentAction: {
      en: 'Generate Udyam Assist certificate through CSC and print copy.',
      hi: 'सीएससी से उद्यम असिस्ट प्रमाण पत्र बनाकर प्रिंट दें।',
      te: 'సీఎస్‌సీ ద్వారా ఉద్యమ్ అసిస్ట్ సర్టిఫికెట్ తయారు చేసి ఇవ్వడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { occupations: ['small_business', 'street_vendor', 'artisan'], minAge: 18 },
  },

  // =========================================================================
  // 8. WOMEN & CHILDREN (6 Central Schemes)
  // =========================================================================
  {
    id: 'pmmvy',
    name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    localName: {
      en: 'PM Matru Vandana Maternity Benefit',
      hi: 'प्रधानमंत्री मातृ वंदना योजना (मातृत्व लाभ)',
      te: 'ప్రధానమంత్రి మాతృ వందన యోజన (ప్రసూతి సహాయం)',
    },
    category: 'Women & Children',
    level: 'central',
    summary: {
      en: 'Rs 5,000 maternity cash benefit (Rs 6,000 for second girl child) for pregnant and lactating women.',
      hi: 'गर्भवती और धात्री महिलाओं को 5,000 रुपये (दूसरी कन्या पर 6,000 रुपये) की मातृत्व सहायता।',
      te: 'గర్భిణీ మరియు బాలింత మహిళలకు రూ. 5,000 (రెండవ ఆడపిల్లకు రూ. 6,000) ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Verify MCP card with Anganwadi worker and file PMMVY instalment request.',
      hi: 'आंगनवाड़ी एमसीपी कार्ड जांचकर पीएमएमवीवाई किस्त आवेदन भरें।',
      te: 'అంగన్‌వాడీ ఎంసీపీ కార్డు తనిఖీ చేసి పీఎంఎంవీవై దరఖాస్తు నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: {
      genders: ['female'],
      minAge: 21,
      maxAge: 45,
      occupations: ['homemaker', 'farmer', 'wage_worker', 'artisan', 'street_vendor', 'small_business'],
      incomeBands: ['low', 'medium'],
    },
  },
  {
    id: 'sukanya-samriddhi',
    name: 'Sukanya Samriddhi Yojana (SSY)',
    localName: {
      en: 'Sukanya Samriddhi Girl Child Savings',
      hi: 'सुकन्या समृद्धि योजना (बालिका बचत खाता)',
      te: 'సుకన్య సమృద్ధి యోజన (ఆడపిల్లల పొదుపు పథకం)',
    },
    category: 'Women & Children',
    level: 'central',
    summary: {
      en: 'High-interest tax-free Post Office savings scheme for girls under age 10 for education and future.',
      hi: '10 वर्ष से कम उम्र की बालिका की शिक्षा व भविष्य के लिए डाकघर की उच्च-ब्याज बचत योजना।',
      te: '10 ఏళ్ల లోపు ఆడపిల్లల చదువు మరియు భవిష్యత్తు కోసం అధిక వడ్డీ పోస్ట్ ఆఫీస్ పొదుపు పథకం.',
    },
    agentAction: {
      en: 'Open Sukanya Samriddhi account through India Post Postman at home with Rs 250 deposit.',
      hi: 'डाकिया के माध्यम से घर पर 250 रुपये से सुकन्या समृद्धि खाता खुलवाएं।',
      te: 'పోస్ట్‌మ్యాన్ ద్వారా ఇంటి వద్దే రూ. 250 తో సుకన్య సమృద్ధి ఖాతా తెరవడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { genders: ['female'], maxAge: 10 },
    deadlineNote: {
      en: 'Sukanya Samriddhi account MUST be opened before the girl turns 10 years old.',
      hi: 'सुकन्या समृद्धि खाता बालिका के 10 वर्ष की होने से पहले खुलवाना अनिवार्य है।',
      te: 'సుకన్య సమృద్ధి ఖాతాను ఆడపిల్లకు 10 ఏళ్లు నిండకముందే తెరవాలి.',
    },
  },
  {
    id: 'lakhpati-didi-nrlm',
    name: 'DAY-NRLM & Lakhpati Didi SHG Support',
    localName: {
      en: 'NRLM Women Self-Help Group & Lakhpati Didi',
      hi: 'आजीविका महिला स्वयं सहायता समूह व लखपति दीदी',
      te: 'మహిళా స్వయం సహాయక సంఘాలు మరియు లఖ్‌పతి దీదీ',
    },
    category: 'Women & Children',
    level: 'central',
    summary: {
      en: 'Low-interest SHG revolving funds, livelihood training, and micro-enterprise support for rural women.',
      hi: 'ग्रामीण महिलाओं के लिए स्वयं सहायता समूह फंड, आजीविका प्रशिक्षण और कम ब्याज ऋण।',
      te: 'గ్రామీణ మహిళా సంఘాలకు తక్కువ వడ్డీ రుణాలు మరియు జీవనోపాధి శిక్షణ.',
    },
    agentAction: {
      en: 'Connect woman with Village Organisation (VO) SHG bookkeeper for group enrolment.',
      hi: 'महिला को ग्राम संगठन (एसएचजी) समूह में जुड़वाने में मदद करें।',
      te: 'మహిళను గ్రామ స్వయం సహాయక సంఘంలో చేర్పించడంలో సహాయం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { genders: ['female'], minAge: 18, maxAge: 60, incomeBands: ['low', 'medium'] },
  },
  {
    id: 'poshan-abhiyaan',
    name: 'Saksham Anganwadi & Poshan 2.0',
    localName: {
      en: 'Anganwadi Poshan Supplementary Nutrition',
      hi: 'सक्षम आंगनवाड़ी एवं पोषण 2.0 योजना',
      te: 'అంగన్‌వాడీ పోషణ్ 2.0 పోషకాహార పథకం',
    },
    category: 'Women & Children',
    level: 'central',
    summary: {
      en: 'Take-home nutrition rations and growth monitoring for children under 6 and mothers.',
      hi: '6 वर्ष से कम के बच्चों और माताओं के लिए आंगनवाड़ी पोषण आहार और स्वास्थ्य जांच।',
      te: '6 ఏళ్ల లోపు పిల్లలు మరియు తల్లులకు అంగన్‌వాడీ పోషకాహారం.',
    },
    agentAction: {
      en: 'Register family on Poshan Tracker with local Anganwadi centre.',
      hi: 'स्थानीय आंगनवाड़ी केंद्र पर पोषण ट्रैकर में पंजीकरण कराएं।',
      te: 'స్థానిక అంగన్‌వాడీ కేంద్రంలో పోషణ్ ట్రాకర్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { genders: ['female'], maxAge: 40, incomeBands: ['low'] },
  },
  {
    id: 'mahila-samman-savings',
    name: 'Mahila Samman Savings Certificate',
    localName: {
      en: 'Mahila Samman Post Office Savings',
      hi: 'महिला सम्मान बचत प्रमाण पत्र',
      te: 'మహిళా సమ్మాన్ పొదుపు పత్రం',
    },
    category: 'Women & Children',
    level: 'central',
    summary: {
      en: 'Safe short-term Post Office savings scheme for women and girls with 7.5% interest.',
      hi: 'महिलाओं और बालिकाओं के लिए डाकघर की 7.5% ब्याज वाली सुरक्षित बचत योजना।',
      te: 'మహిళలు మరియు బాలికల కోసం 7.5% వడ్డీతో సురక్షిత పోస్ట్ ఆఫీస్ పొదుపు పథకం.',
    },
    agentAction: {
      en: 'Assist opening certificate at village Post Office with Postman.',
      hi: 'डाकिया के साथ गांव के डाकघर में बचत प्रमाण पत्र खुलवाएं।',
      te: 'గ్రామ పోస్ట్ ఆఫీసులో పొదుపు పత్రం తెరవడంలో సహాయం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { genders: ['female'], incomeBands: ['medium', 'higher'] },
  },
  {
    id: 'one-stop-sakhi',
    name: 'Sakhi One Stop Centre & Women Helpline 181',
    localName: {
      en: 'Sakhi Women Support & Legal Aid Centre',
      hi: 'सखी वन स्टॉप सेंटर एवं महिला सहायता 181',
      te: 'సఖి మహిళా సహాయ మరియు న్యాయ కేంద్రం 181',
    },
    category: 'Women & Children',
    level: 'central',
    summary: {
      en: 'Free medical, legal, counselling, and emergency shelter support for women in need.',
      hi: 'जरूरतमंद महिलाओं के लिए मुफ्त कानूनी, चिकित्सा और परामर्श सहायता।',
      te: 'అవసరంలో ఉన్న మహిళలకు ఉచిత వైద్య, న్యాయ మరియు కౌన్సెలింగ్ సహాయం.',
    },
    agentAction: {
      en: 'Provide district Sakhi Centre contact and confidential referral if requested.',
      hi: 'अनुरोध पर जिला सखी केंद्र का गोपनीय संपर्क प्रदान करें।',
      te: 'అవసరమైతే జిల్లా సఖి కేంద్రం వివరాలను గోప్యంగా అందించడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { genders: ['female'], occupations: ['homemaker'], incomeBands: ['low'] },
  },

  // =========================================================================
  // 9. STUDENTS (6 Central Schemes)
  // =========================================================================
  {
    id: 'nsp-pre-matric',
    name: 'NSP Pre-Matric Scholarship',
    localName: {
      en: 'National Scholarship Portal Pre-Matric Scholarship',
      hi: 'एनएसपी प्री-मैट्रिक छात्रवृत्ति (कक्षा 1–10)',
      te: 'ఎన్‌ఎస్‌పీ ప్రీ-మెట్రిక్ విద్యార్థి ఉపకారవేతనం',
    },
    category: 'Students',
    level: 'central',
    summary: {
      en: 'Annual school scholarship for eligible SC, ST, OBC, minority, and disability students in Classes 1–10.',
      hi: 'कक्षा 1 से 10 तक के पात्र छात्रों के लिए वार्षिक सरकारी छात्रवृत्ति।',
      te: '1 నుండి 10వ తరగతి అర్హులైన విద్యార్థులకు వార్షిక ప్రభుత్వ ఉపకారవేతనం.',
    },
    agentAction: {
      en: 'Complete NSP One-Time Registration (OTR) and verify school bonafide certificate before Oct 31.',
      hi: '31 अक्टूबर से पहले एनएसपी पंजीकरण और स्कूल बोनाफाइड सत्यापन पूरा करें।',
      te: 'అక్టోబర్ 31 లోపు ఎన్‌ఎస్‌పీ నమోదు మరియు స్కూల్ బోనఫైడ్ ధ్రువీకరణ పూర్తి చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { ageBands: ['under_18'], incomeBands: ['low', 'medium'] },
    deadlineNote: {
      en: 'NSP 31 October — hard annual deadline for scholarship applications.',
      hi: 'एनएसपी 31 अक्टूबर — छात्रवृत्ति आवेदन की सख्त अंतिम तिथि।',
      te: 'ఎన్‌ఎస్‌పీ అక్టోబర్ 31 — స్కాలర్‌షిప్ దరఖాస్తులకు ఖచ్చితమైన చివరి తేదీ.',
    },
  },
  {
    id: 'nsp-post-matric',
    name: 'NSP Post-Matric Scholarship',
    localName: {
      en: 'NSP Post-Matric College Scholarship',
      hi: 'एनएसपी पोस्ट-मैट्रिक छात्रवृत्ति (इंटर/कॉलेज)',
      te: 'ఎన్‌ఎస్‌పీ పోస్ట్-మెట్రిక్ కళాశాల ఉపకారవేతనం',
    },
    category: 'Students',
    level: 'central',
    summary: {
      en: 'Tuition fee reimbursement and maintenance allowance for Class 11 through college/ITI students.',
      hi: 'कक्षा 11 से कॉलेज व आईटीआई छात्रों के लिए फीस प्रतिपूर्ति और रखरखाव भत्ता।',
      te: 'ఇంటర్, ఐటీఐ మరియు కళాశాల విద్యార్థులకు ఫీజు రీయింబర్స్‌మెంట్ మరియు భత్యం.',
    },
    agentAction: {
      en: 'File NSP Post-Matric form with institute bonafide and income/caste proof before Oct 31.',
      hi: '31 अक्टूबर से पहले संस्थान बोनाफाइड और आय/जाति प्रमाण के साथ फॉर्म जमा करें।',
      te: 'అక్టోబర్ 31 లోపు కళాశాల బోనఫైడ్ మరియు ఆదాయ/కుల ధ్రువీకరణతో దరఖాస్తు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { ageBands: ['18_30'], occupations: ['student'], incomeBands: ['low', 'medium'] },
    deadlineNote: {
      en: 'NSP 31 October — scholarship applications close with a hard deadline.',
      hi: 'एनएसपी 31 अक्टूबर — छात्रवृत्ति आवेदन बंद होने की अंतिम तिथि।',
      te: 'ఎన్‌ఎస్‌పీ అక్టోబర్ 31 — స్కాలర్‌షిప్ దరఖాస్తులకు చివరి తేదీ.',
    },
  },
  {
    id: 'nmmss',
    name: 'National Means-cum-Merit Scholarship (NMMSS)',
    localName: {
      en: 'NMMSS Merit School Scholarship (Rs 12,000/yr)',
      hi: 'राष्ट्रीय आय-सह-योग्यता छात्रवृत्ति (12,000 रुपये/वर्ष)',
      te: 'జాతీయ మెరిట్ స్కాలర్‌షిప్ (ఏడాదికి రూ. 12,000)',
    },
    category: 'Students',
    level: 'central',
    summary: {
      en: 'Rs 12,000 per year for meritorious Class 9–12 government school students from low-income families.',
      hi: 'कम आय वाले परिवारों के मेधावी कक्षा 9–12 के छात्रों को सालाना 12,000 रुपये।',
      te: 'తక్కువ ఆదాయ కుటుంబాల 9–12 తరగతుల ప్రతిభావంతులైన విద్యార్థులకు ఏడాదికి రూ. 12,000.',
    },
    agentAction: {
      en: 'Verify NMMSS exam selection and file renewal on NSP portal.',
      hi: 'परीक्षा चयन सत्यापित कर एनएसपी पर नवीनीकरण फॉर्म जमा करें।',
      te: 'పరీక్ష ఎంపిక ధ్రువీకరించి ఎన్‌ఎస్‌పీ పోర్టల్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { ageBands: ['under_18'], incomeBands: ['low'] },
  },
  {
    id: 'pm-yasasvi',
    name: 'PM-YASASVI OBC / EBC / DNT Scholarship',
    localName: {
      en: 'PM-YASASVI Student Scholarship',
      hi: 'पीएम-यशस्वी छात्रवृत्ति योजना',
      te: 'పీఎం-యశస్వి విద్యార్థి స్కాలర్‌షిప్',
    },
    category: 'Students',
    level: 'central',
    summary: {
      en: 'Pre-matric and post-matric scholarships for OBC, EBC, and DNT students.',
      hi: 'ओबीसी, ईबीसी और डीएनटी छात्रों के लिए प्री व पोस्ट-मैट्रिक छात्रवृत्ति।',
      te: 'ఓబీసీ, ఈబీసీ మరియు డీఎన్‌టీ విద్యార్థులకు ఉపకారవేతనాలు.',
    },
    agentAction: {
      en: 'Check OBC/EBC certificate validity and submit NSP PM-YASASVI application.',
      hi: 'ओबीसी/ईबीसी प्रमाण पत्र जांचकर एनएसपी पर आवेदन करें।',
      te: 'ఓబీసీ/ఈబీసీ సర్టిఫికెట్ తనిఖీ చేసి ఎన్‌ఎస్‌పీలో దరఖాస్తు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { ageBands: ['under_18', '18_30'], occupations: ['student'], categories: ['obc'], incomeBands: ['low'] },
  },
  {
    id: 'pm-usp-csss',
    name: 'PM-USP Central Sector College Scholarship',
    localName: {
      en: 'PM-USP Merit College Scholarship',
      hi: 'पीएम-यूएसपी केंद्रीय कॉलेज छात्रवृत्ति',
      te: 'పీఎం-యూఎస్‌పీ కేంద్ర కళాశాల మెరిట్ స్కాలర్‌షిప్',
    },
    category: 'Students',
    level: 'central',
    summary: {
      en: 'Rs 12,000–20,000 per year for top Class 12 merit students pursuing higher education.',
      hi: 'कक्षा 12 में मेरिट प्राप्त कॉलेज छात्रों को 12,000 से 20,000 रुपये वार्षिक छात्रवृत्ति।',
      te: '12వ తరగతిలో ప్రతిభ చూపిన కళాశాల విద్యార్థులకు ఏడాదికి రూ. 12,000–20,000.',
    },
    agentAction: {
      en: 'Check Class 12 board merit percentile and file NSP application.',
      hi: 'कक्षा 12 बोर्ड मेरिट जांचकर एनएसपी आवेदन भरें।',
      te: '12వ తరగతి మెరిట్ తనిఖీ చేసి ఎన్‌ఎస్‌పీ దరఖాస్తు పూర్తి చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { ageBands: ['18_30'], occupations: ['student'], incomeBands: ['low', 'medium'] },
  },
  {
    id: 'vidyalakshmi-edu',
    name: 'PM-Vidyalaxmi Education Loan Support',
    localName: {
      en: 'PM-Vidyalaxmi Higher Education Loan',
      hi: 'पीएम-विद्यालक्ष्मी शिक्षा ऋण सहायता',
      te: 'పీఎం-విద్యాలక్ష్మి ఉన్నత విద్యా రుణం',
    },
    category: 'Students',
    level: 'central',
    summary: {
      en: 'Collateral-free education loans with interest subvention for meritorious students.',
      hi: 'मेधावी छात्रों के लिए ब्याज सब्सिडी के साथ बिना गारंटी शिक्षा ऋण।',
      te: 'ప్రతిభావంతులైన విద్యార్థులకు వడ్డీ రాయితీతో ఉన్నత విద్యా రుణం.',
    },
    agentAction: {
      en: 'Register student on PM-Vidyalaxmi portal with college admission letter.',
      hi: 'कॉलेज प्रवेश पत्र के साथ पीएम-विद्यालक्ष्मी पोर्टल पर पंजीकरण करें।',
      te: 'కళాశాల ప్రవేశ పత్రంతో పీఎం-విద్యాలక్ష్మి పోర్టల్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { ageBands: ['18_30'], occupations: ['student'], incomeBands: ['low', 'medium'] },
  },

  // =========================================================================
  // 10. SC / ST / OBC / MINORITY (6 Central Schemes)
  // =========================================================================
  {
    id: 'pm-ajay-sc',
    name: 'PM-AJAY SC Livelihood & Self-Employment Grant',
    localName: {
      en: 'PM-AJAY SC Livelihood Grant',
      hi: 'पीएम-अजय अनुसूचित जाति आजीविका अनुदान',
      te: 'పీఎం-అజయ్ ఎస్సీ జీవనోపాధి గ్రాంట్',
    },
    category: 'SC/ST/OBC/Minority',
    level: 'central',
    summary: {
      en: 'Up to Rs 50,000 grant-in-aid and skill linkage for income-generating projects for SC families.',
      hi: 'अनुसूचित जाति परिवारों को स्वरोजगार प्रोजेक्ट के लिए 50,000 रुपये तक अनुदान।',
      te: 'ఎస్సీ కుటుంబాల స్వయం ఉపాధి కోసం రూ. 50,000 వరకు ఆర్థిక గ్రాంట్.',
    },
    agentAction: {
      en: 'Verify SC caste certificate and submit district SC Welfare livelihood proposal.',
      hi: 'एससी जाति प्रमाण पत्र सत्यापित कर जिला कल्याण कार्यालय में आवेदन करें।',
      te: 'ఎస్సీ కుల ధ్రువీకరణ పత్రం తనిఖీ చేసి జిల్లా సంక్షేమ కార్యాలయంలో దరఖాస్తు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { categories: ['sc'], incomeBands: ['low'], minAge: 18 },
  },
  {
    id: 'van-dhan-st',
    name: 'PM Janjatiya Vikas Mission (Van Dhan)',
    localName: {
      en: 'Van Dhan Tribal Forest Produce Support',
      hi: 'वन धन जनजातीय विकास मिशन',
      te: 'వన్ ధన్ గిరిజన అటవీ ఉత్పత్తుల పథకం',
    },
    category: 'SC/ST/OBC/Minority',
    level: 'central',
    summary: {
      en: 'Minimum Support Price and value-addition centres for tribal forest gatherers and artisans.',
      hi: 'जनजातीय वनोपज संग्राहकों और कारीगरों के लिए न्यूनतम समर्थन मूल्य व प्रशिक्षण।',
      te: 'గిరిజన అటవీ ఉత్పత్తుల సేకరణదారులకు మద్దతు ధర మరియు శిక్షణ.',
    },
    agentAction: {
      en: 'Connect household to block Van Dhan Vikas Kendra cooperative.',
      hi: 'परिवार को ब्लॉक वन धन विकास केंद्र सहकारी समूह से जोड़ें।',
      te: 'కుటుంబాన్ని మండల వన్ ధన్ వికాస్ కేంద్రంతో అనుసంధానించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { categories: ['st'], minAge: 18 },
  },
  {
    id: 'nbcfdc-obc',
    name: 'NBCFDC Concessional Credit for OBC Families',
    localName: {
      en: 'NBCFDC Low-Interest OBC Livelihood Loan',
      hi: 'एनबीसीएफडीसी ओबीसी रियायती ऋण योजना',
      te: 'ఎన్‌బీసీఎఫ్‌డీసీ ఓబీసీ తక్కువ వడ్డీ జీవనోపాధి రుణం',
    },
    category: 'SC/ST/OBC/Minority',
    level: 'central',
    summary: {
      en: 'Low-interest micro-finance and skill loans for OBC artisans, farmers, and small traders.',
      hi: 'ओबीसी कारीगरों, किसानों और छोटे व्यापारियों के लिए रियायती आजीविका ऋण।',
      te: 'ఓబీసీ చేతివృత్తులు, రైతులు మరియు చిన్న వ్యాపారులకు తక్కువ వడ్డీ రుణాలు.',
    },
    agentAction: {
      en: 'Verify OBC non-creamy-layer status and file state BC corporation loan form.',
      hi: 'ओबीसी प्रमाण पत्र जांचकर राज्य बीसी निगम ऋण फॉर्म जमा करें।',
      te: 'ఓబీసీ సర్టిఫికెట్ తనిఖీ చేసి రాష్ట్ర బీసీ కార్పొరేషన్ రుణ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { categories: ['obc'], incomeBands: ['low'], occupations: ['artisan', 'small_business', 'street_vendor'] },
  },
  {
    id: 'pm-vikas-minority',
    name: 'PM-VIKAS Minority Heritage Skill & Credit',
    localName: {
      en: 'PM-VIKAS Minority Skill & Craft Support',
      hi: 'पीएम-विकास अल्पसंख्यक कौशल एवं शिल्प सहायता',
      te: 'పీఎం-వికాస్ మైనారిటీ నైపుణ్య మరియు హస్తకళల సహాయం',
    },
    category: 'SC/ST/OBC/Minority',
    level: 'central',
    summary: {
      en: 'Skill training, craft preservation, and credit linkage for notified minority families.',
      hi: 'अल्पसंख्यक परिवारों के लिए कौशल प्रशिक्षण, शिल्प संरक्षण और ऋण सुविधा।',
      te: 'మైనారిటీ కుటుంబాలకు నైపుణ్య శిక్షణ, హస్తకళల ప్రోత్సాహం మరియు రుణ అనుసంధానం.',
    },
    agentAction: {
      en: 'Register beneficiary in district minority skill batch and credit desk.',
      hi: 'जिला अल्पसंख्यक कौशल बैच में लाभार्थी का पंजीकरण करें।',
      te: 'జిల్లా మైనారిటీ నైపుణ్య శిక్షణ జాబితాలో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { categories: ['minority'], incomeBands: ['low', 'medium'], minAge: 18 },
  },
  {
    id: 'nmdfc-minority-loan',
    name: 'NMDFC Minority Micro-Credit Scheme',
    localName: {
      en: 'NMDFC Minority Micro-Credit',
      hi: 'एनएमडीएफसी अल्पसंख्यक सूक्ष्म ऋण',
      te: 'ఎన్‌ఎండీఎఫ్‌సీ మైనారిటీ సూక్ష్మ రుణ పథకం',
    },
    category: 'SC/ST/OBC/Minority',
    level: 'central',
    summary: {
      en: 'Concessional term and micro-finance loans for self-employed minority households.',
      hi: 'स्वरोजगार करने वाले अल्पसंख्यक परिवारों को रियायती सूक्ष्म ऋण।',
      te: 'స్వయం ఉపాధి పొందుతున్న మైనారిటీ కుటుంబాలకు రాయితీ రుణాలు.',
    },
    agentAction: {
      en: 'Submit minority welfare corporation application with Bank Mitra.',
      hi: 'बैंक मित्र के साथ अल्पसंख्यक वित्त निगम आवेदन जमा करें।',
      te: 'బ్యాంక్ మిత్రతో మైనారిటీ ఫైనాన్స్ కార్పొరేషన్ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { categories: ['minority'], occupations: ['small_business', 'artisan', 'street_vendor'], incomeBands: ['low'] },
  },
  {
    id: 'pm-daksh',
    name: 'PM-DAKSH Skill Training (SC / OBC / EBC / Sanitation)',
    localName: {
      en: 'PM-DAKSH Free Stipend Skill Course',
      hi: 'पीएम-दक्ष कौशल प्रशिक्षण (स्टाइपेंड सहित)',
      te: 'పీఎం-దక్ష్ ఉచిత నైపుణ్య శిక్షణ పథకం',
    },
    category: 'SC/ST/OBC/Minority',
    level: 'central',
    summary: {
      en: 'Free upskilling and reskilling courses with monthly stipend for SC, OBC, and EBC workers.',
      hi: 'एससी, ओबीसी और ईबीसी श्रमिकों के लिए मासिक भत्ते के साथ मुफ्त कौशल प्रशिक्षण।',
      te: 'ఎస్సీ, ఓబీసీ మరియు ఈబీసీ కార్మికులకు స్టైఫండ్‌తో ఉచిత నైపుణ్య శిక్షణ.',
    },
    agentAction: {
      en: 'Enrol candidate on PM-DAKSH portal with caste & income certificate.',
      hi: 'जाति व आय प्रमाण पत्र के साथ पीएम-दक्ष पोर्टल पर पंजीकरण करें।',
      te: 'కుల మరియు ఆదాయ ధ్రువీకరణతో పీఎం-దక్ష్ పోర్టల్‌లో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { categories: ['sc', 'obc'], ageBands: ['18_30'], incomeBands: ['low'] },
  },

  // =========================================================================
  // 11. DISABILITY (5 Central Schemes)
  // =========================================================================
  {
    id: 'igndps',
    name: 'IGNDPS National Disability Pension',
    localName: {
      en: 'IGNDPS Monthly Disability Pension',
      hi: 'इंदिरा गांधी राष्ट्रीय दिव्यांग पेंशन योजना',
      te: 'ఇందిరా గాంధీ జాతీయ దివ్యాంగుల పెన్షన్',
    },
    category: 'Disability',
    level: 'central',
    summary: {
      en: 'Monthly pension for persons with severe/multiple disabilities (UDID 80%+) from low-income families.',
      hi: 'कम आय वाले परिवारों के दिव्यांगजनों (यूडीआईडी) के लिए मासिक पेंशन सहायता।',
      te: 'తక్కువ ఆదాయ కుటుంబాల దివ్యాంగులకు (UDID) నెలవారీ పెన్షన్ సహాయం.',
    },
    agentAction: {
      en: 'Verify UDID card percentage and submit NSAP + State disability pension form.',
      hi: 'यूडीआईडी कार्ड सत्यापित कर दिव्यांग पेंशन आवेदन जमा करें।',
      te: 'యూడీఐడీ కార్డు తనిఖీ చేసి దివ్యాంగుల పెన్షన్ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { requiresDisability: true, minAge: 18, incomeBands: ['low', 'medium', 'unknown'] },
  },
  {
    id: 'adip-aids',
    name: 'ADIP Free Assistive Devices & Mobility Aids',
    localName: {
      en: 'ADIP Free Wheelchair / Hearing Aid / Tricycle',
      hi: 'एडिप योजना (मुफ्त व्हीलचेयर, ट्राइसाइकिल व श्रवण यंत्र)',
      te: 'ఏడీఐపీ ఉచిత వీల్‌చైర్ / వినికిడి యంత్రం / ట్రైసైకిల్',
    },
    category: 'Disability',
    level: 'central',
    summary: {
      en: 'Free motorised tricycles, wheelchairs, hearing aids, and prosthetics via ALIMCO camps.',
      hi: 'एलिम्को शिविरों के माध्यम से मुफ्त ट्राइसाइकिल, व्हीलचेयर, श्रवण यंत्र और कृत्रिम अंग।',
      te: 'అలిమ్కో శిబిరాల ద్వారా ఉచిత ట్రైసైకిల్, వీల్‌చైర్, వినికిడి యంత్రాలు.',
    },
    agentAction: {
      en: 'Register beneficiary for next district ALIMCO assessment camp using UDID card.',
      hi: 'यूडीआईडी कार्ड के साथ अगले जिला एलिम्को शिविर में नाम दर्ज कराएं।',
      te: 'యూడీఐడీ కార్డుతో తదుపరి జిల్లా అలిమ్కో శిబిరంలో పేరు నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { requiresDisability: true, incomeBands: ['low', 'medium'] },
  },
  {
    id: 'udid-card',
    name: 'Swavlamban UDID Card Facilitation',
    localName: {
      en: 'UDID Unique Disability ID Card',
      hi: 'स्वावलंबन यूडीआईडी दिव्यांग पहचान पत्र',
      te: 'స్వావలంబన్ యూడీఐడీ దివ్యాంగుల గుర్తింపు కార్డు',
    },
    category: 'Disability',
    level: 'central',
    summary: {
      en: 'Single national disability identity card unlocking rail concessions, pensions, and scholarships.',
      hi: 'रेल छूट, पेंशन और छात्रवृत्ति के लिए एकल राष्ट्रीय दिव्यांग पहचान पत्र।',
      te: 'రైలు రాయితీలు, పెన్షన్లు మరియు స్కాలర్‌షిప్‌లకు జాతీయ దివ్యాంగ గుర్తింపు కార్డు.',
    },
    agentAction: {
      en: 'Download laminated UDID card or schedule district hospital medical board review.',
      hi: 'यूडीआईडी कार्ड डाउनलोड कर प्रिंट दें या मेडिकल बोर्ड अपॉइंटमेंट बुक करें।',
      te: 'యూడీఐడీ కార్డు ప్రింట్ ఇవ్వడం లేదా జిల్లా ఆసుపత్రి మెడికల్ బోర్డు అపాయింట్‌మెంట్ బుక్ చేయడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { requiresDisability: true },
  },
  {
    id: 'nhfdc-divyang-loan',
    name: 'NHFDC Divyangjan Swavalamban Loan',
    localName: {
      en: 'Divyangjan Self-Employment Concessional Loan',
      hi: 'दिव्यांगजन स्वावलंबन रियायती ऋण योजना',
      te: 'దివ్యాంగుల స్వావలంబన తక్కువ వడ్డీ రుణం',
    },
    category: 'Disability',
    level: 'central',
    summary: {
      en: 'Low-interest (5%–6%) self-employment and education loans for persons with disabilities.',
      hi: 'दिव्यांगजनों को स्वरोजगार व शिक्षा के लिए 5%–6% ब्याज पर ऋण सहायता।',
      te: 'దివ్యాంగులకు స్వయం ఉపాధి మరియు విద్య కోసం 5%–6% వడ్డీ రుణాలు.',
    },
    agentAction: {
      en: 'Assist filling NHFDC channel partner loan application with UDID copy.',
      hi: 'यूडीआईडी कॉपी के साथ एनएचएफडीसी ऋण आवेदन भरवाएं।',
      te: 'యూడీఐడీ కాపీతో ఎన్‌హెచ్‌ఎఫ్‌డీసీ రుణ దరఖాస్తు పూర్తి చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { requiresDisability: true, minAge: 18 },
  },
  {
    id: 'depwd-scholarship',
    name: 'DEPwD National Disability Scholarship',
    localName: {
      en: 'National Scholarship for Students with Disabilities',
      hi: 'दिव्यांग छात्र राष्ट्रीय छात्रवृत्ति योजना',
      te: 'దివ్యాంగ విద్యార్థుల జాతీయ ఉపకారవేతనం',
    },
    category: 'Disability',
    level: 'central',
    summary: {
      en: 'Pre-matric, post-matric, and top-class scholarships with reader/escort allowance.',
      hi: 'दिव्यांग छात्रों को प्री/पोस्ट मैट्रिक छात्रवृत्ति और विशेष उपकरण भत्ता।',
      te: 'దివ్యాంగ విద్యార్థులకు ప్రీ/పోస్ట్ మెట్రిక్ ఉపకారవేతనం మరియు ప్రత్యేక భత్యం.',
    },
    agentAction: {
      en: 'Submit NSP disability scholarship form before October 31.',
      hi: '31 अक्टूबर से पहले एनएसपी दिव्यांग छात्रवृत्ति फॉर्म भरें।',
      te: 'అక్టోబర్ 31 లోపు ఎన్‌ఎస్‌పీ దివ్యాంగ స్కాలర్‌షిప్ ఫారం సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { requiresDisability: true, occupations: ['student'] },
  },

  // =========================================================================
  // 12. SENIORS (4 Central Schemes)
  // =========================================================================
  {
    id: 'rashtriya-vayoshri',
    name: 'Rashtriya Vayoshri Yojana (RVY Assistive Devices)',
    localName: {
      en: 'Rashtriya Vayoshri Free Spectacles / Walking Stick / Hearing Aid',
      hi: 'राष्ट्रीय वयोश्री योजना (चश्मा, छड़ी व श्रवण यंत्र)',
      te: 'రాష్ట్రీయ వయోశ్రీ యోజన (కళ్లద్దాలు, వాకింగ్ స్టిక్, వినికిడి యంత్రం)',
    },
    category: 'Seniors',
    level: 'central',
    summary: {
      en: 'Free walking sticks, spectacles, hearing aids, dentures, and knee braces for BPL seniors aged 60+.',
      hi: '60+ आयु के कम आय वाले बुजुर्गों को मुफ्त चश्मा, छड़ी, श्रवण यंत्र और घुटने का ब्रेस।',
      te: '60 ఏళ్లు పైబడిన పేద వృద్ధులకు ఉచిత కళ్లద్దాలు, వాకింగ్ స్టిక్, వినికిడి యంత్రాలు.',
    },
    agentAction: {
      en: 'Register senior citizen for district RVY assessment camp with Aadhaar and ration card.',
      hi: 'आधार व राशन कार्ड के साथ जिला वयोश्री शिविर में पंजीकरण करें।',
      te: 'ఆధార్ మరియు రేషన్ కార్డుతో జిల్లా వయోశ్రీ శిబిరంలో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { minAge: 60, incomeBands: ['low', 'unknown'] },
  },
  {
    id: 'scss',
    name: 'Senior Citizens Savings Scheme (SCSS)',
    localName: {
      en: 'Post Office Senior Citizen Savings Account',
      hi: 'वरिष्ठ नागरिक बचत योजना (डाकघर)',
      te: 'సీనియర్ సిటిజన్ పోస్ట్ ఆఫీస్ పొదుపు పథకం',
    },
    category: 'Seniors',
    level: 'central',
    summary: {
      en: 'Safe government-backed quarterly interest Post Office savings for citizens aged 60+.',
      hi: '60+ नागरिकों के लिए डाकघर में सुरक्षित सरकारी तिमाही ब्याज बचत खाता।',
      te: '60 ఏళ్లు పైబడిన వారికి త్రైమాసిక వడ్డీతో సురక్షిత పోస్ట్ ఆఫీస్ పొదుపు పథకం.',
    },
    agentAction: {
      en: 'Share Post Office SCSS rate sheet if senior wishes to park savings safely.',
      hi: 'डाकघर वरिष्ठ नागरिक बचत खाते की जानकारी और फॉर्म उपलब्ध कराएं।',
      te: 'పోస్ట్ ఆఫీస్ సీనియర్ సిటిజన్ పొదుపు వివరాలను మరియు ఫారం అందించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { minAge: 60, incomeBands: ['medium', 'higher'] },
  },
  {
    id: 'elderline-14567',
    name: 'Elder Line National Senior Helpline (14567)',
    localName: {
      en: 'Elder Line 14567 Pension & Care Support',
      hi: 'एल्डर लाइन 14567 वरिष्ठ नागरिक सहायता',
      te: 'ఎల్డర్ లైన్ 14567 వృద్ధుల సహాయ కేంద్రం',
    },
    category: 'Seniors',
    level: 'central',
    summary: {
      en: 'Free helpline for pension grievances, legal maintenance guidance, and senior care.',
      hi: 'पेंशन शिकायत, कानूनी सलाह और देखभाल के लिए मुफ्त वरिष्ठ नागरिक हेल्पलाइन।',
      te: 'పెన్షన్ సమస్యలు, న్యాయ సలహా మరియు సంరక్షణ కోసం ఉచిత హెల్ప్‌లైన్.',
    },
    agentAction: {
      en: 'Leave printed 14567 card and check if any pension arrears are pending.',
      hi: '14567 हेल्पलाइन कार्ड दें और लंबित पेंशन बकाया जांचें।',
      te: '14567 హెల్ప్‌లైన్ కార్డు ఇచ్చి పెండింగ్ పెన్షన్ బకాయిలను తనిఖీ చేయడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { minAge: 60, occupations: ['senior_retired'] },
  },
  {
    id: 'jeevan-pramaan-doorstep',
    name: 'India Post Doorstep Jeevan Pramaan (DLC)',
    localName: {
      en: 'Doorstep Digital Life Certificate Service',
      hi: 'डाकिया द्वारा घर पर डिजिटल जीवन प्रमाण पत्र',
      te: 'పోస్ట్‌మ్యాన్ ద్వారా ఇంటి వద్దే డిజిటల్ లైఫ్ సర్టిఫికెట్',
    },
    category: 'Seniors',
    level: 'central',
    summary: {
      en: 'Postman captures biometric Digital Life Certificate at your doorstep every November.',
      hi: 'हर नवंबर डाकिया घर आकर बायोमेट्रिक जीवन प्रमाण पत्र अपडेट करता है।',
      te: 'ప్రతి నవంబర్‌లో పోస్ట్‌మ్యాన్ ఇంటి వద్దకే వచ్చి బయోమెట్రిక్ లైఫ్ సర్టిఫికెట్ అప్‌డేట్ చేస్తారు.',
    },
    agentAction: {
      en: 'Schedule annual November doorstep biometric life-certificate visit.',
      hi: 'वार्षिक नवंबर डोरस्टेप जीवन प्रमाण पत्र विजिट दर्ज करें।',
      te: 'వార్షిక నవంబర్ ఇంటి వద్ద లైఫ్ సర్టిఫికెట్ సందర్శనను షెడ్యూల్ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { minAge: 60, occupations: ['senior_retired'] },
  },

  // =========================================================================
  // 13. SAFETY NET (6 Central Schemes — includes universal PMJDY & PMSBY/PMJJBY)
  // =========================================================================
  {
    id: 'pmjdy',
    name: 'PM Jan Dhan Yojana (PMJDY Zero-Balance Account)',
    localName: {
      en: 'PM Jan Dhan Zero-Balance Bank Account',
      hi: 'प्रधानमंत्री जन धन योजना (जीरो-बैलेंस बैंक खाता)',
      te: 'ప్రధానమంత్రి జన్ ధన్ యోజన (జీరో-బ్యాలెన్స్ బ్యాంకు ఖాతా)',
    },
    category: 'Safety Net',
    level: 'central',
    universal: true,
    summary: {
      en: 'Zero-balance savings bank account with RuPay debit card, Rs 2 lakh accident cover, and direct DBT receipt.',
      hi: 'जीरो-बैलेंस बैंक खाता, रुपे कार्ड, 2 लाख दुर्घटना बीमा और सीधे सरकारी लाभ (DBT) की सुविधा।',
      te: 'జీరో-బ్యాలెన్స్ బ్యాంకు ఖాతా, రూపే కార్డు, రూ. 2 లక్షల ప్రమాద బీమా మరియు డీబీటీ సదుపాయం.',
    },
    agentAction: {
      en: 'Open zero-balance Jan Dhan account via Bank Mitra or verify Aadhaar DBT seeding on existing account.',
      hi: 'बैंक मित्र के जरिए जीरो-बैलेंस खाता खोलें या मौजूदा खाते में आधार डीबीटी सीडिंग जांचें।',
      te: 'బ్యాంక్ మిత్ర ద్వారా జీరో-బ్యాలెన్స్ ఖాతా తెరవడం లేదా ఉన్న ఖాతాలో ఆధార్ డీబీటీ సీడింగ్ తనిఖీ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { incomeBands: ['low', 'medium', 'unknown'] },
  },
  {
    id: 'pmsby',
    name: 'PM Suraksha Bima Yojana (PMSBY — Rs 20/yr Accident Cover)',
    localName: {
      en: 'PMSBY Rs 20/Year Accident Insurance',
      hi: 'पीएम सुरक्षा बीमा योजना (20 रुपये सालाना दुर्घटना बीमा)',
      te: 'పీఎం సురక్ష బీమా యోజన (ఏడాదికి రూ. 20 ప్రమాద బీమా)',
    },
    category: 'Safety Net',
    level: 'central',
    universal: true,
    summary: {
      en: 'Rs 2 lakh accidental death and disability cover for just Rs 20 per year (ages 18–70).',
      hi: 'मात्र 20 रुपये सालाना में 2 लाख रुपये का दुर्घटना मृत्यु व दिव्यांगता बीमा (आयु 18–70)।',
      te: 'ఏడాదికి కేవలం రూ. 20 తో రూ. 2 లక్షల ప్రమాద బీమా రక్షణ (18–70 ఏళ్లు).',
    },
    agentAction: {
      en: 'Activate Rs 20 annual PMSBY auto-debit through Bank Mitra or Post Office account.',
      hi: 'बैंक मित्र या डाकघर खाते से 20 रुपये वार्षिक सुरक्षा बीमा सक्रिय करें।',
      te: 'బ్యాంక్ మిత్ర లేదా పోస్ట్ ఆఫీస్ ఖాతా ద్వారా రూ. 20 సురక్ష బీమాను ప్రారంభించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { minAge: 18, maxAge: 70 },
  },
  {
    id: 'pmjjby',
    name: 'PM Jeevan Jyoti Bima Yojana (PMJJBY Life Cover)',
    localName: {
      en: 'PMJJBY Affordable Term Life Insurance',
      hi: 'पीएम जीवन ज्योति बीमा योजना (जीवन बीमा)',
      te: 'పీఎం జీవన్ జ్యోతి బీమా యోజన (జీవిత బీమా)',
    },
    category: 'Safety Net',
    level: 'central',
    summary: {
      en: 'Rs 2 lakh life insurance cover at Rs 436 per year for bank account holders aged 18–50.',
      hi: '18 से 50 वर्ष के खाताधारकों के लिए 436 रुपये सालाना में 2 लाख रुपये का जीवन बीमा।',
      te: '18 నుండి 50 ఏళ్ల ఖాతాదారులకు ఏడాదికి రూ. 436 తో రూ. 2 లక్షల జీవిత బీమా.',
    },
    agentAction: {
      en: 'Enrol bank account holder in PMJJBY with nominee details during visit.',
      hi: 'विजिट के दौरान नॉमिनी विवरण के साथ पीएमजेजेबीवाई में नामांकन करें।',
      te: 'సందర్శన సమయంలో నామినీ వివరాలతో పీఎంజేజేబీవైలో నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { minAge: 18, maxAge: 50 },
  },
  {
    id: 'nfbs',
    name: 'National Family Benefit Scheme (NFBS)',
    localName: {
      en: 'National Family Breadwinner Relief Grant',
      hi: 'राष्ट्रीय पारिवारिक लाभ योजना (20,000 रुपये सहायता)',
      te: 'జాతీయ కుటుంబ ప్రయోజన పథకం (రూ. 20,000 సహాయం)',
    },
    category: 'Safety Net',
    level: 'central',
    summary: {
      en: 'One-time Rs 20,000 lump-sum assistance to BPL families on loss of primary breadwinner (age 18–59).',
      hi: 'बीपीएल परिवार के मुख्य कमाने वाले के निधन पर 20,000 रुपये की एकमुश्त सहायता।',
      te: 'పేద కుటుంబంలో ప్రధాన ఆదాయదారు మరణించినప్పుడు రూ. 20,000 ఒకేసారి సహాయం.',
    },
    agentAction: {
      en: 'Check eligibility if family recently lost primary earner and file Tahsil claim.',
      hi: 'पात्रता जांचकर तहसील कार्यालय में राष्ट्रीय पारिवारिक लाभ आवेदन दें।',
      te: 'అర్హత ఉంటే తహసీల్దార్ కార్యాలయంలో కుటుంబ ప్రయోజన దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account'],
    eligibility: { incomeBands: ['low'], occupations: ['homemaker'] },
  },
  {
    id: 'pmgdisha-check',
    name: 'Digital Literacy & CSC Gramin Successor Check',
    closed: true,
    localName: {
      en: 'Rural Digital Literacy (PMGDISHA Successor Check)',
      hi: 'ग्रामीण डिजिटल साक्षरता (PMGDISHA अनुवर्ती जांच)',
      te: 'గ్రామీణ డిజిటల్ అక్షరాస్యత (PMGDISHA తనిఖీ)',
    },
    category: 'Safety Net',
    level: 'central',
    summary: {
      en: 'PMGDISHA closed in 2024; agent checks active state digital literacy & CSC youth courses.',
      hi: 'पीएमजीदिशा 2024 में बंद हुई; एजेंट सक्रिय राज्य डिजिटल साक्षरता बैच की जांच करेगा।',
      te: 'PMGDISHA 2024లో ముగిసింది; ఏజెంట్ ప్రస్తుత రాష్ట్ర డిజిటల్ శిక్షణలను తనిఖీ చేస్తారు.',
    },
    agentAction: {
      en: 'Check active state CSC rural digital literacy successor batches for household youth.',
      hi: 'परिवार के युवाओं के लिए सक्रिय सीएससी डिजिटल साक्षरता बैच की जानकारी दें।',
      te: 'కుటుంబ యువత కోసం అందుబాటులో ఉన్న సీఎస్‌సీ డిజిటల్ శిక్షణలను తనిఖీ చేయడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { ageBands: ['18_30'], incomeBands: ['low'] },
  },
  {
    id: 'nalsa-legal-aid',
    name: 'NALSA Free Legal Aid & Lok Adalat',
    localName: {
      en: 'NALSA Free Legal Counsel',
      hi: 'नालसा मुफ्त कानूनी सहायता व लोक अदालत',
      te: 'నాల్సా ఉచిత న్యాయ సహాయం మరియు లోక్ అదాలత్',
    },
    category: 'Safety Net',
    level: 'central',
    summary: {
      en: 'Free lawyer and legal advice for women, SC/ST, seniors, and low-income rural citizens.',
      hi: 'महिलाओं, एससी/एसटी, बुजुर्गों और कम आय वाले नागरिकों को मुफ्त कानूनी सहायता।',
      te: 'మహిళలు, ఎస్సీ/ఎస్టీ, వృద్ధులు మరియు పేదలకు ఉచిత న్యాయ సలహా.',
    },
    agentAction: {
      en: 'Connect citizen with District Legal Services Authority (DLSA) paralegal if needed.',
      hi: 'आवश्यकता होने पर जिला विधिक सेवा प्राधिकरण से संपर्क कराएं।',
      te: 'అవసరమైతే జిల్లా న్యాయ సేవా అధికార సంస్థతో అనుసంధానించడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { categories: ['sc', 'st'], incomeBands: ['low'] },
  },

  // =========================================================================
  // 14. ENERGY & HOME (5 Central Schemes)
  // =========================================================================
  {
    id: 'pm-ujjwala',
    name: 'Pradhan Mantri Ujjwala Yojana (PMUY Free LPG)',
    localName: {
      en: 'PM Ujjwala Free LPG Gas Connection & Subsidy',
      hi: 'प्रधानमंत्री उज्ज्वला योजना (मुफ्त गैस कनेक्शन व सब्सिडी)',
      te: 'ప్రధానమంత్రి ఉజ్వల యోజన (ఉచిత గ్యాస్ కనెక్షన్ మరియు సబ్సిడీ)',
    },
    category: 'Energy & Home',
    level: 'central',
    summary: {
      en: 'Deposit-free LPG connection, first refill, stove, and Rs 300/cylinder targeted subsidy for adult women.',
      hi: 'ग्रामीण महिलाओं को बिना जमा शुल्क गैस कनेक्शन, चूल्हा और प्रति सिलेंडर 300 रुपये सब्सिडी।',
      te: 'గ్రామీణ మహిళలకు డిపాజిట్ లేని గ్యాస్ కనెక్షన్, స్టవ్ మరియు సిలిండర్‌పై రూ. 300 సబ్సిడీ.',
    },
    agentAction: {
      en: 'Verify household LPG status and submit PMUY 2.0 distributor KYC form.',
      hi: 'घर में एलपीजी स्थिति जांचकर उज्ज्वला 2.0 केवाईसी फॉर्म भरें।',
      te: 'ఇంటి గ్యాస్ స్థితిని తనిఖీ చేసి ఉజ్వల 2.0 కేవైసీ ఫారం సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account', 'lpg'],
    eligibility: { genders: ['female'], minAge: 18, incomeBands: ['low'] },
  },
  {
    id: 'pm-surya-ghar',
    name: 'PM Surya Ghar: Muft Bijli Yojana (Rooftop Solar)',
    localName: {
      en: 'PM Surya Ghar Rooftop Solar Subsidy',
      hi: 'पीएम सूर्य घर मुफ्त बिजली योजना (रूफटॉप सोलर)',
      te: 'పీఎం సూర్య ఘర్ ఉచిత విద్యుత్ సోలార్ సబ్సిడీ',
    },
    category: 'Energy & Home',
    level: 'central',
    summary: {
      en: 'Up to Rs 78,000 subsidy for rooftop solar panels providing up to 300 free units of electricity monthly.',
      hi: 'छत पर सोलर पैनल के लिए 78,000 रुपये तक सब्सिडी और हर माह 300 यूनिट तक मुफ्त बिजली।',
      te: 'ఇంటి పైకప్పు సోలార్ ప్యానెల్స్‌కు రూ. 78,000 వరకు సబ్సిడీ మరియు నెలకు 300 యూనిట్ల ఉచిత విద్యుత్.',
    },
    agentAction: {
      en: 'Check electricity consumer number and submit national rooftop solar feasibility request.',
      hi: 'बिजली उपभोक्ता संख्या जांचकर रूफटॉप सोलर पोर्टल पर आवेदन करें।',
      te: 'విద్యుత్ కనెక్షన్ నంబర్ తనిఖీ చేసి రూఫ్‌టాప్ సోలార్ దరఖాస్తు నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { incomeBands: ['medium', 'higher'], minAge: 18 },
  },
  {
    id: 'jal-jeevan',
    name: 'Jal Jeevan Mission (Har Ghar Jal Tap Connection)',
    localName: {
      en: 'Jal Jeevan Household Tap Water Connection',
      hi: 'जल जीवन मिशन (हर घर नल कनेक्शन)',
      te: 'జల్ జీవన్ మిషన్ (ఇంటింటికీ నల్లా నీటి కనెక్షన్)',
    },
    category: 'Energy & Home',
    level: 'central',
    summary: {
      en: 'Functional household drinking water tap connection in rural habitations.',
      hi: 'ग्रामीण घरों तक स्वच्छ पेयजल के लिए नल कनेक्शन सुविधा।',
      te: 'గ్రామీణ ఇళ్లన్నింటికీ సురక్షిత తాగునీటి నల్లా కనెక్షన్.',
    },
    agentAction: {
      en: 'Log household tap-water connection or repair request with Village Water Committee.',
      hi: 'ग्राम जल समिति के पास नल कनेक्शन या मरम्मत का अनुरोध दर्ज करें।',
      te: 'గ్రామ నీటి కమిటీ వద్ద నల్లా కనెక్షన్ లేదా మరమ్మతు అభ్యర్థన నమోదు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { incomeBands: ['low'], occupations: ['homemaker', 'wage_worker'] },
  },
  {
    id: 'saubhagya-power',
    name: 'Saubhagya / RDSS Rural Electricity Connection',
    localName: {
      en: 'Rural Household Electricity Connection',
      hi: 'सौभाग्य ग्रामीण घरेलू बिजली कनेक्शन',
      te: 'సౌభాగ్య గ్రామీణ గృహ విద్యుత్ కనెక్షన్',
    },
    category: 'Energy & Home',
    level: 'central',
    summary: {
      en: 'Subsidised domestic electricity meter connection for un-electrified rural homes.',
      hi: 'बिना बिजली वाले ग्रामीण घरों के लिए रियायती घरेलू बिजली मीटर कनेक्शन।',
      te: 'విద్యుత్ లేని గ్రామీణ ఇళ్లకు రాయితీతో గృహ విద్యుత్ మీటర్ కనెక్షన్.',
    },
    agentAction: {
      en: 'Submit DISCOM new domestic service connection application.',
      hi: 'बिजली विभाग में नया घरेलू कनेक्शन आवेदन जमा करें।',
      te: 'విద్యుత్ శాఖలో కొత్త గృహ కనెక్షన్ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { incomeBands: ['low'], occupations: ['wage_worker'] },
  },
  {
    id: 'ujala-led',
    name: 'UJALA Energy-Efficient LED & Fan Programme',
    localName: {
      en: 'UJALA Low-Cost LED Bulbs',
      hi: 'उजाला किफायती एलईडी बल्ब योजना',
      te: 'ఉజాలా తక్కువ ధర ఎల్‌ఈడీ బల్బుల పథకం',
    },
    category: 'Energy & Home',
    level: 'central',
    summary: {
      en: 'Subsidised energy-saving LED bulbs and appliances to cut monthly household power bills.',
      hi: 'घरेलू बिजली बिल कम करने के लिए रियायती दर पर एलईडी बल्ब और पंखे।',
      te: 'విద్యుత్ బిల్లు తగ్గించడానికి రాయితీ ధరలో ఎల్‌ఈడీ బల్బులు.',
    },
    agentAction: {
      en: 'Check CSC UJALA stock availability for household.',
      hi: 'सीएससी केंद्र पर उजाला एलईडी स्टॉक की उपलब्धता जांचें।',
      te: 'సీఎస్‌సీ కేంద్రంలో ఉజాలా ఎల్‌ఈడీ లభ్యతను తనిఖీ చేయడం.',
    },
    requiredPapers: ['aadhaar'],
    eligibility: { incomeBands: ['low', 'medium'], occupations: ['homemaker'] },
  },

  // =========================================================================
  // 15. TELANGANA STATE SCHEMES (11 Telangana Schemes)
  // =========================================================================
  {
    id: 'tg-rythu-bharosa',
    name: 'Telangana Rythu Bharosa',
    localName: {
      en: 'Telangana Rythu Bharosa Farmer Investment Aid',
      hi: 'तेलंगाना रायतु भरोसा किसान निवेश सहायता',
      te: 'తెలంగాణ రైతు భరోసా పంట పెట్టుబడి సహాయం',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Seasonal per-acre crop investment support for Telangana farmers and tenant cultivators.',
      hi: 'तेलंगाना के किसानों को प्रति एकड़ मौसमी फसल निवेश सहायता।',
      te: 'తెలంగాణ రైతులకు ఎకరాకు సీజన్ వారీగా పంట పెట్టుబడి ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Verify Dharani/Bhu Bharati pattadar passbook and link bank DBT at Mandal AEO office.',
      hi: 'भूमि पासबुक सत्यापित कर मंडल कृषि अधिकारी कार्यालय में डीबीटी लिंक करें।',
      te: 'పట్టాదార్ పాస్‌బుక్ తనిఖీ చేసి మండల వ్యవసాయ అధికారి వద్ద బ్యాంకు డీబీటీ అనుసంధానం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'land_papers'],
    eligibility: { states: ['telangana'], occupations: ['farmer'], minAge: 18 },
  },
  {
    id: 'tg-mahalakshmi',
    name: 'Telangana Mahalakshmi Scheme (Rs 500 LPG & Free RTC Bus)',
    localName: {
      en: 'Telangana Mahalakshmi Women Support & Rs 500 Gas',
      hi: 'तेलंगाना महालक्ष्मी योजना (500 रुपये गैस व मुफ्त बस यात्रा)',
      te: 'తెలంగాణ మహాలక్ష్మి పథకం (రూ. 500 గ్యాస్ మరియు ఉచిత బస్సు)',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Free TGSRTC bus travel across Telangana, Rs 500 subsidised LPG cylinder, and women financial support.',
      hi: 'तेलंगाना में महिलाओं को मुफ्त बस यात्रा, 500 रुपये में गैस सिलेंडर और आर्थिक सहायता।',
      te: 'తెలంగాణ మహిళలకు ఉచిత ఆర్టీసీ బస్సు ప్రయాణం, రూ. 500 కే గ్యాస్ సిలిండర్ మరియు ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Check Praja Palana application status and link white ration card + LPG consumer ID.',
      hi: 'प्रजा पालना स्टेटस जांचकर राशन कार्ड व एलपीजी आईडी लिंक करें।',
      te: 'ప్రజా పాలన దరఖాస్తు స్థితి తనిఖీ చేసి రేషన్ కార్డు మరియు గ్యాస్ కనెక్షన్ లింక్ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account', 'lpg'],
    eligibility: { states: ['telangana'], genders: ['female'], minAge: 18, incomeBands: ['low', 'medium'] },
  },
  {
    id: 'tg-gruha-jyothi',
    name: 'Telangana Gruha Jyothi (200 Units Free Electricity)',
    localName: {
      en: 'Telangana Gruha Jyothi Free 200-Unit Power',
      hi: 'तेलंगाना गृह ज्योति (200 यूनिट मुफ्त बिजली)',
      te: 'తెలంగాణ గృహ జ్యోతి (200 యూనిట్ల ఉచిత విద్యుత్)',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Zero electricity bill for up to 200 units per month for eligible Telangana white ration card homes.',
      hi: 'तेलंगाना के पात्र राशन कार्ड परिवारों को हर माह 200 यूनिट तक मुफ्त बिजली।',
      te: 'తెలంగాణ తెల్ల రేషన్ కార్డు కుటుంబాలకు నెలకు 200 యూనిట్ల వరకు ఉచిత విద్యుత్.',
    },
    agentAction: {
      en: 'Verify Praja Palana Gruha Jyothi mapping with electricity service number and white ration card.',
      hi: 'बिजली बिल नंबर और सफेद राशन कार्ड से गृह ज्योति लिंकिंग की जांच करें।',
      te: 'విద్యుత్ సర్వీస్ నంబర్ మరియు తెల్ల రేషన్ కార్డుతో గృహ జ్యోతి మ్యాపింగ్ తనిఖీ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { states: ['telangana'], incomeBands: ['low', 'medium', 'unknown'] },
  },
  {
    id: 'tg-indiramma-indlu',
    name: 'Telangana Indiramma Indlu Housing Scheme',
    localName: {
      en: 'Telangana Indiramma Indlu Rs 5 Lakh Housing Aid',
      hi: 'तेलंगाना इंदिरम्मा इंद्लु (5 लाख मकान सहायता)',
      te: 'తెలంగాణ ఇందిరమ్మ ఇండ్లు (రూ. 5 లక్షల గృహ నిర్మాణ సహాయం)',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Rs 5 lakh house construction assistance (plus house site for landless) for eligible Telangana families.',
      hi: 'तेलंगाना के पात्र परिवारों को पक्का मकान बनाने के लिए 5 लाख रुपये की सहायता।',
      te: 'తెలంగాణ అర్హులైన పేద కుటుంబాలకు పక్కా ఇల్లు కట్టుకోవడానికి రూ. 5 లక్షల ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Check Indiramma Committee Gram Sabha survey status and compile housing documents.',
      hi: 'इंदिरम्मा समिति ग्राम सभा सर्वे स्थिति जांचकर दस्तावेज तैयार करें।',
      te: 'ఇందిరమ్మ కమిటీ గ్రామసభ సర్వే స్థితిని తనిఖీ చేసి పత్రాలను సిద్ధం చేయడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account'],
    eligibility: { states: ['telangana'], incomeBands: ['low', 'unknown'] },
  },
  {
    id: 'tg-kalyana-lakshmi',
    name: 'Telangana Kalyana Lakshmi / Shaadi Mubarak',
    localName: {
      en: 'Kalyana Lakshmi / Shaadi Mubarak Marriage Grant',
      hi: 'कल्याण लक्ष्मी / शादी मुबारक विवाह सहायता',
      te: 'కల్యాణ లక్ష్మి / షాదీ ముబారక్ వివాహ సహాయం',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Rs 1,00,116 marriage financial assistance for eligible Telangana brides aged 18+.',
      hi: 'तेलंगाना की पात्र बेटियों के विवाह हेतु 1,00,116 रुपये की आर्थिक सहायता।',
      te: 'తెలంగాణలోని అర్హులైన వధువుల వివాహానికి రూ. 1,00,116 ఆర్థిక సహాయం.',
    },
    agentAction: {
      en: 'Verify bride age/income/caste proofs and submit ePASS application before wedding date.',
      hi: 'विवाह से पहले आयु, आय व जाति प्रमाण के साथ ई-पास आवेदन जमा करें।',
      te: 'పెళ్లికి ముందే వయస్సు, ఆదాయ మరియు కుల ధ్రువీకరణతో ఈ-పాస్ దరఖాస్తు సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { states: ['telangana'], genders: ['female'], minAge: 18, maxAge: 35, incomeBands: ['low'] },
    deadlineNote: {
      en: 'Kalyana Lakshmi / Shaadi Mubarak: file the application before the wedding.',
      hi: 'कल्याण लक्ष्मी / शादी मुबारक: शादी से पहले आवेदन जमा करें।',
      te: 'కల్యాణ లక్ష్మి / షాదీ ముబారక్: వివాహానికి ముందే దరఖాస్తు చేయాలి.',
    },
  },
  {
    id: 'tg-aasara-cheyutha',
    name: 'Telangana Cheyutha / Aasara Social Security Pensions',
    localName: {
      en: 'Telangana Cheyutha / Aasara Monthly Pension',
      hi: 'तेलंगाना चेयुथा / आसरा मासिक पेंशन',
      te: 'తెలంగాణ చేయూత / ఆసరా నెలవారీ పెన్షన్',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Monthly Telangana state social security pension for seniors (57+), widows, persons with disability, and weavers.',
      hi: 'तेलंगाना के बुजुर्गों (57+), विधवाओं और दिव्यांगजनों के लिए राज्य मासिक पेंशन।',
      te: 'తెలంగాణలోని వృద్ధులు (57+), వితంతువులు మరియు దివ్యాంగులకు రాష్ట్ర నెలవారీ పెన్షన్.',
    },
    agentAction: {
      en: 'Verify Praja Palana / Aasara pension ID and submit MPDO verification file.',
      hi: 'आसरा/चेयुथा पेंशन स्थिति जांचकर एमपीडीओ सत्यापन फाइल जमा करें।',
      te: 'చేయూత / ఆసరా పెన్షన్ స్థితిని తనిఖీ చేసి ఎంపీడీవో ధ్రువీకరణ ఫైల్ సమర్పించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card', 'bank_account'],
    eligibility: { states: ['telangana'], minAge: 57, incomeBands: ['low', 'unknown'] },
  },
  {
    id: 'tg-aarogyasri',
    name: 'Telangana Rajiv Aarogyasri Health Cover',
    localName: {
      en: 'Telangana Rajiv Aarogyasri (Rs 10 Lakh Health Cover)',
      hi: 'तेलंगाना राजीव आरोग्यश्री (10 लाख स्वास्थ्य बीमा)',
      te: 'తెలంగాణ రాజీవ్ ఆరోగ్యశ్రీ (రూ. 10 లక్షల ఆరోగ్య బీమా)',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Up to Rs 10 lakh cashless tertiary hospital cover across network hospitals in Telangana.',
      hi: 'तेलंगाना के नेटवर्क अस्पतालों में 10 लाख रुपये तक का कैशलेस इलाज।',
      te: 'తెలంగాణ నెట్‌వర్క్ ఆసుపత్రులలో రూ. 10 లక్షల వరకు ఉచిత నగదు రహిత చికిత్స.',
    },
    agentAction: {
      en: 'Verify Aarogyasri card linkage with white ration card and print digital health card.',
      hi: 'सफेद राशन कार्ड से आरोग्यश्री लिंकिंग जांचकर कार्ड प्रिंट दें।',
      te: 'తెల్ల రేషన్ కార్డుతో ఆరోగ్యశ్రీ లింకేజీ తనిఖీ చేసి డిజిటల్ కార్డు ఇవ్వడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: { states: ['telangana'], incomeBands: ['low', 'medium', 'unknown'] },
  },
  {
    id: 'tg-yuva-vikasam',
    name: 'Telangana Rajiv Yuva Vikasam Self-Employment',
    localName: {
      en: 'Telangana Rajiv Yuva Vikasam Youth Enterprise Aid',
      hi: 'तेलंगाना राजीव युवा विकासम स्वरोजगार सहायता',
      te: 'తెలంగాణ రాజీవ్ యువ వికాసం స్వయం ఉపాధి పథకం',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Subsidised self-employment unit grant (up to 60–80% subsidy) for SC, ST, BC, and Minority youth in Telangana.',
      hi: 'तेलंगाना के एससी, एसटी, बीसी और अल्पसंख्यक युवाओं को स्वरोजगार हेतु सब्सिडी अनुदान।',
      te: 'తెలంగాణ ఎస్సీ, ఎస్టీ, బీసీ మరియు మైనారిటీ యువతకు స్వయం ఉపాధి రాయితీ రుణాలు.',
    },
    agentAction: {
      en: 'Compile caste/income certificates and file TGOBMMS portal application.',
      hi: 'जाति व आय प्रमाण पत्र के साथ राज्य पोर्टल पर युवा विकासम आवेदन जमा करें।',
      te: 'కుల మరియు ఆదాయ ధ్రువీకరణ పత్రాలతో రాష్ట్ర పోర్టల్‌లో దరఖాస్తు చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { states: ['telangana'], ageBands: ['18_30'], categories: ['sc', 'st', 'obc', 'minority'], incomeBands: ['low'] },
  },
  {
    id: 'tg-dalit-bandhu',
    name: 'Telangana Dalit Bandhu / SC Enterprise Empowerment',
    localName: {
      en: 'Telangana Dalit Bandhu SC Enterprise Grant',
      hi: 'तेलंगाना दलित बंधु एससी उद्यम सहायता',
      te: 'తెలంగాణ దళిత బంధు ఎస్సీ ఆర్థిక సాధికారత పథకం',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Direct enterprise capital support for eligible Scheduled Caste families in Telangana.',
      hi: 'तेलंगाना के पात्र अनुसूचित जाति परिवारों के लिए उद्यम पूंजी सहायता।',
      te: 'తెలంగాణలోని అర్హులైన ఎస్సీ కుటుంబాలకు వ్యాపార పెట్టుబడి సహాయం.',
    },
    agentAction: {
      en: 'Check district SC Corporation beneficiary queue and verify household unit eligibility.',
      hi: 'जिला एससी निगम सूची में लाभार्थी स्थिति जांचें।',
      te: 'జిల్లా ఎస్సీ కార్పొరేషన్ జాబితాలో లబ్ధిదారుని స్థితిని తనిఖీ చేయడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account', 'ration_card'],
    eligibility: { states: ['telangana'], categories: ['sc'], minAge: 18, incomeBands: ['low'] },
  },
  {
    id: 'tg-kcr-nutrition-kit',
    name: 'Telangana Maternal Nutrition & Baby Care Kit',
    localName: {
      en: 'Telangana Maternal Nutrition & Newborn Kit',
      hi: 'तेलंगाना मातृ पोषण एवं शिशु देखभाल किट',
      te: 'తెలంగాణ మాతృ పోషణ మరియు శిశు సంరక్షణ కిట్',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Nutritional supplements and newborn care kit for pregnant women delivering in Telangana government hospitals.',
      hi: 'तेलंगाना के सरकारी अस्पतालों में प्रसव पर मातृ पोषण और शिशु देखभाल किट।',
      te: 'తెలంగాణ ప్రభుత్వ ఆసుపత్రులలో ప్రసవించే తల్లులకు పోషకాహార మరియు శిశు సంరక్షణ కిట్.',
    },
    agentAction: {
      en: 'Verify PHC antenatal registration with local ANM worker.',
      hi: 'स्थानीय एएनएम के साथ पीएचसी गर्भवती पंजीकरण सत्यापित करें।',
      te: 'స్థానిక ఏఎన్‌ఎం ద్వారా పీహెచ్‌సీ నమోదును ధ్రువీకరించడం.',
    },
    requiredPapers: ['aadhaar', 'ration_card'],
    eligibility: {
      states: ['telangana'],
      genders: ['female'],
      minAge: 21,
      maxAge: 42,
      occupations: ['homemaker', 'farmer', 'wage_worker', 'artisan', 'street_vendor', 'small_business'],
      incomeBands: ['low'],
    },
  },
  {
    id: 'tg-task-skill-youth',
    name: 'Telangana TASK / Young India Skills University',
    localName: {
      en: 'Telangana Youth Skill & Placement Programme',
      hi: 'तेलंगाना युवा कौशल एवं रोजगार प्रशिक्षण (TASK)',
      te: 'తెలంగాణ యువత నైపుణ్య మరియు ఉపాధి శిక్షణ (TASK)',
    },
    category: 'Telangana State',
    level: 'telangana',
    summary: {
      en: 'Subsidised industry-linked skill training and job fairs for Telangana students and rural youth.',
      hi: 'तेलंगाना के छात्रों और युवाओं के लिए उद्योग आधारित कौशल प्रशिक्षण व रोजगार मेले।',
      te: 'తెలంగాణ విద్యార్థులు మరియు గ్రామీణ యువతకు పరిశ్రమ ఆధారిత నైపుణ్య శిక్షణ.',
    },
    agentAction: {
      en: 'Register student on Telangana Skill portal and map nearest district training hub.',
      hi: 'तेलंगाना स्किल पोर्टल पर पंजीकरण कर नजदीकी केंद्र से जोड़ें।',
      te: 'తెలంగాణ స్కిల్ పోర్టల్‌లో నమోదు చేసి సమీప శిక్షణ కేంద్రానికి అనుసంధానించడం.',
    },
    requiredPapers: ['aadhaar', 'bank_account'],
    eligibility: { states: ['telangana'], ageBands: ['18_30'], occupations: ['student', 'wage_worker', 'job_seeker'] },
  },
];

export const ALL_SCHEMES: SchemeDefinition[] = SCHEMES_CATALOGUE;

export const CENTRAL_SCHEMES_COUNT = ALL_SCHEMES.filter((s) => s.level === 'central').length;
export const TELANGANA_SCHEMES_COUNT = ALL_SCHEMES.filter((s) => s.level === 'telangana').length;

