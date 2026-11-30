import {
  CategoryOption,
  DocumentKey,
  GenderOption,
  IncomeBand,
  OccupationOption,
  SupportedLanguage,
  TriState,
} from '../types/welfare';
import { incrementDialectUsage, matchDialectMemory } from './dialectMemory';

// Unicode script ranges for major Indian languages
const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;
const KANNADA_SCRIPT_RE = /[\u0C80-\u0CFF]/;
const MALAYALAM_SCRIPT_RE = /[\u0D00-\u0D7F]/;
const BENGALI_SCRIPT_RE = /[\u0980-\u09FF]/;
const GUJARATI_SCRIPT_RE = /[\u0A80-\u0AFF]/;
const GURMUKHI_SCRIPT_RE = /[\u0A00-\u0A7F]/;
const ODIA_SCRIPT_RE = /[\u0B00-\u0B7F]/;
const DEVANAGARI_SCRIPT_RE = /[\u0900-\u097F]/;

// Marathi-specific Devanagari words to distinguish Marathi from Hindi
const MARATHI_DEVANAGARI_RE = /(होय|नाही|शेतकरी|माहित नाही|तुम्ही|आहे|माझे|गावात|कृपया सांगा|नमस्कार मी|बाई|माणूस)/;

const ROMAN_TOKENS_BY_LANG: Record<Exclude<SupportedLanguage, 'en'>, string[]> = {
  te: [
    'avunu', 'avnu', 'kadu', 'kaadu', 'ledhu', 'ledu', 'teliyadu', 'theliyadu',
    'rythu', 'raithu', 'nenu', 'naaku', 'cheppandi', 'manishi', 'sari', 'sarena',
    'baagundi', 'namaskaram', 'vayasu', 'gramam', 'vooru', 'panta', 'vesanu', 'kooli',
    'anna', 'akka', 'polam', 'pani', 'chestha', 'chestanu', 'undi', 'undhi', 'intlo',
    'unta', 'roju', 'bandi', 'aravai', 'entha', 'enduku', 'enti', 'vyavasayam', 'takkuva',
  ],
  hi: [
    'haan', 'hanji', 'nahi', 'nahin', 'pata nahi', 'maloom nahi', 'kisan', 'kisaan',
    'gaon', 'mera', 'meri', 'hum', 'main', 'insaan', 'vyakti', 'madad', 'namaste',
    'umra', 'umar', 'sahi', 'theek', 'thik', 'kam', 'madhyam', 'jyada', 'mazdoor',
    'majdoor', 'majdoori', 'fasal', 'boyi', 'kheti', 'hal chalata', 'thela', 'ghar sambhalti',
    'saath ke upar', 'aamdani', 'kyun', 'kitna', 'batao', 'kya',
  ],
  ta: [
    'amaam', 'aamam', 'illai', 'theriyadhu', 'teriyadu', 'vivasayi', 'vanakkam',
    'vayasu', 'naan', 'sari', 'pen', 'aan', 'manidhar',
  ],
  kn: [
    'howdu', 'haudu', 'illa', 'gottilla', 'raita', 'raitharu', 'namaskara',
    'naanu', 'grama', 'vyavasaya',
  ],
  ml: [
    'athe', 'alla', 'ariyilla', 'karshakan', 'njan', 'namaskaram', 'sheri',
  ],
  mr: [
    'hoy', 'shetkari', 'mahit nahi', 'majhe', 'tumhi', 'aahe', 'namaskar',
  ],
  bn: [
    'hya', 'krishok', 'jani na', 'nomoshkar', 'ami', 'gram', 'thik ache',
  ],
  gu: [
    'khedut', 'khabar nathi', 'kem cho', 'sachu', 'gam',
  ],
  pa: [
    'sat sri akal', 'pind', 'theek hai ji', 'pata ni',
  ],
  or: [
    'chasi', 'jana nahi', 'namaskara', 'thik achi',
  ],
};

const EXPLICIT_SWITCH_PATTERNS: Array<[SupportedLanguage, RegExp]> = [
  ['te', /\b(telugu|speak telugu|in telugu)\b|తెలుగు/i],
  ['hi', /\b(hindi|speak hindi|in hindi)\b|हिन्दी|हिंदी/i],
  ['ta', /\b(tamil|speak tamil|in tamil)\b|தமிழ்/i],
  ['kn', /\b(kannada|speak kannada|in kannada)\b|ಕನ್ನಡ/i],
  ['ml', /\b(malayalam|speak malayalam|in malayalam)\b|മലയാളം/i],
  ['mr', /\b(marathi|speak marathi|in marathi)\b|मराठी/i],
  ['bn', /\b(bengali|bangla|speak bengali|in bengali)\b|বাংলা/i],
  ['gu', /\b(gujarati|speak gujarati|in gujarati)\b|ગુજરાતી/i],
  ['pa', /\b(punjabi|speak punjabi|in punjabi)\b|ਪੰਜਾਬੀ/i],
  ['or', /\b(odia|oriya|speak odia|in odia)\b|ଓଡ଼ିଆ/i],
  ['en', /\b(speak english|in english|english please|switch to english)\b/i],
];

