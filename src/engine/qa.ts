import { DOCUMENT_LABELS, pickLocale } from '../data/i18n';
import { SCHEMES_CATALOGUE } from '../data/schemesCatalogue';
import { FsmStep, SchemeDefinition, SupportedLanguage } from '../types/welfare';

export interface MidCallQaResult {
  answer: string;
  matchedSchemeIds: string[];
  intent: 'faq' | 'scheme_rag' | 'general_fallback';
}

const QUESTION_WORD_RE =
  /\b(what|why|how|when|where|who|which|will i|do i|can i|could i|is this|is it|are you|does it|does|how much|tell me about|explain|kya|kyun|kyon|kitna|kitne|kitni|kaise|kaun|kab|kahan|batao|bataiye|enti|enduku|entha|ela|evaru|eppudu|ekkada|cheppandi|cheppu)\b/i;

const INDIC_QUESTION_WORD_RE =
  /(^|[\s,?.!।॥;:'"()\-])(?:क्या|क्यों|कितना|कितने|कितनी|कैसे|कौन|कब|कहाँ|बताओ|बताइए|ఏంటి|ఎందుకు|ఎంత|ఎలా|ఎవరు|ఎప్పుడు|ఎక్కడ|చెప్పండి|என்ன|ஏன்|எவ்வளவு|ಏನು|ಯಾಕೆ|എന്ത്|എന്തുകൊണ്ട്|काय|का|কি|কেন|શું|કેમ|ਕੀ|ਕਿਉਂ|କଣ|କାହିଁକି)(?=$|[\s,?.!।॥;:'"()\-])/u;

const SCHEME_INQUIRY_KEYWORDS: Array<{ id: string; aliases: RegExp }> = [
  { id: 'ignoaps', aliases: /\b(ignoaps|old[\s-]?age pension|vriddha pension|vridha pension|nsap|vridhavastha|vrudhapya)\b/i },
  { id: 'pm-kisan', aliases: /\b(pm[\s-]?kisan|pmkisan|kisan samman|samman nidhi)\b/i },
  { id: 'pmfby', aliases: /\b(pmfby|fasal bima|crop insurance)\b/i },
  { id: 'pm-jay', aliases: /\b(pm[\s-]?jay|pmjay|ayushman bharat|ayushman card)\b/i },
  { id: 'pm-jay-70-plus', aliases: /\b(vaya vandana|70\s*\+|ayushman 70)\b/i },
  { id: 'nfsa-ration', aliases: /\b(nfsa|ration card|food security|antodaya|aay)\b/i },
  { id: 'pmay-g', aliases: /\b(pmay[\s-]?g|pmay|awas yojana|housing scheme|pucca house)\b/i },
  { id: 'pmuy-ujjwala', aliases: /\b(ujjwala|pmuy|lpg gas|free gas cylinder)\b/i },
  { id: 'mgnrega', aliases: /\b(mgnrega|nrega|100 days work|job card)\b/i },
  { id: 'pm-svanidhi', aliases: /\b(svanidhi|street vendor loan|vendor loan)\b/i },
  { id: 'pm-vishwakarma', aliases: /\b(vishwakarma|artisan loan|karigar scheme)\b/i },
  { id: 'pmmy-mudra', aliases: /\b(mudra|pmmy|shishu loan|kishore loan)\b/i },
  { id: 'sukanya-samriddhi', aliases: /\b(sukanya|samriddhi|girl child savings)\b/i },
  { id: 'pmjdy', aliases: /\b(pmjdy|jan dhan|zero balance account)\b/i },
  { id: 'pmsby', aliases: /\b(pmsby|suraksha bima|accident insurance)\b/i },
  { id: 'pmjjby', aliases: /\b(pmjjby|jeevan jyoti|life insurance)\b/i },
  { id: 'apy', aliases: /\b(atal pension|apy)\b/i },
  { id: 'tg-rythu-bharosa', aliases: /\b(rythu bharosa|rythu bandhu|raithu bharosa)\b/i },
  { id: 'tg-aasara-cheyutha', aliases: /\b(aasara|cheyutha|telangana pension)\b/i },
  { id: 'tg-aarogyasri', aliases: /\b(aarogyasri|rajiv aarogyasri|arogyasri)\b/i },
  { id: 'tg-gruha-jyothi', aliases: /\b(gruha jyothi|200 units|free electricity)\b/i },
  { id: 'tg-indiramma-indlu', aliases: /\b(indiramma|indlu|telangana house)\b/i },
  { id: 'tg-kalyana-lakshmi', aliases: /\b(kalyana lakshmi|shaadi mubarak|shadi mubarak)\b/i },
  { id: 'tg-mahalakshmi', aliases: /\b(mahalakshmi|500 gas|free bus)\b/i },
  { id: 'tg-rythu-bima', aliases: /\b(rythu bima|farmer life insurance)\b/i },
  { id: 'ignwps', aliases: /\b(widow pension|ignwps|vidhwa pension)\b/i },
  { id: 'igndps', aliases: /\b(disability pension|igndps|divyang pension)\b/i },
  { id: 'kcc', aliases: /\b(kcc|kisan credit card)\b/i },
];

/**
 * Detects whether a caller's utterance is an open mid-call question rather than
 * an answer to the current FSM prompt.
 */
export function isMidCallQuestion(
  text: string,
  activeStep: FsmStep,
  awaitingConfirmation: boolean,
): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 3) return false;

  // Never treat "I don't know" or pure confirmations/denials as open Q&A
  if (
    /^(yes|no|yeah|nope|ok|okay|haan|nahi|avunu|kadu|kaadu|don't know|dont know|pata nahi|teliyadu)[.!?]*$/i.test(
      trimmed,
    )
  ) {
    return false;
  }

  const hasQuestionMark = trimmed.includes('?');
  const hasQuestionWord = QUESTION_WORD_RE.test(trimmed) || INDIC_QUESTION_WORD_RE.test(trimmed);

  // Explicit question punctuation with real words
  if (hasQuestionMark && trimmed.replace(/[^a-z0-9\u0900-\u0D7F]/gi, '').length >= 4) {
    return true;
  }

  // Question words like "what / why / how / kitna / entha / enduku / will I lose"
  if (hasQuestionWord) {
    // Avoid false positive on statements like "how come" not being a question or "no idea"
    if (/\b(i don't know|i dont know|no idea|not sure|pata nahi|teliyadu)\b/i.test(trimmed)) {
      return false;
    }
    return true;
  }

  // Scheme name mentioned outside Q6_DOCUMENTS alongside an inquiry cue ("give", "benefit", "money", "lose", "details")
  const mentionsScheme = SCHEME_INQUIRY_KEYWORDS.some((entry) => entry.aliases.test(trimmed));
  if (mentionsScheme && !awaitingConfirmation && activeStep !== 'Q6_DOCUMENTS') {
    if (
      /\b(money|amount|benefit|give|gives|lose|cancel|eligible|eligibility|details|about|papers|documents|rules|deadline|paisa|rupees|dabbulu|labh|vivaralu)\b/i.test(
        trimmed,
      )
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Scores and finds the best matching active schemes from the 85-scheme catalogue.
 */
export function findRelevantActiveSchemes(query: string, limit = 3): SchemeDefinition[] {
  const activeSchemes = SCHEMES_CATALOGUE.filter((s) => !s.closed);
  const lower = query.toLowerCase();
  const queryTokens = lower
    .split(/[^a-z0-9\u0900-\u0D7F]+/)
    .filter((tok) => tok.length >= 3 && !STOPWORDS.has(tok));

  const scored: Array<{ scheme: SchemeDefinition; score: number }> = [];

  for (const scheme of activeSchemes) {
    let score = 0;

    // 1. Direct alias / ID match (highest precision)
    const aliasEntry = SCHEME_INQUIRY_KEYWORDS.find((e) => e.id === scheme.id);
    if (aliasEntry && aliasEntry.aliases.test(lower)) {
      score += 20;
    }

    const nameLower = scheme.name.toLowerCase();
    const localEn = scheme.localName.en.toLowerCase();
    const summaryEn = scheme.summary.en.toLowerCase();
    const categoryLower = scheme.category.toLowerCase();
    const localHi = scheme.localName.hi.toLowerCase();
    const localTe = scheme.localName.te.toLowerCase();

    if (lower.includes(scheme.id.replace(/-/g, ' ')) || lower.includes(scheme.id)) {
      score += 18;
    }

    for (const tok of queryTokens) {
      if (nameLower.includes(tok) || localEn.includes(tok) || localHi.includes(tok) || localTe.includes(tok)) {
        score += 5;
      } else if (summaryEn.includes(tok) || categoryLower.includes(tok)) {
        score += 2;
      }
    }

    if (score >= 5) {
      scored.push({ scheme, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.scheme);
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'you', 'will', 'how', 'much', 'what', 'why', 'who', 'when',
  'where', 'does', 'can', 'give', 'gives', 'get', 'apply', 'scheme', 'schemes', 'yojana',
  'my', 'your', 'this', 'that', 'with', 'from', 'have', 'need', 'tell', 'about', 'money',
  'kya', 'kyun', 'kitna', 'kaise', 'hai', 'hain', 'mera', 'meri', 'enti', 'enduku', 'entha',
  'ela', 'naaku', 'nenu', 'undi', 'undhi',
]);

/**
 * Deterministic zero-key grounded Q&A over JanSahayak FAQs + the 85-scheme catalogue.
 */
export function answerMidCallQuestionDeterministic(
  question: string,
  lang: SupportedLanguage,
): MidCallQaResult {
  const lower = question.toLowerCase();

  // 1. High-priority Civic FAQ: Will applying for a scheme cancel my ration card?
  if (
    /(ration|రేషన్|राशन)/i.test(question) &&
    /(lose|cancel|remove|stop|affect|band|cut|pothunda|potunda|khatam|hata|both|also|alongside)/i.test(lower)
  ) {
    const answer = pickLocale(
      {
        en: 'No, applying for PM-KISAN or other welfare schemes will not cancel your ration card. Eligible families can hold their NFSA ration card alongside PM-KISAN and pension schemes, and your verified village agent will check exact rules at home.',
        hi: 'नहीं, पीएम-किसान या अन्य योजनाओं के लिए आवेदन करने से आपका राशन कार्ड बंद नहीं होगा। पात्र परिवार राशन कार्ड के साथ पीएम-किसान और पेंशन का लाभ ले सकते हैं, और आपका ग्राम एजेंट घर पर सभी नियम जांच लेगा।',
        te: 'లేదు, పీఎం-కిసాన్ లేదా ఇతర పథకాలకు దరఖాస్తు చేస్తే మీ రేషన్ కార్డు రద్దు కాదు. అర్హత ఉన్న కుటుంబాలు రేషన్ కార్డుతో పాటు పీఎం-కిసాన్ మరియు పెన్షన్ పొందవచ్చు, మీ గ్రామ ఏజెంట్ ఇంటి వద్ద వివరంగా తనిఖీ చేస్తారు.',
      },
      lang,
    );
    return { answer, matchedSchemeIds: ['nfsa-ration', 'pm-kisan'], intent: 'faq' };
  }

  // 2. FAQ: Why do you need my village / district / location?
  if (
    /(village|location|district|address|state|gaon|vooru|gramam|ఊరు|గ్రామం|गाँव|गांव|पता)/i.test(question) &&
    /(why|need|ask|asking|kyun|kyon|enduku|enti|क्यों|ఎందుకు)/i.test(question)
  ) {
    const answer = pickLocale(
      {
        en: 'We ask for your village and state only to unlock state-specific schemes like Telangana welfare programs and to assign the nearest verified local CSC agent, Postman, or Bank Mitra for your home visit.',
        hi: 'हम आपका गाँव और राज्य केवल इसलिए पूछते हैं ताकि आपके राज्य की विशेष योजनाएँ मिल सकें और आपके सबसे नजदीकी सत्यापित ग्राम एजेंट या डाकिया को घर भेज सकें।',
        te: 'మీ రాష్ట్ర పథకాలను గుర్తించడానికి మరియు మీకు అత్యంత సమీపంలోని ధృవీకరించబడిన గ్రామ ఏజెంట్ లేదా పోస్ట్‌మ్యాన్‌ను ఇంటికి పంపడానికి మాత్రమే మీ గ్రామం పేరు అడుగుతున్నాము.',
      },
      lang,
    );
    return { answer, matchedSchemeIds: [], intent: 'faq' };
  }

  // 3. FAQ: Privacy / Aadhaar / OTP / Bank safety
  if (
    /(aadhaar|aadhar|otp|bank|password|scam|fraud|safe|privacy|आधार|बैंक|ఆధార్|బ్యాంకు)/i.test(question) &&
    /(why|ask|safe|need|share|give|take|secure|kyun|enduku|kya|क्या|क्यों|ఎందుకు)/i.test(question)
  ) {
    const answer = pickLocale(
      {
        en: 'For your protection, JanSahayak Voice never asks for your Aadhaar number, OTP, or bank account details over the phone. You only show your documents in person to your verified village agent at your home.',
        hi: 'आपकी सुरक्षा के लिए जनसहायक वॉयस फोन पर कभी भी आधार नंबर, ओटीपी या बैंक खाता विवरण नहीं पूछता। आप कागज़ात केवल घर आने वाले सत्यापित ग्राम एजेंट को ही दिखाएँ।',
        te: 'మీ భద్రత కోసం జనసహాయక్ వాయిస్ ఫోన్‌లో ఎప్పుడూ ఆధార్ నంబర్, ఓటీపీ లేదా బ్యాంకు వివరాలు అడగదు. ఇంటికి వచ్చే ధృవీకరించబడిన గ్రామ ఏజెంట్‌కు మాత్రమే నేరుగా చూపించాలి.',
      },
      lang,
    );
    return { answer, matchedSchemeIds: [], intent: 'faq' };
  }

  // 4. FAQ: Free service / fees / charges
  if (/(free|cost|charge|fee|fees|paise|paisa|money to pay|dabbulu|uchitam|मुफ्त|पैसे|ఉచితం|డబ్బులు)/i.test(question) &&
      !SCHEME_INQUIRY_KEYWORDS.some((e) => e.aliases.test(lower))) {
    const answer = pickLocale(
      {
        en: 'Yes, JanSahayak Voice is completely free — there is no fee for this call, no app to install, and no reading or typing needed.',
        hi: 'हाँ, जनसहायक वॉयस पूरी तरह से निःशुल्क है — इस कॉल का कोई शुल्क नहीं है और किसी ऐप या टाइपिंग की ज़रूरत नहीं है।',
        te: 'అవును, జనసహాయక్ వాయిస్ పూర్తిగా ఉచితం — ఈ కాల్‌కు ఎలాంటి రుసుము లేదు మరియు యాప్ లేదా టైపింగ్ అవసరం లేదు.',
      },
      lang,
    );
    return { answer, matchedSchemeIds: [], intent: 'faq' };
  }

  // 5. FAQ: Who visits / how does the local agent visit work?
  if (/(who will visit|village agent|home visit|postman|csc|vle|bank mitra|agent come|kaise aayega|evaru vastharu|एजेंट|ఏజెంట్)/i.test(question)) {
    const answer = pickLocale(
      {
        en: 'Your nearest verified local village agent — a CSC VLE, India Post Postman, or Bank Mitra — will visit your home on the day you choose, repeat your case number for safety, verify your papers, and handle biometrics and form filing.',
        hi: 'आपके सबसे नज़दीकी सत्यापित ग्राम एजेंट — सीएससी वीएलई, डाकिया या बैंक मित्र — आपके चुने दिन घर आएँगे, सुरक्षा के लिए आपका केस नंबर दोहराएँगे, और कागज़ात व फॉर्म भरने में मदद करेंगे।',
        te: 'మీకు సమీపంలోని ధృవీకరించబడిన గ్రామ ఏజెంట్ — సీఎస్సీ వీఎల్ఈ, పోస్ట్‌మ్యాన్ లేదా బ్యాంక్ మిత్ర — మీరు ఎంచుకున్న రోజున ఇంటికి వచ్చి మీ కేసు నంబర్ చెప్పి, పత్రాలు తనిఖీ చేసి దరఖాస్తు పూర్తి చేస్తారు.',
      },
      lang,
    );
    return { answer, matchedSchemeIds: [], intent: 'faq' };
  }

  // 6. Grounded RAG lookup over the 85 active schemes in SCHEMES_CATALOGUE
  const matched = findRelevantActiveSchemes(question, 2);
  if (matched.length > 0) {
    const top = matched[0];
    const papersText = top.requiredPapers
      .map((doc) => pickLocale(DOCUMENT_LABELS[doc], lang))
      .join(', ');
    const deadlineText = top.deadlineNote ? ` ${pickLocale(top.deadlineNote, lang)}` : '';
    const summaryText = pickLocale(top.summary, lang);
    const schemeTitle = pickLocale(top.localName, lang);

    const answer =
      lang === 'hi'
        ? `${schemeTitle}: ${summaryText} इसके लिए मुख्य कागज़ ${papersText} लगते हैं।${deadlineText} आपका ग्राम एजेंट घर पर आपकी पात्रता की पुष्टि करेगा।`
        : lang === 'te'
          ? `${schemeTitle}: ${summaryText} దీనికి కావాల్సిన ముఖ్య పత్రాలు: ${papersText}.${deadlineText} మీ గ్రామ ఏజెంట్ ఇంటి వద్ద ఖచ్చితమైన అర్హతను తనిఖీ చేస్తారు.`
          : `${schemeTitle}: ${summaryText} Typical papers checked at home: ${papersText}.${deadlineText} Your verified village agent will confirm exact eligibility and benefit amounts during your home visit.`;

    return {
      answer,
      matchedSchemeIds: matched.map((s) => s.id),
      intent: 'scheme_rag',
    };
  }

  // 7. FAQ: Why income / category / disability / age is asked
  if (/(why|kyun|enduku|क्यों|ఎందుకు)/i.test(question)) {
    const answer = pickLocale(
      {
        en: 'We only ask 8 simple questions — never exact rupee income or private ID numbers — so we can filter 85 active Central and Telangana schemes and match every benefit you are likely eligible for.',
        hi: 'हम केवल 8 आसान सवाल पूछते हैं — कभी भी सटीक आय या निजी नंबर नहीं — ताकि 85 सक्रिय केंद्र और तेलंगाना योजनाओं में से आपके लिए सही योजनाएँ चुन सकें।',
        te: '85 కేంద్ర మరియు తెలంగాణ పథకాలలో మీకు అర్హత ఉన్న పథకాలను గుర్తించడానికి మాత్రమే ఈ 8 సులభమైన వివరాలు అడుగుతున్నాము — ఖచ్చితమైన ఆదాయం లేదా రహస్య నంబర్లు ఎప్పుడూ అడగము.',
      },
      lang,
    );
    return { answer, matchedSchemeIds: [], intent: 'faq' };
  }

  // 8. Grounded General Fallback
  const fallback = pickLocale(
    {
      en: 'JanSahayak Voice is a free welfare mediator that checks 85 active Central and Telangana schemes in one call and sends a verified village agent to your home to handle papers and filing safely.',
      hi: 'जनसहायक वॉयस एक निःशुल्क सेवा है जो एक ही कॉल में 85 सक्रिय योजनाओं की जांच करती है और कागज़ात व आवेदन के लिए सत्यापित ग्राम एजेंट को आपके घर भेजती है।',
      te: 'జనసహాయక్ వాయిస్ ఒక ఉచిత సహాయ సేవ — ఒకే కాల్‌లో 85 ప్రభుత్వ పథకాలను తనిఖీ చేసి, దరఖాస్తు కోసం ధృవీకరించబడిన గ్రామ ఏజెంట్‌ను మీ ఇంటికి పంపుతుంది.',
    },
    lang,
  );
  return { answer: fallback, matchedSchemeIds: [], intent: 'general_fallback' };
}

/**
 * Builds a concise grounded catalogue snippet for optional Gemini Q&A calls so
 * Gemini stays 100% grounded in the 85-scheme catalogue with zero hallucinations.
 */
export function buildGroundedQaContext(question: string): string {
  const matched = findRelevantActiveSchemes(question, 3);
  if (matched.length === 0) {
    return 'Catalogue scope: 85 active Central + Telangana welfare schemes (PMGDISHA closed March 2024 and is excluded). Free mediator service; never asks for Aadhaar number, OTP, or bank details on phone; verified local CSC VLE / Postman / Bank Mitra visits home to verify papers & file.';
  }
  const snippets = matched.map((s) => {
    const docs = s.requiredPapers.join(', ');
    const deadline = s.deadlineNote ? ` | Deadline: ${s.deadlineNote.en}` : '';
    return `- ${s.name} (${s.level}, ${s.category}): ${s.summary.en} | Papers: ${docs}${deadline}`;
  });
  return `Grounded catalogue facts:\n${snippets.join('\n')}\nHard rules: Free mediator only, never claim pre-approval (say "likely, verified at home"), never ask for Aadhaar/OTP/bank details on phone, applying for welfare schemes does not cancel an eligible ration card.`;
}

/**
 * Formats a warm, natural resume bridge that returns seamlessly to the paused FSM step.
 */
export function formatResumeBridge(
  pausedPrompt: string,
  lang: SupportedLanguage,
): string {
  if (!pausedPrompt) return '';
  if (lang === 'hi') {
    return `अब आपके विवरण पर वापस आते हैं — ${pausedPrompt}`;
  }
  if (lang === 'te') {
    return `ఇప్పుడు మీ వివరాలకు తిరిగి వద్దాం — ${pausedPrompt}`;
  }
  return `Now coming back to your details — ${pausedPrompt}`;
}