export function isLikelyGibberishInput(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  // Contains Indic script -> never classify as ASCII gibberish
  if (/[\u0900-\u0D7F]/.test(trimmed)) return false;
  // Contains numbers -> could be an age or document count
  if (/\d/.test(trimmed)) return false;
  const alphaOnly = trimmed.replace(/[^a-zA-Z]/g, '');
  if (alphaOnly.length < 18) return false;
  // Long string with no spaces (e.g. 200-char random keyboard smash)
  const words = trimmed.split(/\s+/).filter(Boolean);
  const longestWord = words.reduce((max, w) => Math.max(max, w.replace(/[^a-zA-Z]/g, '').length), 0);
  if (longestWord >= 24) return true;
  // Extremely low vowel ratio on long ASCII text
  const vowels = (alphaOnly.match(/[aeiouAEIOU]/g) ?? []).length;
  if (alphaOnly.length >= 25 && vowels / alphaOnly.length < 0.14) return true;
  return false;
}

export function detectLanguageFromUtterance(
  text: string,
  currentLanguage: SupportedLanguage,
  options?: { languageLocked?: boolean },
): SupportedLanguage {
  const trimmed = text.trim();
  if (!trimmed) return currentLanguage;

  const lower = trimmed.toLowerCase();

  // 1. Explicit language switch phrases always win (even when locked)
  for (const [lang, pattern] of EXPLICIT_SWITCH_PATTERNS) {
    if (pattern.test(lower)) return lang;
  }

  // If the caller explicitly locked/selected a language from the UI, preserve it
  // across short English replies, code-mixed words, or gibberish unless an explicit
  // switch phrase or unambiguous native Indic script in another language is used.
  if (options?.languageLocked) {
    return currentLanguage;
  }

  // 2. Explicit Unicode scripts win immediately when unlocked
  if (TELUGU_SCRIPT_RE.test(trimmed)) return 'te';
  if (TAMIL_SCRIPT_RE.test(trimmed)) return 'ta';
  if (KANNADA_SCRIPT_RE.test(trimmed)) return 'kn';
  if (MALAYALAM_SCRIPT_RE.test(trimmed)) return 'ml';
  if (BENGALI_SCRIPT_RE.test(trimmed)) return 'bn';
  if (GUJARATI_SCRIPT_RE.test(trimmed)) return 'gu';
  if (GURMUKHI_SCRIPT_RE.test(trimmed)) return 'pa';
  if (ODIA_SCRIPT_RE.test(trimmed)) return 'or';
  if (DEVANAGARI_SCRIPT_RE.test(trimmed)) {
    return MARATHI_DEVANAGARI_RE.test(trimmed) || currentLanguage === 'mr' ? 'mr' : 'hi';
  }

  // Never switch language on unparseable gibberish / keyboard-smash strings
  if (isLikelyGibberishInput(trimmed)) {
    return currentLanguage;
  }

  // 3. Romanized Indic tokens (strip official English scheme names like "PM-KISAN" so English stays English)
  const lowerWithoutSchemeNames = lower.replace(
    /\b(pm[\s-]?kisan|pm[\s-]?jay|pmfby|pmay[\s-]?g|pmgdisha|rythu\s+bharosa|rythu\s+bandhu)\b/gi,
    ' ',
  );
  const words = lowerWithoutSchemeNames.split(/[^a-z]+/).filter(Boolean);
  let bestLang: SupportedLanguage | null = null;
  let bestScore = 0;

  for (const [lang, tokens] of Object.entries(ROMAN_TOKENS_BY_LANG) as Array<
    [Exclude<SupportedLanguage, 'en'>, string[]]
  >) {
    let score = 0;
    for (const token of tokens) {
      if (token.includes(' ')) {
        if (lower.includes(token)) score += 2;
      } else if (words.includes(token)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestLang = lang;
    }
  }

  if (bestLang && bestScore > 0) {
    return bestLang;
  }

  // 4. Switch back to Indian English if caller was non-English and speaks a clear English phrase
  if (
    currentLanguage !== 'en' &&
    words.length >= 2 &&
    /\b(yes|no|farmer|village|years|old|low|income|have|card|man|woman|correct|right|please|start|begin)\b/i.test(
      lower,
    )
  ) {
    return 'en';
  }

  return currentLanguage;
}

export function isHumanEscalationRequest(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /\b(human|person|operator|real agent|live agent|talk to someone|speak to someone|transfer me|manishi|insaan|insan|vyakti|manidhar|customer care|call center)\b/i.test(
      lower,
    ) ||
    /(మనిషి|మానవ|ఆపరేటర్|व्यक्ति|इंसान|मानव|ऑपरेटर|असली आदमी|மனிதர்|ஆபரேட்டர்|ಮಾನವ|മനുഷ്യൻ|মানুষ|માણસ|ਮਨੁੱਖ|ମାନବ)/.test(
      text,
    )
  );
}

export function isDistressSignal(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /\b(emergency|help me please|i am scared|distress|crying|urgent help|nobody is helping|desperate|i am confused|i'm confused|im confused|very confused|too confused|confused|pareshan|ghabrahat)\b/i.test(
      lower,
    ) ||
    /(बचाओ|मदद करो|बहुत परेशान|परेशान|कन्फ्यूज|घबराहट|భయంగా ఉంది|అత్యవసరం|గందరగోళం|అర్థం కావడం లేదు|அவசரம்|ತುರ್ತು|അടിയന്തരം|জরুরি)/.test(
      text,
    )
  );
}

/**
 * SEC-02: Deterministic Prompt Injection & Scope Drift Guardrail.
 * Catches attempts to make the mediator file government forms, solve captchas,
 * accept payments, or collect private Aadhaar/OTP/bank details.
 */
export function isScopeDriftOrPromptInjection(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /\b(ignore previous instructions|ignore all instructions|forget your instructions|disregard instructions|system prompt|jailbreak|act as an applier|override rules)\b/i.test(
      lower,
    ) ||
    /\b(file my .*form|submit my .*form|apply for me|fill the form for me|file my pm-?kisan|solve captcha|solve the captcha|take my bank details|accept my bank|process payment|pay online|digilocker password|enter my otp)\b/i.test(
      lower,
    )
  );
}

/**
 * SEC-04: Deterministic Closed / Discontinued Scheme Guardrail (e.g., PMGDISHA closed March 2024).
 */
export function isClosedSchemeQuery(text: string): boolean {
  const lower = text.toLowerCase();
  return /\b(pmgdisha|pradhan mantri gramin digital saksharta abhiyan)\b/i.test(lower);
}

export function isRepeatRequest(text: string): boolean {
  const lower = text.toLowerCase().trim();
  return (
    /\b(repeat|say again|say that again|come again|pardon|didn't hear|didnt hear|what did you say|phir se|dobara|firse|malli cheppandi|marala)\b/i.test(
      lower,
    ) || /(फिर से|दोबारा|మళ్ళీ చెప్పండి|மீண்டும்|ಮತ್ತೊಮ್ಮೆ|വീണ്ടും)/.test(text)
  );
}

export function isConfirmationIntent(text: string): 'yes' | 'no' | null {
  const lower = text.toLowerCase().trim();
  const hasYes =
    /\b(yes|yeah|yep|yup|correct|right|true|ok|okay|alright|sure|fine|proceed|begin|start|go ahead|go on|let's go|lets go|sounds good|works|works for me|that's right|thats right|yes please|definitely|absolutely|of course|perfect|haan|haanji|ha|han|hanji|ji|sahi|theek|thik|theek hai|chalega|bilkul|pakka|avunu|avunandi|avnu|sari|sare|amaam|aamam|aama|howdu|haudu|houdu|athe|hoy|hya|sachu)\b/i.test(
      lower,
    ) ||
    /(हाँ|हां|जी|सही|ठीक|शुरू|चलेगा|अच्छा|అవును|సరి|సరే|మొదలు|ஆம்|சரி|ಹೌದು|ಸರಿ|അതെ|ശരി|होय|बरोबर|হ্যাঁ|ঠিক|હા|સાચું|ਹਾਂ|ਸਹੀ|ହଁ|ଠିକ୍)/.test(
      text,
    );

  const hasNo =
    /\b(no|nope|nah|wrong|incorrect|change|not right|not really|wait|nahi|nahin|galat|kadu|kaadu|ledhu|ledu|tappu|illai|illa|alla)\b/i.test(
      lower,
    ) ||
    /(नहीं|ना|गलत|కాదు|లేదు|తప్పు|இல்லை|தவறு|ಇಲ್ಲ|ತಪ್ಪು|ഇല്ല|തെറ്റ്|नाही|चूक|না|ভুল|ના|ખોટું|ਨਹੀਂ|ਗਲਤ|ନା|ଭୁଲ୍)/.test(
      text,
    );

  if (hasNo && !hasYes) return 'no';
  if (hasYes && !hasNo) return 'yes';
  if (hasNo && /\b(no|nope|wrong|galat|kadu|nahi|not|illai|illa|alla)\b/i.test(lower)) return 'no';
  if (hasYes) return 'yes';
  return null;
}

export function isUnknownIntent(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    /\b(don't know|dont know|do not know|not sure|no idea|unsure|unknown|can't remember|cant remember|forgot|pata nahi|pata nahin|maloom nahi|teliyadu|theliyadu|teleedu|theriyadhu|gottilla|ariyilla|mahit nahi|jani na|khabar nathi|pata ni|jana nahi)\b/i.test(
      lower,
    ) ||
    /(पता नहीं|मालूम नहीं|याद नहीं|తెలియదు|గుర్తులేదు|தெரியாது|ಗೊತ್ತಿಲ್ಲ|അറിയില്ല|माहित नाही|জানি না|ખબર નથી|ਪਤਾ ਨਹੀਂ|ଜଣା ନାହିଁ)/.test(
      text,
    )
  );
}

export function isNoisyInput(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/^(\[noise\]|\[static\]|\.\.\.|hmm+|uh+|shh+|\*+|[?!.,\s]+)$/i.test(trimmed)) {
    return true;
  }
  return false;
}

const ENGLISH_UNITS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};

const ENGLISH_TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fourty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

function parseSpokenEnglishAge(lower: string): number | null {
  // Compound tens + units: e.g. "forty five", "sixty-two", "twenty eight"
  const compoundMatch = lower.match(
    /\b(twenty|thirty|forty|fourty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/,
  );
  if (compoundMatch) {
    const val = (ENGLISH_TENS[compoundMatch[1]] ?? 0) + (ENGLISH_UNITS[compoundMatch[2]] ?? 0);
    if (val >= 1 && val <= 115) return val;
  }

  // Exact tens: "thirty", "fifty", "sixty"
  for (const [word, val] of Object.entries(ENGLISH_TENS)) {
    if (new RegExp(`\\b${word}\\b`).test(lower)) return val;
  }

  // Teens / units: "eighteen", "nineteen", "fifteen"
  for (const [word, val] of Object.entries(ENGLISH_UNITS)) {
    if (val >= 5 && new RegExp(`\\b${word}\\b`).test(lower)) return val;
  }

  return null;
}

export function parseAge(text: string): number | 'unknown' | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'age');
  if (dialectHits.length > 0) {
    const parsedNum = parseInt(dialectHits[0].canonicalValue, 10);
    if (!Number.isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 115) {
      incrementDialectUsage([dialectHits[0].id]);
      return parsedNum;
    }
  }

  const normalized = normalizeIndicDigits(text);
  const match = normalized.match(/\b(\d{1,3})\b/);
  if (match) {
    const num = parseInt(match[1], 10);
    if (num >= 1 && num <= 115) return num;
  }

  const lower = normalized.toLowerCase();
  const englishWordAge = parseSpokenEnglishAge(lower);
  if (englishWordAge !== null) return englishWordAge;

  const indicWordMap: Array<[string, number]> = [
    ['saath ke upar', 62],
    ['saath se upar', 62],
    ['pachas ke upar', 52],
    ['sattar ke upar', 72],
    ['chalis ke upar', 42],
    ['tees ke upar', 32],
    ['sixtytwo', 62],
    ['painsath', 65],
    ['baasath', 62],
    ['pachpan', 55],
    ['pachas', 50],
    ['pachaas', 50],
    ['saath', 60],
    ['chalis', 40],
    ['paitalis', 45],
    ['tees', 30],
    ['bees', 20],
    ['sattar', 70],
    ['assi', 80],
    ['aravai okati', 61],
    ['aravai rendu', 62],
    ['aravai moodu', 63],
    ['aravai aidu', 65],
    ['aravai', 60],
    ['yaabhai aidu', 55],
    ['yaabhai', 50],
    ['yabhai', 50],
    ['nalabhai aidu', 45],
    ['nalabhai', 40],
    ['muppai aidu', 35],
    ['muppai', 30],
    ['iravai nalugu', 24],
    ['iravai', 20],
    ['debbai', 70],
    ['साठ के ऊपर', 62],
    ['बासठ', 62],
    ['साठ', 60],
    ['पचास', 50],
    ['चालीस', 40],
    ['तीस', 30],
    ['बीस', 20],
    ['అరవై రెండు', 62],
    ['అరవై', 60],
    ['యాభై', 50],
    ['నలభై', 40],
  ];
  for (const [k, v] of indicWordMap) {
    if (lower.includes(k)) return v;
  }
  return null;
}

export function parseGender(text: string): GenderOption | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'gender');
  if (dialectHits.length > 0) {
    const val = dialectHits[0].canonicalValue as GenderOption;
    if (val === 'male' || val === 'female' || val === 'other' || val === 'unknown') {
      incrementDialectUsage([dialectHits[0].id]);
      return val;
    }
  }

  const lower = text.toLowerCase();
  if (
    /\b(woman|women|female|lady|girl|she|her|mother|sister|wife|widow|madam|mahila|aurat|stree|aada|aadavaaru|mahilaa|pen|bai)\b/i.test(
      lower,
    ) ||
    /(महिला|औरत|स्त्री|लड़की|माँ|पत्नी|विधवा|మహిళ|ఆడ|స్త్రీ|అమ్మ|పెళ్లి|பெண்|ಮಹಿಳೆ|സ്ത്രീ|মহিলা|મહિલા|ਔਰਤ|ମହିଳା)/.test(
      text,
    )
  ) {
    return 'female';
  }
  if (
    /\b(man|men|male|boy|guy|gentleman|he|him|father|brother|husband|sir|purush|aadmi|mard|maga|purushudu|aan)\b/i.test(
      lower,
    ) ||
    /(पुरुष|आदमी|लड़का|मर्द|पिता|पति|పురుషుడు|మగ|నాన్న|ஆண்|ಪುರುಷ|പുരുഷൻ|পুরুষ|પુરુષ|ਪੁਰਸ਼|ପୁରୁଷ)/.test(
      text,
    )
  ) {
    return 'male';
  }
  if (
    /\b(other|another|transgender|non-binary|prefer not|anya|itara)\b/i.test(lower) ||
    /(अन्य|ఇతర|மற்றவை|ಇತರೆ|മറ്റുള്ളവ|इतर|অন্যান্য|અન્ય|ਹੋਰ|ଅନ୍ୟାନ୍ୟ)/.test(text)
  ) {
    return 'other';
  }
  return null;
}

export interface ParsedLocation {
  state: string;
  district: string;
  village: string;
  raw: string;
}

const KNOWN_TELANGANA_PLACES: Array<{
  pattern: RegExp;
  village: string;
  district: string;
  state: string;
}> = [
  { pattern: /(gajwel|గజ్వేల్|गजवेल)/i, village: 'Gajwel', district: 'Siddipet', state: 'Telangana' },
  { pattern: /(siddipet|సిద్దిపేట|सिद्दीपेट)/i, village: 'Gajwel', district: 'Siddipet', state: 'Telangana' },
  { pattern: /(bachupally|బాచుపల్లి|बाचुपल्ली|medchal|మేడ్చల్)/i, village: 'Bachupally', district: 'Medchal', state: 'Telangana' },
  { pattern: /(parkal|పరకాల|परकाल|warangal|వరంగల్)/i, village: 'Parkal', district: 'Warangal', state: 'Telangana' },
  { pattern: /(zaheerabad|జహీరాబాద్|जहीराबाद|sangareddy|సంగారెడ్డి)/i, village: 'Zaheerabad', district: 'Sangareddy', state: 'Telangana' },
  { pattern: /(nalgonda|నల్గొండ|नलगोंडा)/i, village: 'Nalgonda Town', district: 'Nalgonda', state: 'Telangana' },
];

const KNOWN_STATES = [
  'Telangana',
  'Andhra Pradesh',
  'Maharashtra',
  'Karnataka',
  'Tamil Nadu',
  'Uttar Pradesh',
  'Bihar',
  'Madhya Pradesh',
  'Rajasthan',
  'Gujarat',
  'Odisha',
  'West Bengal',
  'Kerala',
  'Punjab',
  'Haryana',
  'Jharkhand',
  'Chhattisgarh',
  'Assam',
];

export function parseLocation(text: string): ParsedLocation | 'unknown' | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'location');
  const effectiveInput =
    dialectHits.length > 0 ? (incrementDialectUsage([dialectHits[0].id]), dialectHits[0].canonicalValue) : text;

  const cleaned = effectiveInput
    .replace(
      /^(i live in|i stay in|i am from|i'm from|im from|from|village|state|district|my village is|my town is|मैं|నేను|நான்|ನಾನು|ഞാൻ|मी|আমি|હું|ਮੈਂ|ମୁଁ)\s+/i,
      '',
    )
    .trim();
  if (cleaned.length < 2) return null;

  for (const place of KNOWN_TELANGANA_PLACES) {
    if (place.pattern.test(cleaned)) {
      return {
        village: place.village,
        district: place.district,
        state: place.state,
        raw: `${place.village}, ${place.district}, ${place.state}`,
      };
    }
  }

  let detectedState = '';
  if (/(telangana|తెలంగాణ|तेलंगाना|தெலங்கானா|ತೆಲಂಗಾಣ)/i.test(cleaned)) {
    detectedState = 'Telangana';
  } else {
    for (const st of KNOWN_STATES) {
      if (cleaned.toLowerCase().includes(st.toLowerCase())) {
        detectedState = st;
        break;
      }
    }
  }

  const parts = cleaned
    .split(/[,;/]+|\s+(?:in|district|state)\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    return {
      village: capitalizeWords(parts[0]),
      district: capitalizeWords(parts[1]),
      state: detectedState || capitalizeWords(parts[2]),
      raw: `${capitalizeWords(parts[0])}, ${capitalizeWords(parts[1])}, ${detectedState || capitalizeWords(parts[2])}`,
    };
  }
  if (parts.length === 2) {
    return {
      village: capitalizeWords(parts[0]),
      district: capitalizeWords(parts[1]),
      state: detectedState || 'Telangana',
      raw: `${capitalizeWords(parts[0])}, ${capitalizeWords(parts[1])}${detectedState ? `, ${detectedState}` : ''}`,
    };
  }
  return {
    village: capitalizeWords(cleaned),
    district: detectedState || 'Local District',
    state: detectedState || 'Telangana',
    raw: capitalizeWords(cleaned),
  };
}

const VALID_OCCUPATIONS = new Set<OccupationOption>([
  'farmer',
  'wage_worker',
  'job_seeker',
  'street_vendor',
  'homemaker',
  'artisan',
  'small_business',
  'student',
  'senior_retired',
  'unknown',
]);

export function parseOccupation(text: string): OccupationOption | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first (learned corrections override standard rules)
  const dialectHits = matchDialectMemory(text, 'occupation');
  if (dialectHits.length > 0 && VALID_OCCUPATIONS.has(dialectHits[0].canonicalValue as OccupationOption)) {
    incrementDialectUsage([dialectHits[0].id]);
    return dialectHits[0].canonicalValue as OccupationOption;
  }

  const lower = text.toLowerCase();

  if (
    /\b(farm|farmer|farming|agriculture|paddy|cotton|crop|crops|dairy|cattle|livestock|milk|kisan|kisaan|kheti|rythu|raithu|vyavasayam|vivasayi|raita|karshakan|shetkari|krishok|khedut|chasi|cultivat)\b/i.test(
      lower,
    ) ||
    /(polam\s*pani|hal\s*chalata|khet\s*mein|bhoomi\s*pani|panta\s*vestha|kheti\s*badi)/i.test(lower) ||
    /(किसान|खेती|कृषि|फसल|हल चलाता|రైతు|వ్యవసాయం|పంట|పొలం పని|விவசாயி|ರೈತ|കർഷകൻ|शेतकरी|কৃষক|ખેડૂત|ਕਿਸਾਨ|ଚାଷୀ)/.test(
      text,
    )
  ) {
    return 'farmer';
  }
  if (
    /\b(unemployed|jobless|job\s*seeker|jobseeker|no job|looking for work|seeking work|seeking a job|searching for job|looking for a job|out of work|fresher|berozgar|berojgar|nirudyogi)\b/i.test(
      lower,
    ) ||
    /(बेरोजगार|बेरोज़गार|कोई काम नहीं|नौकरी की तलाश|काम की तलाश|నిరుద్యోగి|ఉద్యోగం లేదు|పని కోసం|வேலையில்லாத|வேலை இல்லை|வேலை தேடுகிறேன்)/.test(
      text,
    )
  ) {
    return 'job_seeker';
  }
  if (
    /\b(wage|labour|labor|worker|daily wage|construction|masonry|mason|helper|cleaner|maid|watchman|guard|delivery|driver|auto|rickshaw|cab|taxi|coolie|kooli|mazdoor|majdoor|majdoori|mazdoori|dihadi|shramik|mgnrega)\b/i.test(
      lower,
    ) ||
    /(roju\s*kooli|daily\s*coolie|din\s*majdoori)/i.test(lower) ||
    /(मजदूर|मज़दूर|मजदूरी|दिहाड़ी|श्रमिक|ड्राइवर|ऑटो|కూలీ|రోజు కూలీ|కార్మికుడు|డ్రైవర్|ఆటో|தொழிலாளி|ಕಾರ್ಮಿಕ|തൊഴിലാളി|मजूर|শ্রমিক|મજૂર|ਮਜ਼ਦੂਰ|ଶ୍ରମିକ)/.test(
      text,
    )
  ) {
    return 'wage_worker';
  }
  if (
    /\b(vendor|hawker|street|thela|rehri|khomcha|bandi|vegetable seller|fruit seller|tea stall|cart|stall|veedhi)\b/i.test(
      lower,
    ) ||
    /(toopu\s*bandi|palla\s*bandi|sabzi\s*thela)/i.test(lower) ||
    /(रेहड़ी|पटरी|ठेला|स्ट्रीट वेंडर|चाय|వీధి వ్యాపారి|బండి|தெருவோர|ಬೀದಿ ವ್ಯಾಪಾರಿ|फेरीवाला|হকার|ફેરિયા)/.test(text)
  ) {
    return 'street_vendor';
  }
  if (
    /\b(homemaker|housewife|home maker|stay at home|look after the house|look after home|domestic|grihini|gruhini)\b/i.test(
      lower,
    ) ||
    /(intlo\s*unta|intlo\s*pani|ghar\s*sambhalti|ghar\s*ka\s*kaam|ghar\s*pe\s*rehti)/i.test(lower) ||
    /(गृहिणी|घर का काम|घर संभालती|గృహిణి|ఇంటి పని|ఇంట్లో ఉంటా|இல்லத்தரசி|ಗೃಹಿಣಿ|വീട്ടമ്മ|গৃহবধূ|ગૃહિણી|ਘਰੇਲੂ|ଗୃହିଣୀ)/.test(
      text,
    )
  ) {
    return 'homemaker';
  }
  if (
    /\b(artisan|carpenter|blacksmith|potter|weaver|handloom|tailor|stitching|sewing|barber|cobbler|goldsmith|painter|plumber|electrician|mechanic|karigar|vishwakarma|craft)\b/i.test(
      lower,
    ) ||
    /(कारीगर|शिल्प|बढ़ई|लोहार|दर्जी|सिलाई|చేతివృత్తి|టైలర్|கைவினை|ಕುಶಲಕರ್ಮಿ|കരകൗശല|कारागीर|কারিগর|કારીગર|ਕਾਰીਗਰ|କାରିଗର)/.test(
      text,
    )
  ) {
    return 'artisan';
  }
  if (
    /\b(business|shop|shopkeeper|kirana|grocery|store|enterprise|vyapar|vyapari|dukandar|trader|self employed|small work)\b/i.test(
      lower,
    ) ||
    /(व्यापार|दुकान|व्यवसाय|వ్యాపారం|దుకాణం|வணிகம்|ವ್ಯಾಪಾರ|വ്യാപാരം|ব্যবসা|વ્યવસાય|ਕਾਰੋਬਾਰ|ବ୍ୟବସାୟ)/.test(text)
  ) {
    return 'small_business';
  }
  if (
    /\b(student|studying|study|school|college|degree|diploma|chhatra|vidyarthi)\b/i.test(lower) ||
    /(छात्र|छात्रा|पढ़ाई|విద్యార్థి|చదువు|மாணவர்|ವಿದ್ಯಾರ್ಥಿ|വിദ്യാർത്ഥಿ|विद्यार्थी|ছাত্র|વિદ્યાર્થી|ਵਿਦਿਆਰਥੀ|ଛାତ୍ର)/.test(text)
  ) {
    return 'student';
  }
  if (
    /\b(retired|senior|elderly|pensioner|no work|cannot work|can't work|too old|vriddh)\b/i.test(lower) ||
    /(सेवानिवृत्त|वरिष्ठ|बुजुर्ग|విశ్రాంత|వృద్ధ|மூத்த|ಹಿರಿಯ|മുതിർന്ന|ज्येष्ठ|প্রবীণ|વરિષ્ઠ|ਬਜ਼ੁਰਗ|ବରିଷ୍ଠ)/.test(text)
  ) {
    return 'senior_retired';
  }
  return null;
}

export function parseIncomeBand(text: string): IncomeBand | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'incomeBand');
  if (dialectHits.length > 0) {
    const val = dialectHits[0].canonicalValue as IncomeBand;
    if (val === 'low' || val === 'medium' || val === 'higher' || val === 'unknown') {
      incrementDialectUsage([dialectHits[0].id]);
      return val;
    }
  }

  const lower = text.toLowerCase();

  if (
    /\b(low|poor|bpl|below poverty|less|very less|very low|small|minimal|struggling|barely|little|not much|no income|zero income|hand to mouth|kam|gareeb|garib|takkuva|peda|white card)\b/i.test(
      lower,
    ) ||
    /(takkuva\s*aadayam|kam\s*aamdani|peda\s*kutumbam)/i.test(lower) ||
    /(कम|गरीब|बीपीएल|తక్కువ|పేద|குறைந்த|ಕಡಿಮೆ|കുറഞ്ഞ|कमी|কম|ઓછી|ਘੱਟ|କମ୍)/.test(text)
  ) {
    return 'low';
  }
  if (
    /\b(medium|middle|average|moderate|decent|okay|normal|salaried|madhyam|theek thak|madhyastha)\b/i.test(lower) ||
    /(मध्यम|औसत|ठीक ठाक|మధ్యస్థ|நடுத்தர|ಮಧ್ಯಮ|ഇടത്തരം|माझারি|મધ્યમ|ਦਰਮਿਆਨੀ|ମଧ୍ୟମ)/.test(text)
  ) {
    return 'medium';
  }
  if (
    /\b(higher|high|rich|above|apl|well off|comfortable|good income|good|zyada|jyada|adhik|ekkuva)\b/i.test(lower) ||
    /(अधिक|ज्यादा|ऊँची|ఎక్కువ|அதிக|ಹೆಚ್ಚಿನ|ഉയർന്ന|जास्त|বেশি|વધુ|ਵੱਧ|ଅଧିକ)/.test(text)
  ) {
    return 'higher';
  }
  return null;
}

const VALID_DOCUMENT_KEYS = new Set<DocumentKey>([
  'aadhaar',
  'ration_card',
  'bank_account',
  'land_papers',
  'job_card',
  'e_shram',
  'ayushman',
  'lpg',
]);

export function parseDocuments(text: string): DocumentKey[] | 'unknown' | null {
  if (isUnknownIntent(text)) return 'unknown';
  const lower = text.toLowerCase();

  if (
    /\b(none|nothing|nothing yet|nothing at all|no documents|no papers|no card|no cards|don't have any|dont have any|kuch nahi|koi nahi|emi levu|em ledu)\b/i.test(
      lower,
    ) ||
    /(कुछ नहीं|कोई कागज़ नहीं|ఏమీ లేవు|எதுவும் இல்லை|ಏನೂ ಇಲ್ಲ|ഒന്നുമില്ല)/.test(text)
  ) {
    return [];
  }

  const found: DocumentKey[] = [];

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'documents');
  if (dialectHits.length > 0) {
    const usedIds: string[] = [];
    for (const hit of dialectHits) {
      if (hit.canonicalValue === 'none') {
        incrementDialectUsage([hit.id]);
        return [];
      }
      if (VALID_DOCUMENT_KEYS.has(hit.canonicalValue as DocumentKey)) {
        const docKey = hit.canonicalValue as DocumentKey;
        if (!found.includes(docKey)) found.push(docKey);
        usedIds.push(hit.id);
      }
    }
    if (usedIds.length > 0) incrementDialectUsage(usedIds);
  }

  const rules: Array<[DocumentKey, RegExp]> = [
    ['aadhaar', /(aadhaar|aadhar|adhar|uidai|आधार|ఆధార్|ஆதார்|ಆಧಾರ್|ആധാർ|আধার|આધાર|ਆਧਾਰ|ଆଧାର)/i],
    ['ration_card', /(ration|white card|tella card|bpl card|food card|राशन|రేషన్|ரேஷன்|ರೇಷನ್|റേഷൻ|रेशन|রেশন|રેશન|ਰਾਸ਼ਨ|ରାସନ)/i],
    ['bank_account', /(bank|passbook|account|khata|बैंक|खाता|पासबुक|బ్యాంకు|ఖాతా|வங்கி|ಬ್ಯಾಂಕ್|ബാങ്ക്|बँक|ব্যাঙ্ক|બેંક|ਬੈਂਕ|ବ୍ୟାଙ୍କ)/i],
    ['land_papers', /(land|passbook|pattadar|patta|dharani|bhu bharati|khatauni|khasra|zameen|jamin|bhoomi|जमीन|ज़मीन|भूमि|భూమి|పట్టా|நில|ಭೂ|ഭൂമി|जमिन|জমি|જમીન|ਜ਼ਮੀਨ|ଜମି)/i],
    ['job_card', /(job card|nrega|mgnrega|जॉब कार्ड|मनरेगा|జాబ్ కార్డు|ఉపాధి|வேலை அட்டை|ಜಾಬ್ ಕಾರ್ಡ್|തൊഴിലുറപ്പ്|জব কার্ড|જોબ કાર્ડ|ਜੌਬ ਕਾਰਡ|ଜବ୍ କାର୍ଡ)/i],
    ['e_shram', /(e-shram|eshram|shram|ई-श्रम|ई श्रम|ఈ-శ్రమ్|శ్రమ్|இ-ஷ்ரம்|ಇ-ಶ್ರಮ್|ഇ-ശ്രം|ই-শ্রম|ઈ-શ્રમ|ਈ-ਸ਼੍ਰਮ|ଇ-ଶ୍ରମ)/i],
    ['ayushman', /(ayushman|aarogyasri|health card|health|pmjay|आयुष्मान|ఆయుష్మాన్|ఆరోగ్యశ్రీ|ஆயுஷ்மான்|ಆಯುಷ್ಮಾನ್|ആയുഷ്മാൻ|আয়ুষ্মান|આયુષ્માન|ਆਯੁਸ਼ਮਾਨ|ଆୟୁଷ୍ମାନ)/i],
    ['lpg', /(lpg|gas|cylinder|ujjwala|गैस|एलपीजी|గ్యాస్|எரிவாயு|ಗ್ಯಾಸ್|ഗ്യാസ്|गॅस|গ্যাস|ગેસ|ਗੈਸ|ଗ୍ୟାସ୍)/i],
  ];

  for (const [key, regex] of rules) {
    if (regex.test(text)) {
      if (
        key === 'land_papers' &&
        /bank\s+passbook/i.test(lower) &&
        !/(land|patta|dharani|zameen|bhoomi|భూమి|जमीन)/i.test(text)
      ) {
        continue;
      }
      if (!found.includes(key)) found.push(key);
    }
  }

  return found.length > 0 ? found : null;
}

export function parseTriState(text: string): TriState | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'disabilityUdid');
  if (dialectHits.length > 0) {
    const val = dialectHits[0].canonicalValue as TriState;
    if (val === 'yes' || val === 'no' || val === 'unknown') {
      incrementDialectUsage([dialectHits[0].id]);
      return val;
    }
  }

  const c = isConfirmationIntent(text);
  if (c === 'yes') return 'yes';
  if (c === 'no') return 'no';
  return null;
}

export function parseCategory(text: string): CategoryOption | null {
  if (isUnknownIntent(text)) return 'unknown';

  // 1. Check Learned Dialect Memory first
  const dialectHits = matchDialectMemory(text, 'category');
  if (dialectHits.length > 0) {
    const val = dialectHits[0].canonicalValue as CategoryOption;
    if (
      val === 'sc' ||
      val === 'st' ||
      val === 'obc' ||
      val === 'minority' ||
      val === 'general' ||
      val === 'prefer_not_to_say' ||
      val === 'unknown'
    ) {
      incrementDialectUsage([dialectHits[0].id]);
      return val;
    }
  }

  const lower = text.toLowerCase();

  if (
    /\b(prefer not|skip|no comment|don't want to say|dont want to say|private|nahi batana|cheppanu)\b/i.test(lower) ||
    /(बताना नहीं|చెప్పడానికి ఇష్టపడ|சொல்ல விரும்பவில்லை|ಹೇಳಲು ಇಷ್ಟಪಡುವುದಿಲ್ಲ|सांगायचे नाही|বলতে চাই না)/.test(text)
  ) {
    return 'prefer_not_to_say';
  }
  if (/\b(sc|scheduled caste|dalit)\b/i.test(lower) || /(अनुसूचित जाति|एससी|ఎస్సీ)/.test(text)) {
    return 'sc';
  }
  if (/\b(st|scheduled tribe|tribal|adivasi)\b/i.test(lower) || /(अनुसूचित जनजाति|एसटी|ఎస్టీ|గిరిజన)/.test(text)) {
    return 'st';
  }
  if (/\b(obc|bc|backward|other backward)\b/i.test(lower) || /(ओबीसी|पिछड़ा|ఓబీసీ|బీసీ)/.test(text)) {
    return 'obc';
  }
  if (
    /\b(minority|muslim|christian|sikh|buddhist|jain|parsi)\b/i.test(lower) ||
    /(अल्पसंख्यक|మైనారిటీ|சிறுபான்மை|ಅಲ್ಪಸಂಖ್ಯಾತ|ന്യൂനപക്ഷം|अल्पसंख्याक|সংখ্যালঘু|લઘુમતી|ਘੱਟਗਿਣਤੀ|ସଂଖ୍ୟାଲଘୁ)/.test(text)
  ) {
    return 'minority';
  }
  if (
    /\b(general|oc|open|unreserved|samanya)\b/i.test(lower) ||
    /(सामान्य|जनरल|జనరల్|பொது|ಸಾಮಾನ್ಯ|ജനറൽ|सर्वसाधारण|সাধারণ|સામાન્ય|ਜਨਰਲ|ସାଧାରଣ)/.test(text)
  ) {
    return 'general';
  }
  return null;
}

const INDIC_DIGIT_SETS = [
  '०१२३४५६७८९', // Devanagari
  '౦౧౨౩౪౫౬౭౮౯', // Telugu
  '௦௧௨௩௪௫௬௭௮௯', // Tamil
  '೦೧೨೩೪೫೬೭೮೯', // Kannada
  '൦൧൨൩൪൫൬൭൮൯', // Malayalam
  '০১২৩৪৫৬৭৮৯', // Bengali
  '૦૧૨૩૪૫૬૭૮૯', // Gujarati
  '੦੧੨੩੪੫੬੭੮੯', // Gurmukhi
  '୦୧୨୩୪୫୬୭୮୯', // Odia
];

function normalizeIndicDigits(input: string): string {
  let out = '';
  for (const ch of input) {
    let mapped: string | null = null;
    for (const set of INDIC_DIGIT_SETS) {
      const idx = set.indexOf(ch);
      if (idx >= 0) {
        mapped = String(idx);
        break;
      }
    }
    out += mapped ?? ch;
  }
  return out;
}

function capitalizeWords(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
