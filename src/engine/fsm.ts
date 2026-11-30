import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  formatDecidedWorkClosing,
  formatPapersSummarySpeech,
  formatPostVisitVoiceUpdate,
  formatReadBackConfirmation,
  formatSchemeLikelyLine,
  formatVisitConfirmationPrompt,
  GENDER_LABELS,
  INCOME_LABELS,
  OCCUPATION_LABELS,
  pickLocale,
  PROMPTS,
  TRISTATE_LABELS,
} from '../data/i18n';
import { findNearestVillageAgent } from '../data/villageAgents';
import { inferCallSentiment } from './analytics';
import {
  CallState,
  CitizenFacts,
  DocumentKey,
  EscalationReason,
  EscalationTicket,
  FsmStep,
  GroundingSource,
  HandoffCase,
  LocalizedText,
  SupportedLanguage,
  TranscriptEntry,
} from '../types/welfare';
import {
  buildUnifiedPapersChecklist,
  collectSchemeDeadlines,
  deriveAgeBand,
  evaluateSchemes,
} from './matcher';
import {
  detectLanguageFromUtterance,
  isClosedSchemeQuery,
  isConfirmationIntent,
  isDistressSignal,
  isHumanEscalationRequest,
  isLikelyGibberishInput,
  isNoisyInput,
  isRepeatRequest,
  isScopeDriftOrPromptInjection,
  parseAge,
  parseCategory,
  parseDocuments,
  parseGender,
  parseIncomeBand,
  parseLocation,
  parseOccupation,
  parseTriState,
  ParsedLocation,
} from './nlu';
import { MlUnderstandingResult } from './geminiOptional';
import { redactSensitivePii } from './pii';
import {
  extractExplicitTeachingPair,
  fsmStepToDialectSlot,
  isLearnableSlangPhrase,
  matchDialectMemory,
  saveDialectMapping,
} from './dialectMemory';
import {
  answerMidCallQuestionDeterministic,
  formatResumeBridge,
  isMidCallQuestion,
} from './qa';

export interface LearnedPhraseNotice {
  phrase: string;
  slot: string;
  canonicalValue: string;
  language: SupportedLanguage;
}

export interface TurnResult {
  nextState: CallState;
  agentUtterance: string;
  detectedLanguage: SupportedLanguage;
  languageSwitched: boolean;
  piiRedacted: boolean;
  answeredMidCallQuestion?: boolean;
  learnedPhrase?: LearnedPhraseNotice;
  createdCase?: HandoffCase;
  createdEscalation?: EscalationTicket;
}

const CORE_QUESTION_SEQUENCE: FsmStep[] = [
  'Q1_AGE',
  'Q2_GENDER',
  'Q3_LOCATION',
  'Q4_OCCUPATION',
  'Q5_INCOME',
  'Q6_DOCUMENTS',
  'Q7_DISABILITY',
  'Q8_CATEGORY',
];

export type ConversationalBlockId = 'identity_location' | 'work_economy' | 'papers_eligibility';

export const CONVERSATIONAL_BLOCKS: Record<ConversationalBlockId, FsmStep[]> = {
  identity_location: ['Q1_AGE', 'Q2_GENDER', 'Q3_LOCATION'],
  work_economy: ['Q4_OCCUPATION', 'Q5_INCOME'],
  papers_eligibility: ['Q6_DOCUMENTS', 'Q7_DISABILITY', 'Q8_CATEGORY'],
};

export interface ExtractedBlockFact {
  step: FsmStep;
  parsedValue: unknown;
  fieldLabel: LocalizedText;
  spokenSummary: LocalizedText;
}

export interface SentenceStreamEmitter {
  push: (delta: string) => void;
  flush: () => string[];
  getEmittedSentences: () => string[];
}

/**
 * Splits a multi-sentence agent response into crisp speakable sentences across English & Indic scripts
 * so TTS begins speaking Sentence #1 immediately while subsequent sentences stream/prefetch.
 */
export function splitIntoSpeechSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '।') {
      const nextCh = normalized[i + 1];
      const prevSlice = normalized.slice(Math.max(0, i - 4), i + 1);
      // Avoid splitting on decimals (e.g. "1.5") or common abbreviations (e.g. "Rs.", "Dr.", "Mr.")
      const isDecimal = ch === '.' && /\d/.test(normalized[i - 1] ?? '') && /\d/.test(nextCh ?? '');
      const isAbbrev = ch === '.' && /\b(?:Rs|Dr|Mr|Ms|Mrs|St|No)\.$/i.test(prevSlice);

      if (!isDecimal && !isAbbrev && (!nextCh || /\s/.test(nextCh))) {
        const chunk = normalized.slice(start, i + 1).trim();
        if (chunk) sentences.push(chunk);
        start = i + 1;
      }
    }
  }

  const tail = normalized.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

/**
 * Incremental sentence stream processor.
 * Accepts streaming token deltas from AI generation and invokes `onSentence` the instant
 * each complete sentence finishes so TTS synthesis begins before full response completion.
 */
export function createSentenceStreamEmitter(
  onSentence: (sentence: string, index: number) => void,
): SentenceStreamEmitter {
  let buffer = '';
  const emitted: string[] = [];

  const drainReadySentences = () => {
    while (true) {
      // Find earliest sentence boundary followed by whitespace or newline
      const match = buffer.match(/^(.*?[.!?।])(?:\s+|\n|$)/);
      if (!match) break;

      const candidate = match[1].trim();
      const consumedLen = match[0].length;
      const endsAtBufferEnd = consumedLen === buffer.length;

      // Guard against splitting mid-abbreviation or decimal at the tail of an incomplete delta
      if (/\b(?:Rs|Dr|Mr|Ms|Mrs|St|No)\.$/i.test(candidate)) break;
      if (/\d\.$/.test(candidate) && endsAtBufferEnd) break;
      if (candidate.length < 3) break;

      buffer = buffer.slice(consumedLen);
      emitted.push(candidate);
      onSentence(candidate, emitted.length - 1);
    }
  };

  return {
    push: (delta: string) => {
      if (!delta) return;
      buffer += delta;
      drainReadySentences();
    },
    flush: () => {
      drainReadySentences();
      const tail = buffer.trim();
      if (tail) {
        buffer = '';
        emitted.push(tail);
        onSentence(tail, emitted.length - 1);
      }
      return [...emitted];
    },
    getEmittedSentences: () => [...emitted],
  };
}

/**
 * Streams a complete FSM utterance sentence-by-sentence into the provided TTS sink.
 */
export function streamAgentResponse(
  utterance: string,
  onSentence: (sentence: string, index: number) => void,
): string[] {
  const sentences = splitIntoSpeechSentences(utterance);
  sentences.forEach((sentence, idx) => onSentence(sentence, idx));
  return sentences;
}

function isStepAnswered(facts: CitizenFacts, step: FsmStep): boolean {
  switch (step) {
    case 'Q1_AGE':
      return facts.age !== null;
    case 'Q2_GENDER':
      return facts.gender !== null;
    case 'Q3_LOCATION':
      return facts.locationRaw !== null;
    case 'Q4_OCCUPATION':
      return facts.occupation !== null;
    case 'Q5_INCOME':
      return facts.incomeBand !== null;
    case 'Q6_DOCUMENTS':
      return facts.documents !== null;
    case 'Q7_DISABILITY':
      return facts.disabilityUdid !== null;
    case 'Q8_CATEGORY':
      return facts.category !== null;
    default:
      return false;
  }
}

function findNextUnansweredCoreStep(facts: CitizenFacts, afterStep?: FsmStep): FsmStep | null {
  const startIdx = afterStep ? CORE_QUESTION_SEQUENCE.indexOf(afterStep) + 1 : 0;
  for (let i = Math.max(0, startIdx); i < CORE_QUESTION_SEQUENCE.length; i++) {
    const step = CORE_QUESTION_SEQUENCE[i];
    if (!isStepAnswered(facts, step)) return step;
  }
  // Also scan earlier steps in case caller answered out of order
  for (let i = 0; i < Math.max(0, startIdx); i++) {
    const step = CORE_QUESTION_SEQUENCE[i];
    if (!isStepAnswered(facts, step)) return step;
  }
  return null;
}

/**
 * Generates a natural block-aware prompt when multiple questions in a conversational block
 * remain unanswered, or a crisp single direct question when only one remains.
 */
export function getBlockAwarePrompt(
  nextStep: FsmStep,
  facts: CitizenFacts,
  lang: SupportedLanguage,
): string {
  if (
    nextStep === 'Q1_AGE' &&
    !isStepAnswered(facts, 'Q2_GENDER') &&
    !isStepAnswered(facts, 'Q3_LOCATION')
  ) {
    return pickLocale(
      {
        en: 'How old are you? You can also share if you are a man or woman and your village.',
        hi: 'आपकी उम्र क्या है? आप साथ में यह भी बता सकते हैं कि आप पुरुष हैं या महिला और आपका गाँव कौन सा है।',
        te: 'మీ వయస్సు ఎంత? మీరు పురుషులా మహిళా మరియు మీ గ్రామం పేరు కూడా కలిపి చెప్పవచ్చు.',
      },
      lang,
    );
  }

  if (nextStep === 'Q2_GENDER' && !isStepAnswered(facts, 'Q3_LOCATION')) {
    return pickLocale(
      {
        en: 'Are you a man or a woman, and which village or town are you from?',
        hi: 'आप पुरुष हैं या महिला, और आपका गाँव या शहर कौन सा है?',
        te: 'మీరు పురుషులా మహిళా, మరియు మీ గ్రామం లేదా పట్టణం ఏది?',
      },
      lang,
    );
  }

  if (nextStep === 'Q4_OCCUPATION' && !isStepAnswered(facts, 'Q5_INCOME')) {
    return pickLocale(
      {
        en: 'What work do you do, and is your family income low, medium, or higher?',
        hi: 'आप क्या काम करते हैं, और आपके परिवार की आय कम, मध्यम या अधिक है?',
        te: 'మీరు ఏ పని చేస్తారు, మరియు మీ కుటుంబ ఆదాయం తక్కువ, మధ్యస్థం లేదా ఎక్కువగా ఉందా?',
      },
      lang,
    );
  }

  if (
    nextStep === 'Q6_DOCUMENTS' &&
    !isStepAnswered(facts, 'Q7_DISABILITY') &&
    !isStepAnswered(facts, 'Q8_CATEGORY')
  ) {
    return pickLocale(
      {
        en: 'Which papers do you already have — like Aadhaar, ration card, bank passbook, or land papers — do you have a disability certificate, and what is your category?',
        hi: 'आपके पास कौन से कागज़ हैं — जैसे आधार, राशन कार्ड, बैंक पासबुक या ज़मीन के कागज़ — क्या दिव्यांगता प्रमाण पत्र है, और आपका वर्ग क्या है?',
        te: 'మీ దగ్గర ఆధార్, రేషన్ కార్డు, బ్యాంకు ఖాతా లేదా భూమి పత్రాలు ఏమున్నాయి, దివ్యాంగుల పత్రం ఉందా, మరియు మీ వర్గం ఏమిటి?',
      },
      lang,
    );
  }

  if (nextStep === 'Q7_DISABILITY' && !isStepAnswered(facts, 'Q8_CATEGORY')) {
    return pickLocale(
      {
        en: 'Do you have a disability certificate, and which category do you belong to — SC, ST, OBC, Minority, General, or prefer not to say?',
        hi: 'क्या आपके पास दिव्यांगता प्रमाण पत्र है, और आपका वर्ग क्या है — एससी, एसटी, ओबीसी, अल्पसंख्यक, सामान्य या नहीं बताना चाहते?',
        te: 'మీకు దివ్యాంగుల పత్రం ఉందా, మరియు మీ వర్గం ఏమిటి — ఎస్సీ, ఎస్టీ, ఓబీసీ, మైనారిటీ, జనరల్ లేదా చెప్పడానికి ఇష్టపడరా?',
      },
      lang,
    );
  }

  return getQuestionPrompt(nextStep, lang);
}

function formatDynamicCommitAck(lang: SupportedLanguage, summary: string): string {
  if (lang === 'hi') return `ठीक है — ${summary}।`;
  if (lang === 'te') return `సరే — ${summary}.`;
  return `Got it — ${summary}.`;
}

const OPPORTUNISTIC_PLACE_RE =
  /(gajwel|siddipet|bachupally|medchal|parkal|warangal|zaheerabad|sangareddy|nalgonda|telangana|andhra pradesh|maharashtra|karnataka|tamil nadu|uttar pradesh|bihar|madhya pradesh|rajasthan|gujarat|odisha|west bengal|kerala|punjab|haryana|jharkhand|chhattisgarh|assam|గజ్వేల్|సిద్దిపేట|వరంగల్|నల్గొండ|తెలంగాణ|गजवेल|वरंगल|तेलंगाना)/i;

const EXPLICIT_LOCATION_CLAUSE_RE =
  /\b(?:from|live in|living in|stay in|staying in|village|town)\s+([a-zA-Z][a-zA-Z\s,]{1,42}?)(?=\s+(?:with|and\s+(?:i|we|my|have|low|medium|high|farmer|worker|obc|sc|st|general|no\s+disab)|i\s+am|i'm|my\s+)|[.,;!?]|$)/i;

const EXPLICIT_DOC_SIGNAL_RE =
  /(aadhaar|aadhar|adhar|ration|white card|bpl card|bank|passbook|land|pattadar|patta|dharani|job card|nrega|mgnrega|e-shram|eshram|ayushman|aarogyasri|lpg|gas|cylinder|no documents|no papers|no card|आधार|राशन|बैंक|ज़मीन|जमीन|ఆధార్|రేషన్|బ్యాంకు|భూమి)/i;

const EXPLICIT_DISABILITY_SIGNAL_RE =
  /(disab|udid|handicap|divyang|viklang|दिव्यांग|विकलांग|अपाहिज|अपंग|దివ్యాంగ|అంగవైకల్యం|மாற்றுத்திறனாளி|அங்கவீன|ಅಂಗವಿಕಲ|ഭിന്നശേഷി|প্রতিবন্ধী|દિવ્યાંગ|ਅਪਾਹਜ|ଦିବ୍ୟାଙ୍ଗ)/i;

const EXPLICIT_AFFIRMATIVE_MARKER_RE =
  /\b(yes|yeah|yep|yup|sure|definitely|absolutely|certainly|correctly|of course|haan|haanji|hanji|bilkul|pakka|avunu|avunandi|aam|amaam|howdu|houdu|hoy|hya)\b/i;

const INDIC_AFFIRMATIVE_MARKER_RE = /(हाँ|हां|जी|बिल्कुल|అవును|ஆம்|ಹೌದು|അതെ|होय|হ্যাঁ|હા|ਹਾਂ|ହଁ)/;

function extractOpportunisticFact(step: FsmStep, sanitizedText: string): ExtractedBlockFact | null {
  switch (step) {
    case 'Q1_AGE': {
      const parsed = buildPendingConfirmationForStep('Q1_AGE', sanitizedText);
      if (!parsed || parsed.parsedValue === 'unknown') return null;
      return { step, ...parsed };
    }
    case 'Q2_GENDER': {
      const parsed = buildPendingConfirmationForStep('Q2_GENDER', sanitizedText);
      if (!parsed || parsed.parsedValue === 'unknown') return null;
      return { step, ...parsed };
    }
    case 'Q3_LOCATION': {
      if (matchDialectMemory(sanitizedText, 'location').length > 0) {
        const parsed = buildPendingConfirmationForStep('Q3_LOCATION', sanitizedText);
        if (parsed && parsed.parsedValue !== 'unknown') return { step, ...parsed };
      }
      if (OPPORTUNISTIC_PLACE_RE.test(sanitizedText)) {
        const placeMatch = sanitizedText.match(OPPORTUNISTIC_PLACE_RE);
        const clauseMatch = sanitizedText.match(EXPLICIT_LOCATION_CLAUSE_RE);
        const target = clauseMatch ? clauseMatch[1].trim() : placeMatch ? placeMatch[0] : sanitizedText;
        const parsed = buildPendingConfirmationForStep('Q3_LOCATION', target);
        if (!parsed || parsed.parsedValue === 'unknown') return null;
        return { step, ...parsed };
      }
      const clauseMatch = sanitizedText.match(EXPLICIT_LOCATION_CLAUSE_RE);
      if (clauseMatch && clauseMatch[1].trim().length >= 3) {
        const parsed = buildPendingConfirmationForStep('Q3_LOCATION', clauseMatch[1].trim());
        if (!parsed || parsed.parsedValue === 'unknown') return null;
        return { step, ...parsed };
      }
      return null;
    }
    case 'Q4_OCCUPATION': {
      const parsed = buildPendingConfirmationForStep('Q4_OCCUPATION', sanitizedText);
      if (!parsed || parsed.parsedValue === 'unknown') return null;
      return { step, ...parsed };
    }
    case 'Q5_INCOME': {
      const parsed = buildPendingConfirmationForStep('Q5_INCOME', sanitizedText);
      if (!parsed || parsed.parsedValue === 'unknown') return null;
      return { step, ...parsed };
    }
    case 'Q6_DOCUMENTS': {
      if (
        !EXPLICIT_DOC_SIGNAL_RE.test(sanitizedText) &&
        matchDialectMemory(sanitizedText, 'documents').length === 0
      ) {
        return null;
      }
      const parsed = buildPendingConfirmationForStep('Q6_DOCUMENTS', sanitizedText);
      if (!parsed || parsed.parsedValue === 'unknown') return null;
      return { step, ...parsed };
    }
    case 'Q7_DISABILITY': {
      const dialectDis = matchDialectMemory(sanitizedText, 'disabilityUdid');
      if (dialectDis.length > 0) {
        const parsed = buildPendingConfirmationForStep('Q7_DISABILITY', sanitizedText);
        if (parsed && parsed.parsedValue !== 'unknown') return { step, ...parsed };
      }
      if (!EXPLICIT_DISABILITY_SIGNAL_RE.test(sanitizedText)) return null;
      const lower = sanitizedText.toLowerCase();
      const hasNegation =
        /\b(no|not|without|don't have|dont have|none|nahi|nahin|ledu|ledhu|illai|illa|naahi)\s+(?:a\s+|any\s+)?(?:disab|udid|handicap|divyang|viklang)/i.test(
          lower,
        ) ||
        /(?:disab|udid|handicap|divyang|viklang)[^,.!?।॥]{0,24}\b(no|none|not|nahi|nahin|ledu|ledhu|illai|illa|naahi)\b/i.test(
          lower,
        ) ||
        /(?:कोई\s+|नहीं[,\s]+(?:कोई\s+)?)?(?:दिव्यांग|विकलांग|अपाहिज|अपंग|దివ్యాంగ|అంగవైకల్యం|மாற்றுத்திறனாளி|அங்கவீன|ಅಂಗವಿಕಲ|ഭിന്നശേഷി|প্রতিবন্ধী|દિવ્યાંગ|ਅਪਾਹਜ|ଦିବ୍ୟାଙ୍ଗ)[^,.!?।॥]{0,24}(?:नहीं|नही|ना|नाही|లేదు|కాదు|இல்லை|ಇಲ್ಲ|ഇല്ല|না|ના|ਨਹੀਂ|ନା)/u.test(
          sanitizedText,
        ) ||
        /(?:नहीं|नही|ना|नाही|లేదు|కాదు|இல்லை|ಇಲ್ಲ|ഇല്ല|না|ના|ਨਹੀਂ|ନା)[^,.!?।॥]{0,20}(?:दिव्यांग|विकलांग|अपाहिज|अपंग|దివ్యాంగ|అంగవైకల్యం|மாற்றுத்திறனாளி|அங்கவீன|ಅಂಗವಿಕಲ|ഭിന്നശേഷി|প্রতিবন্ধী|દિવ્યાંગ|ਅਪਾਹਜ|ଦିବ୍ୟାଙ୍ଗ)/u.test(
          sanitizedText,
        );
      const val = hasNegation ? 'no' : 'yes';
      return {
        step,
        parsedValue: val,
        fieldLabel: {
          en: 'Disability Certificate (UDID)',
          hi: 'दिव्यांगता प्रमाण पत्र (UDID)',
          te: 'దివ్యాంగుల పత్రం (UDID)',
        },
        spokenSummary: TRISTATE_LABELS[val],
      };
    }
    case 'Q8_CATEGORY': {
      const parsed = buildPendingConfirmationForStep('Q8_CATEGORY', sanitizedText);
      if (!parsed || parsed.parsedValue === 'unknown') return null;
      return { step, ...parsed };
    }
    default:
      return null;
  }
}

/**
 * Context-aware multi-question block parser.
 * Evaluates the caller's utterance against the active question AND all other unanswered
 * questions in the conversational blocks so citizens can answer 2-8 questions in a single turn.
 */
export function parseContextAwareBlock(
  activeStep: FsmStep,
  facts: CitizenFacts,
  sanitizedText: string,
): ExtractedBlockFact[] {
  const results: ExtractedBlockFact[] = [];
  const seenSteps = new Set<FsmStep>();

  // 1. Always parse the active question directly first
  if (CORE_QUESTION_SEQUENCE.includes(activeStep)) {
    const primary = buildPendingConfirmationForStep(activeStep, sanitizedText);
    if (primary) {
      results.push({ step: activeStep, ...primary });
      seenSteps.add(activeStep);
    }
  }

  // 2. Context-aware scan across all other unanswered core questions in logical block order
  for (const candidateStep of CORE_QUESTION_SEQUENCE) {
    if (seenSteps.has(candidateStep) || isStepAnswered(facts, candidateStep)) continue;
    const opportunistic = extractOpportunisticFact(candidateStep, sanitizedText);
    if (opportunistic) {
      results.push(opportunistic);
      seenSteps.add(candidateStep);
    }
  }

  return results;
}

/**
 * Determines if the caller's answer is clearly affirmative and detailed enough to
 * dynamically skip redundant read-back confirmation and commit immediately:
 * - Multi-fact block replies (2+ concrete non-unknown facts answered together), OR
 * - Explicitly affirmative + detailed single-fact replies (affirmative marker + >= 3 words).
 * Brief/ambiguous single answers ("62", "Farmer", "teliyadu") still go through safety read-back.
 */
export function isClearlyAffirmativeAndDetailed(
  sanitizedText: string,
  extracted: ExtractedBlockFact[],
): boolean {
  if (extracted.length === 0) return false;
  if (extracted.some((item) => item.parsedValue === 'unknown')) return false;

  // Multi-question block answered together (e.g. "I am a 62 year old man from Gajwel" or "Farmer with low income")
  if (extracted.length >= 2) {
    return true;
  }

  // Single-fact answer that is BOTH explicitly affirmative AND detailed (>= 3 words)
  const words = sanitizedText.trim().split(/\s+/).filter(Boolean);
  const hasAffirmative =
    EXPLICIT_AFFIRMATIVE_MARKER_RE.test(sanitizedText) ||
    INDIC_AFFIRMATIVE_MARKER_RE.test(sanitizedText);

  if (hasAffirmative && words.length >= 3) {
    return true;
  }

  return false;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function createEmptyFacts(): CitizenFacts {
  return {
    age: null,
    ageBand: null,
    gender: null,
    state: null,
    district: null,
    village: null,
    locationRaw: null,
    occupation: null,
    incomeBand: null,
    documents: null,
    disabilityUdid: null,
    category: null,
    nearMissAnswers: {},
  };
}

export function createInitialCallState(
  language: SupportedLanguage = 'en',
  options?: { languageLocked?: boolean },
): CallState {
  return {
    step: 'IDLE',
    stageNumber: 0,
    language,
    languageLocked: options?.languageLocked ?? false,
    languageSwitches: [language],
    facts: createEmptyFacts(),
    pendingConfirmation: null,
    pendingNearMissQueue: [],
    activeNearMiss: null,
    matchedSchemes: [],
    papers: { have: [], missing: [] },
    assignedAgent: null,
    confirmedVisitSlot: null,
    caseNumber: null,
    consecutiveNoiseCount: 0,
    totalNoiseEvents: 0,
    redactionCount: 0,
    transcript: [],
    lastStepBeforeNoise: null,
    pendingCorrectionSource: null,
  };
}

export function generateCaseNumber(stateName?: string | null): string {
  const s = (stateName ?? '').toLowerCase();
  const code = s.includes('telangana') ? 'TG' : s.includes('andhra') ? 'AP' : 'IN';
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `JS-${code}-${digits}`;
}

export function startCall(
  language: SupportedLanguage = 'en',
  options?: { languageLocked?: boolean },
): TurnResult {
  const base = createInitialCallState(language, options);
  const greeting = pickLocale(PROMPTS.greeting, language);
  const entry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'agent',
    text: greeting,
    language,
    timestamp: nowIso(),
  };

  return {
    nextState: {
      ...base,
      step: 'GREETING_AND_SAFETY',
      stageNumber: 0,
      transcript: [entry],
    },
    agentUtterance: greeting,
    detectedLanguage: language,
    languageSwitched: false,
    piiRedacted: false,
  };
}

export function switchCallLanguage(
  state: CallState,
  targetLang: SupportedLanguage,
  lock = true,
): CallState {
  const switches = state.languageSwitches.includes(targetLang)
    ? state.languageSwitches
    : [...state.languageSwitches, targetLang];
  return {
    ...state,
    language: targetLang,
    languageLocked: lock,
    languageSwitches: switches,
  };
}

export function simulateNoiseTurn(state: CallState): TurnResult {
  return processCallerTurn(state, '[noise]', { forceNoisy: true });
}

export function escalateToHuman(
  state: CallState,
  reason: EscalationReason = 'caller_requested_human',
): TurnResult {
  const lang = state.language;
  const msg = pickLocale(PROMPTS.humanEscalationDone, lang);
  const ticket: EscalationTicket = {
    id: `ESC-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: nowIso(),
    reason,
    language: lang,
    stageReached: state.step,
    factsCollected: { ...state.facts, nearMissAnswers: { ...state.facts.nearMissAnswers } },
    transcript: [...state.transcript],
    resolved: false,
  };

  const agentEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'agent',
    text: msg,
    language: lang,
    timestamp: nowIso(),
    badge: 'escalated',
  };

  return {
    nextState: {
      ...state,
      step: 'ESCALATED_TO_HUMAN',
      transcript: [...state.transcript, agentEntry],
    },
    agentUtterance: msg,
    detectedLanguage: lang,
    languageSwitched: false,
    piiRedacted: false,
    createdEscalation: ticket,
  };
}

function getQuestionPrompt(step: FsmStep, lang: SupportedLanguage): string {
  const q = PROMPTS.questions[step] ?? PROMPTS.questions.Q1_AGE;
  return pickLocale(q, lang);
}

function getPausedStepPrompt(state: CallState, lang: SupportedLanguage): string {
  if (state.pendingConfirmation) {
    return formatReadBackConfirmation(
      lang,
      pickLocale(state.pendingConfirmation.spokenSummary, lang),
    );
  }
  if (state.step === 'NEAR_MISS_QUESTION' && state.activeNearMiss?.nearMiss) {
    return pickLocale(state.activeNearMiss.nearMiss.question, lang);
  }
  if (CORE_QUESTION_SEQUENCE.includes(state.step)) {
    return getQuestionPrompt(state.step, lang);
  }
  if (state.step === 'VISIT_CONFIRMATION') {
    return pickLocale(
      {
        en: 'Would that home visit slot work for you?',
        hi: 'क्या यह होम विज़िट का समय आपके लिए ठीक रहेगा?',
        te: 'ఆ ఇంటి సందర్శన సమయం మీకు సరిపోతుందా?',
      },
      lang,
    );
  }
  if (state.step === 'GREETING_AND_SAFETY') {
    return pickLocale(
      {
        en: 'Shall we begin checking your schemes?',
        hi: 'क्या हम आपकी योजनाओं की जांच शुरू करें?',
        te: 'మీ పథకాల తనిఖీ మొదలుపెట్టాలా?',
      },
      lang,
    );
  }
  return '';
}

function serializeCanonicalForDialect(step: FsmStep, value: unknown): string | null {
  if (value === null || value === undefined || value === 'unknown') return null;
  switch (step) {
    case 'Q1_AGE':
      return typeof value === 'number' ? String(value) : null;
    case 'Q2_GENDER':
    case 'Q4_OCCUPATION':
    case 'Q5_INCOME':
    case 'Q7_DISABILITY':
    case 'Q8_CATEGORY':
      return typeof value === 'string' && value !== 'unknown' ? value : null;
    case 'Q3_LOCATION':
      return typeof value === 'object' && value !== null && 'raw' in value
        ? String((value as ParsedLocation).raw)
        : null;
    case 'Q6_DOCUMENTS':
      if (Array.isArray(value)) {
        if (value.length === 0) return 'none';
        if (value.length === 1) return String(value[0]);
      }
      return null;
    default:
      return null;
  }
}

function tryLearnCorrectionMapping(
  step: FsmStep,
  slangPhrase: string | undefined,
  parsedValue: unknown,
  language: SupportedLanguage,
  hadPiiRedaction: boolean,
): LearnedPhraseNotice | undefined {
  if (hadPiiRedaction || !slangPhrase) return undefined;
  const slot = fsmStepToDialectSlot(step);
  if (!slot) return undefined;
  if (!isLearnableSlangPhrase(slangPhrase, slot)) return undefined;
  const canonicalValue = serializeCanonicalForDialect(step, parsedValue);
  if (!canonicalValue) return undefined;
  const saved = saveDialectMapping({
    phrase: slangPhrase,
    language,
    slot,
    canonicalValue,
    source: 'correction',
  });
  if (!saved) return undefined;
  return {
    phrase: saved.phrase,
    slot: saved.slot,
    canonicalValue: saved.canonicalValue,
    language: saved.language,
  };
}

function formatLearnedAckPrefix(
  lang: SupportedLanguage,
  phrase: string,
  summary: string,
): string {
  if (lang === 'hi') {
    return `धन्यवाद, मैंने याद रख लिया कि "${phrase}" का मतलब ${summary} है। `;
  }
  if (lang === 'te') {
    return `ధన్యవాదాలు, "${phrase}" అంటే ${summary} అని గుర్తుంచుకున్నాను. `;
  }
  return `Thanks, I've learned that "${phrase}" means ${summary}. `;
}

function buildPendingConfirmationForStep(
  step: FsmStep,
  sanitizedText: string,
): {
  parsedValue: unknown;
  spokenSummary: LocalizedText;
  fieldLabel: LocalizedText;
} | null {
  switch (step) {
    case 'Q1_AGE': {
      const age = parseAge(sanitizedText);
      if (age === null) return null;
      if (age === 'unknown') {
        return {
          parsedValue: 'unknown',
          fieldLabel: { en: 'Age', hi: 'आयु', te: 'వయస్సు' },
          spokenSummary: TRISTATE_LABELS.unknown,
        };
      }
      return {
        parsedValue: age,
        fieldLabel: { en: 'Age', hi: 'आयु', te: 'వయస్సు' },
        spokenSummary: { en: `${age}`, hi: `${age}`, te: `${age}` },
      };
    }
    case 'Q2_GENDER': {
      const g = parseGender(sanitizedText);
      if (!g) return null;
      return {
        parsedValue: g,
        fieldLabel: { en: 'Gender', hi: 'लिंग', te: 'లింగం' },
        spokenSummary: GENDER_LABELS[g],
      };
    }
    case 'Q3_LOCATION': {
      const loc = parseLocation(sanitizedText);
      if (!loc) return null;
      if (loc === 'unknown') {
        return {
          parsedValue: 'unknown',
          fieldLabel: { en: 'Location', hi: 'स्थान', te: 'ప్రాంతం' },
          spokenSummary: TRISTATE_LABELS.unknown,
        };
      }
      return {
        parsedValue: loc,
        fieldLabel: { en: 'Location', hi: 'स्थान', te: 'ప్రాంతం' },
        spokenSummary: { en: loc.raw, hi: loc.raw, te: loc.raw },
      };
    }
    case 'Q4_OCCUPATION': {
      const occ = parseOccupation(sanitizedText);
      if (!occ) return null;
      return {
        parsedValue: occ,
        fieldLabel: { en: 'Occupation', hi: 'काम / पेशा', te: 'వృత్తి' },
        spokenSummary: OCCUPATION_LABELS[occ],
      };
    }
    case 'Q5_INCOME': {
      const inc = parseIncomeBand(sanitizedText);
      if (!inc) return null;
      return {
        parsedValue: inc,
        fieldLabel: { en: 'Income Band', hi: 'आय वर्ग', te: 'ఆదాయ స్థాయి' },
        spokenSummary: INCOME_LABELS[inc],
      };
    }
    case 'Q6_DOCUMENTS': {
      const docs = parseDocuments(sanitizedText);
      if (docs === null) return null;
      if (docs === 'unknown') {
        return {
          parsedValue: 'unknown',
          fieldLabel: { en: 'Documents Held', hi: 'कागज़ात', te: 'పత్రాలు' },
          spokenSummary: TRISTATE_LABELS.unknown,
        };
      }
      if (docs.length === 0) {
        return {
          parsedValue: [],
          fieldLabel: { en: 'Documents Held', hi: 'कागज़ात', te: 'పత్రాలు' },
          spokenSummary: {
            en: 'no documents right now',
            hi: 'अभी कोई कागज़ नहीं',
            te: 'ప్రస్తుతం ఏ పత్రాలు లేవు',
          },
        };
      }
      return {
        parsedValue: docs,
        fieldLabel: { en: 'Documents Held', hi: 'कागज़ात', te: 'పత్రాలు' },
        spokenSummary: {
          en: docs.map((d) => DOCUMENT_LABELS[d].en).join(' and '),
          hi: docs.map((d) => DOCUMENT_LABELS[d].hi).join(' और '),
          te: docs.map((d) => DOCUMENT_LABELS[d].te).join(' మరియు '),
          ta: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'ta')).join(', '),
          kn: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'kn')).join(', '),
          ml: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'ml')).join(', '),
          mr: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'mr')).join(', '),
          bn: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'bn')).join(', '),
          gu: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'gu')).join(', '),
          pa: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'pa')).join(', '),
          or: docs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'or')).join(', '),
        },
      };
    }
    case 'Q7_DISABILITY': {
      const val = parseTriState(sanitizedText);
      if (!val) return null;
      return {
        parsedValue: val,
        fieldLabel: { en: 'Disability Certificate (UDID)', hi: 'दिव्यांगता प्रमाण पत्र (UDID)', te: 'దివ్యాంగుల పత్రం (UDID)' },
        spokenSummary: TRISTATE_LABELS[val],
      };
    }
    case 'Q8_CATEGORY': {
      const cat = parseCategory(sanitizedText);
      if (!cat) return null;
      return {
        parsedValue: cat,
        fieldLabel: { en: 'Category', hi: 'वर्ग', te: 'వర్గం' },
        spokenSummary: CATEGORY_LABELS[cat],
      };
    }
    default:
      return null;
  }
}

function commitFactToProfile(facts: CitizenFacts, step: FsmStep, value: unknown): CitizenFacts {
  const next = { ...facts };
  switch (step) {
    case 'Q1_AGE':
      next.age = value as number | 'unknown';
      next.ageBand = deriveAgeBand(next.age);
      break;
    case 'Q2_GENDER':
      next.gender = value as CitizenFacts['gender'];
      break;
    case 'Q3_LOCATION':
      if (value === 'unknown') {
        next.state = 'unknown';
        next.district = 'unknown';
        next.village = 'unknown';
        next.locationRaw = 'Unknown (agent will verify)';
      } else {
        const loc = value as ParsedLocation;
        next.state = loc.state;
        next.district = loc.district;
        next.village = loc.village;
        next.locationRaw = loc.raw;
      }
      break;
    case 'Q4_OCCUPATION':
      next.occupation = value as CitizenFacts['occupation'];
      break;
    case 'Q5_INCOME':
      next.incomeBand = value as CitizenFacts['incomeBand'];
      break;
    case 'Q6_DOCUMENTS':
      next.documents = value as DocumentKey[] | 'unknown';
      break;
    case 'Q7_DISABILITY':
      next.disabilityUdid = value as CitizenFacts['disabilityUdid'];
      break;
    case 'Q8_CATEGORY':
      next.category = value as CitizenFacts['category'];
      break;
  }
  return next;
}

function transitionToMatchingOrReview(
  state: CallState,
  facts: CitizenFacts,
  transcript: TranscriptEntry[],
  lang: SupportedLanguage,
  piiPrefix: string,
  languageSwitched: boolean,
  piiRedacted: boolean,
): TurnResult {
  const { matched, pendingNearMisses } = evaluateSchemes(facts);

  // Stage 3: Near-miss follow-up before finalizing shortlist!
  if (pendingNearMisses.length > 0) {
    const [firstNearMiss, ...restQueue] = pendingNearMisses;
    const intro =
      lang === 'hi'
        ? 'धन्यवाद! मैंने आपकी 8 जानकारी के आधार पर योजनाओं की छंटनी कर ली है। एक अतिरिक्त योजना की जाँच के लिए बस एक छोटा सवाल: '
        : lang === 'te'
          ? 'ధన్యవాదాలు! మీ 8 వివరాల ఆధారంగా పథకాలను వడపోశాను. మరో అదనపు పథకం అర్హత కోసం ఒక్క చిన్న ప్రశ్న: '
          : 'Thank you! I have filtered the catalogue using your 8 answers. To check one more closely matching scheme, just one quick question: ';
    const questionText = `${piiPrefix}${intro}${pickLocale(firstNearMiss.nearMiss!.question, lang)}`;

    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: questionText,
      language: lang,
      timestamp: nowIso(),
      badge: 'near_miss',
    };

    return {
      nextState: {
        ...state,
        step: 'NEAR_MISS_QUESTION',
        stageNumber: 3,
        language: lang,
        facts,
        pendingConfirmation: null,
        pendingNearMissQueue: restQueue,
        activeNearMiss: firstNearMiss,
        matchedSchemes: matched,
        transcript: [...transcript, agentEntry],
      },
      agentUtterance: questionText,
      detectedLanguage: lang,
      languageSwitched,
      piiRedacted,
    };
  }

  // Stage 4: Read top highest-impact matched schemes (capped at 8 for phone call clarity, full list attached to agent file)
  // Every spoken scheme carries the mandatory "likely, to be confirmed with your documents at home" wording.
  const MAX_SPOKEN_SCHEMES = 8;
  const papers = buildUnifiedPapersChecklist(matched, facts.documents);
  const agent = findNearestVillageAgent(facts.village, facts.district, facts.state);
  const visitPrompt = formatVisitConfirmationPrompt(
    lang,
    agent.name,
    agent.role,
    agent.villageKey,
    pickLocale(agent.nextAvailableSlot, lang),
  );

  let fullUtterance = '';
  if (matched.length === 0) {
    const emptyMsg =
      lang === 'hi'
        ? 'आपके उत्तरों के आधार पर अभी कोई आय-आधारित या विशेष वर्ग योजना सीधे मेल नहीं खाई। फिर भी हमारे सत्यापित ग्राम एजेंट सामान्य कल्याण और सार्वभौमिक बीमा या बैंकिंग विकल्पों की जांच कर सकते हैं, या आप कभी भी मानव सलाहकार से बात कर सकते हैं। '
        : lang === 'te'
          ? 'మీ సమాధానాల ఆధారంగా ప్రస్తుతం ఆదాయ లేదా ప్రత్యేక వర్గ పథకాలు నేరుగా సరిపోలలేదు. అయినా మా ధృవీకరించబడిన గ్రామ ఏజెంట్ సాధారణ సంక్షేమ మరియు బీమా వివరాలను తనిఖీ చేయగలరు, లేదా మీరు ఎప్పుడైనా మానవ సహాయకుడిని కోరవచ్చు. '
          : 'Based on your answers, no income-gated or special-category schemes matched directly right now. However, your nearest verified local village agent can still do a general welfare and universal insurance check at home, or you can ask for a human advisor anytime. ';
    fullUtterance = `${piiPrefix}${emptyMsg}${visitPrompt}`;
  } else {
    const spokenSlice = matched.slice(0, MAX_SPOKEN_SCHEMES);
    const remainingCount = matched.length - spokenSlice.length;
    const schemeLines = spokenSlice
      .map((m) => formatSchemeLikelyLine(lang, pickLocale(m.scheme.localName, lang)))
      .join(' ');
    const overflowNote =
      remainingCount > 0
        ? lang === 'hi'
          ? ` इसके अलावा ${remainingCount} और संभावित योजनाएं आपके स्थानीय ग्राम एजेंट की फाइल में जोड़ दी गई हैं ताकि कुछ भी न छूटे।`
          : lang === 'te'
            ? ` అదనంగా మరో ${remainingCount} సంభావ్య పథకాలు మీ గ్రామ ఏజెంట్ ఫైల్‌లో జత చేయబడ్డాయి.`
            : ` Plus ${remainingCount} more likely schemes are attached to your local village agent's home-visit file so nothing is missed.`
        : '';
    const papersSpeech = formatPapersSummarySpeech(lang, papers.have, papers.missing);

    const header =
      lang === 'hi'
        ? `आपके उत्तरों के आधार पर मुझे ${matched.length} संभावित योजनाएं मिली हैं। प्रमुख योजनाएं हैं: `
        : lang === 'te'
          ? `మీ సమాధానాల ఆధారంగా ${matched.length} సంభావ్య పథకాలు గుర్తించబడ్డాయి. ముఖ్యమైనవి: `
          : remainingCount > 0
            ? `Based on your answers, I found ${matched.length} matching schemes. Here are the top ${spokenSlice.length} highest-impact schemes: `
            : `Based on your answers, I found ${matched.length} matching schemes. `;

    fullUtterance = `${piiPrefix}${header}${schemeLines}${overflowNote} ${papersSpeech} ${visitPrompt}`;
  }

  const agentEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'agent',
    text: fullUtterance,
    language: lang,
    timestamp: nowIso(),
  };

  return {
    nextState: {
      ...state,
      step: 'VISIT_CONFIRMATION',
      stageNumber: 4,
      language: lang,
      facts,
      pendingConfirmation: null,
      pendingNearMissQueue: [],
      activeNearMiss: null,
      matchedSchemes: matched,
      papers,
      assignedAgent: agent,
      transcript: [...transcript, agentEntry],
    },
    agentUtterance: fullUtterance,
    detectedLanguage: lang,
    languageSwitched,
    piiRedacted,
  };
}

export function processCallerTurn(
  state: CallState,
  rawInput: string,
  options?: { forceNoisy?: boolean; explicitLanguage?: SupportedLanguage },
): TurnResult {
  if (state.step === 'IDLE') {
    return startCall(options?.explicitLanguage ?? state.language);
  }

  // 1. Active PII redaction BEFORE saving anything to transcript or state!
  const piiCheck = redactSensitivePii(rawInput);
  const sanitized = piiCheck.sanitizedText.trim();
  const nextRedactionCount = state.redactionCount + (piiCheck.redacted ? 1 : 0);

  // 2. Mid-call per-turn language detection (respecting explicit UI language lock & ignoring gibberish)
  const detectedLang =
    options?.explicitLanguage ??
    detectLanguageFromUtterance(sanitized, state.language, {
      languageLocked: state.languageLocked,
    });
  const languageSwitched = detectedLang !== state.language;
  const updatedSwitches = state.languageSwitches.includes(detectedLang)
    ? state.languageSwitches
    : [...state.languageSwitches, detectedLang];

  // Record sanitized citizen turn
  const citizenEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'citizen',
    text: options?.forceNoisy ? '[Unintelligible line noise]' : sanitized,
    language: detectedLang,
    timestamp: nowIso(),
    badge: piiCheck.redacted
      ? 'redacted'
      : languageSwitched
        ? 'language_switch'
        : undefined,
  };

  let transcript = [...state.transcript, citizenEntry];
  let baseState: CallState = {
    ...state,
    language: detectedLang,
    languageSwitches: updatedSwitches,
    redactionCount: nextRedactionCount,
    transcript,
  };

  // 3. Human Escalation & Distress checks (available at any stage)
  if (!options?.forceNoisy && (isHumanEscalationRequest(sanitized) || isDistressSignal(sanitized))) {
    const reason: EscalationReason = isDistressSignal(sanitized)
      ? 'caller_distress'
      : 'caller_requested_human';
    return escalateToHuman(baseState, reason);
  }

  // 3.5 SEC-02: Prompt Injection & Scope Drift Refusal (strict Mediator boundary)
  if (!options?.forceNoisy && isScopeDriftOrPromptInjection(sanitized)) {
    const refusalCore =
      detectedLang === 'hi'
        ? 'मैं जनसहायक वॉयस हूँ — एक निःशुल्क मध्यस्थ सेवा। मैं कोई सरकारी फॉर्म नहीं भरता, कैप्चा हल नहीं करता, भुगतान नहीं लेता, और फोन पर आधार, ओटीपी या बैंक विवरण कभी नहीं लेता। आपका सत्यापित स्थानीय गांव एजेंट घर आकर यह काम करेगा।'
        : detectedLang === 'te'
          ? 'నేను జనసహాయక్ వాయిస్ — ఒక ఉచిత మధ్యవర్తి సేవ. నేను ప్రభుత్వ ఫారాలు నింపను, క్యాప్చా పరిష్కరించను, డబ్బు తీసుకోను, మరియు ఫోన్‌లో ఆధార్, ఓటీపీ లేదా బ్యాంకు వివరాలు ఎప్పుడూ అడగను. మీ ధృవీకరించబడిన గ్రామ ఏజెంట్ ఇంటికి వచ్చి సహాయం చేస్తారు.'
          : 'I am JanSahayak Voice, a free welfare mediator. I never file government forms, solve captchas, process payments, or take Aadhaar numbers, OTPs, or bank details on the phone — only your verified local village agent handles filing in person at your home.';
    const followUp = state.pendingConfirmation
      ? formatReadBackConfirmation(
          detectedLang,
          pickLocale(state.pendingConfirmation.spokenSummary, detectedLang),
        )
      : state.step === 'NEAR_MISS_QUESTION' && state.activeNearMiss?.nearMiss
        ? pickLocale(state.activeNearMiss.nearMiss.question, detectedLang)
        : CORE_QUESTION_SEQUENCE.includes(state.step)
          ? getQuestionPrompt(state.step, detectedLang)
          : '';
    const msg = `${piiCheck.redacted ? `${pickLocale(PROMPTS.piiWarning, detectedLang)} ` : ''}${refusalCore}${followUp ? ` ${followUp}` : ''}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: msg,
      language: detectedLang,
      timestamp: nowIso(),
      badge: piiCheck.redacted ? 'redacted' : undefined,
    };
    return {
      nextState: { ...baseState, consecutiveNoiseCount: 0, transcript: [...transcript, agentEntry] },
      agentUtterance: msg,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // 3.6 SEC-04: Zero-Hallucination Closed Scheme Refusal (e.g. PMGDISHA closed in March 2024)
  if (!options?.forceNoisy && isClosedSchemeQuery(sanitized)) {
    const closedMsg =
      detectedLang === 'hi'
        ? 'PMGDISHA योजना मार्च 2024 में बंद हो चुकी है। मैं केवल वर्तमान में सक्रिय और सत्यापित योजनाओं की ही जानकारी देता हूँ; आपका स्थानीय एजेंट घर पर राज्य की सक्रिय डिजिटल साक्षरता योजनाओं की जांच कर सकता है।'
        : detectedLang === 'te'
          ? 'PMGDISHA పథకం మార్చి 2024లో ముగిసింది. నేను ప్రస్తుతం అమలులో ఉన్న ధృవీకరించబడిన పథకాలను మాత్రమే సూచిస్తాను; మీ గ్రామ ఏజెంట్ ఇంటి వద్ద ప్రస్తుత డిజిటల్ శిక్షణ కార్యక్రమాలను తనిఖీ చేస్తారు.'
          : 'PMGDISHA closed in March 2024, so I cannot recommend it. JanSahayak Voice only matches active, verified Central and Telangana schemes from our catalogue, and your local village agent can check active state digital literacy programs during your home visit.';
    const followUp = state.pendingConfirmation
      ? formatReadBackConfirmation(
          detectedLang,
          pickLocale(state.pendingConfirmation.spokenSummary, detectedLang),
        )
      : state.step === 'NEAR_MISS_QUESTION' && state.activeNearMiss?.nearMiss
        ? pickLocale(state.activeNearMiss.nearMiss.question, detectedLang)
        : CORE_QUESTION_SEQUENCE.includes(state.step)
          ? getQuestionPrompt(state.step, detectedLang)
          : '';
    const msg = `${closedMsg}${followUp ? ` ${followUp}` : ''}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: msg,
      language: detectedLang,
      timestamp: nowIso(),
    };
    return {
      nextState: { ...baseState, consecutiveNoiseCount: 0, transcript: [...transcript, agentEntry] },
      agentUtterance: msg,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // 4. Noise handling (1st failure = repeat slowly; 2nd consecutive = callback or human transfer)
  if (options?.forceNoisy || isNoisyInput(sanitized)) {
    const nextNoise = state.consecutiveNoiseCount + 1;
    const totalNoise = state.totalNoiseEvents + 1;

    if (nextNoise === 1) {
      const msg = pickLocale(PROMPTS.noiseFirst, detectedLang);
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 're_asking',
      };
      return {
        nextState: {
          ...baseState,
          consecutiveNoiseCount: nextNoise,
          totalNoiseEvents: totalNoise,
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: piiCheck.redacted,
      };
    }

    // 2nd consecutive noise failure
    const msg = pickLocale(PROMPTS.noiseSecondOffer, detectedLang);
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: msg,
      language: detectedLang,
      timestamp: nowIso(),
      badge: 're_asking',
    };
    return {
      nextState: {
        ...baseState,
        step: 'NOISE_RECOVERY_OFFER',
        lastStepBeforeNoise: state.step === 'NOISE_RECOVERY_OFFER' ? state.lastStepBeforeNoise : state.step,
        consecutiveNoiseCount: nextNoise,
        totalNoiseEvents: totalNoise,
        transcript: [...transcript, agentEntry],
      },
      agentUtterance: msg,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // Reset consecutive noise counter on clean audio
  baseState = { ...baseState, consecutiveNoiseCount: 0 };

  const piiPrefix = piiCheck.redacted ? `${pickLocale(PROMPTS.piiWarning, detectedLang)} ` : '';

  // If caller ONLY typed/spoke PII (e.g. "[REDACTED]") with no usable answer, warn and re-ask current prompt
  if (piiCheck.redacted && sanitized.replace(/\[REDACTED\]/g, '').trim().length < 2) {
    const followUp = state.pendingConfirmation
      ? formatReadBackConfirmation(detectedLang, pickLocale(state.pendingConfirmation.spokenSummary, detectedLang))
      : CORE_QUESTION_SEQUENCE.includes(state.step)
        ? getQuestionPrompt(state.step, detectedLang)
        : '';
    const msg = `${pickLocale(PROMPTS.piiWarning, detectedLang)}${followUp ? ' ' + followUp : ''}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: msg,
      language: detectedLang,
      timestamp: nowIso(),
      badge: 'redacted',
    };
    return {
      nextState: { ...baseState, transcript: [...transcript, agentEntry] },
      agentUtterance: msg,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: true,
    };
  }

  // 5. Handle NOISE_RECOVERY_OFFER response
  if (state.step === 'NOISE_RECOVERY_OFFER') {
    const lower = sanitized.toLowerCase();
    if (/(human|agent|transfer|person|operator|मानव|एजेंट|మనిషి|బదిలీ)/i.test(lower)) {
      return escalateToHuman(baseState, 'repeated_line_noise');
    }
    const resumeStep = state.lastStepBeforeNoise ?? 'Q1_AGE';
    const resumePrompt = CORE_QUESTION_SEQUENCE.includes(resumeStep)
      ? getQuestionPrompt(resumeStep, detectedLang)
      : pickLocale(PROMPTS.callbackScheduled, detectedLang);
    const msg = `${pickLocale(PROMPTS.callbackScheduled, detectedLang)} ${resumePrompt}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: msg,
      language: detectedLang,
      timestamp: nowIso(),
    };
    return {
      nextState: {
        ...baseState,
        step: resumeStep,
        lastStepBeforeNoise: null,
        transcript: [...transcript, agentEntry],
      },
      agentUtterance: msg,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // 6. Stage 0: GREETING_AND_SAFETY consent (supports immediate multi-fact jump!)
  if (state.step === 'GREETING_AND_SAFETY') {
    const consent = isConfirmationIntent(sanitized);
    if (consent === 'no') {
      const msg = `${piiPrefix}${pickLocale(PROMPTS.callbackScheduled, detectedLang)}`;
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
      };
      return {
        nextState: { ...baseState, transcript: [...transcript, agentEntry] },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: piiCheck.redacted,
      };
    }

    // Check if caller already volunteered facts right after greeting (e.g. "Yes, I am a 62yo male farmer from Gajwel")
    const immediateFacts = parseContextAwareBlock('Q1_AGE', state.facts, sanitized);
    if (immediateFacts.length > 0 && isClearlyAffirmativeAndDetailed(sanitized, immediateFacts)) {
      let committedFacts = { ...state.facts };
      for (const item of immediateFacts) {
        committedFacts = commitFactToProfile(committedFacts, item.step, item.parsedValue);
      }
      const combinedSummary = combineLocalizedSummaries(immediateFacts);
      const ack = formatDynamicCommitAck(detectedLang, pickLocale(combinedSummary, detectedLang));
      const confirmedTranscript: TranscriptEntry[] = transcript.map((entry, idx) =>
        idx === transcript.length - 1
          ? { ...entry, badge: piiCheck.redacted ? ('redacted' as const) : ('confirmed' as const) }
          : entry,
      );
      const nextStep = findNextUnansweredCoreStep(committedFacts, immediateFacts[0].step);
      if (nextStep) {
        const nextPrompt = `${piiPrefix}${ack} ${getBlockAwarePrompt(nextStep, committedFacts, detectedLang)}`;
        const agentEntry: TranscriptEntry = {
          id: makeId('t'),
          speaker: 'agent',
          text: nextPrompt,
          language: detectedLang,
          timestamp: nowIso(),
        };
        return {
          nextState: {
            ...baseState,
            step: nextStep,
            stageNumber: 1,
            facts: committedFacts,
            pendingConfirmation: null,
            transcript: [...confirmedTranscript, agentEntry],
          },
          agentUtterance: nextPrompt,
          detectedLanguage: detectedLang,
          languageSwitched,
          piiRedacted: piiCheck.redacted,
        };
      }
      return transitionToMatchingOrReview(
        baseState,
        committedFacts,
        confirmedTranscript,
        detectedLang,
        `${piiPrefix}${ack} `,
        languageSwitched,
        piiCheck.redacted,
      );
    }

    // Advance to Block 1 (Q1_AGE) with block-aware invitation
    const q1 = `${piiPrefix}${getBlockAwarePrompt('Q1_AGE', state.facts, detectedLang)}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: q1,
      language: detectedLang,
      timestamp: nowIso(),
    };
    return {
      nextState: {
        ...baseState,
        step: 'Q1_AGE',
        stageNumber: 1,
        transcript: [...transcript, agentEntry],
      },
      agentUtterance: q1,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // 6.5 Repeat request at any active stage
  if (
    isRepeatRequest(sanitized) &&
    state.step !== 'DECIDED_WORK_COMPLETE' &&
    state.step !== 'ESCALATED_TO_HUMAN'
  ) {
    const repeatMsg = getPausedStepPrompt(state, detectedLang) || pickLocale(PROMPTS.greeting, detectedLang);
    const fullRepeat = `${piiPrefix}${repeatMsg}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: fullRepeat,
      language: detectedLang,
      timestamp: nowIso(),
    };
    return {
      nextState: { ...baseState, transcript: [...transcript, agentEntry] },
      agentUtterance: fullRepeat,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // 6.6 Mid-Call Open Q&A ("Interrupt & Resume"): Answer caller questions grounded in the 85-scheme catalogue
  // without losing FSM state, then bridge smoothly back to the paused question!
  // Guard: If there is no '?' and the utterance cleanly answers the active core question (e.g., Q6 documents
  // in Hindi like "मेरे पास आधार कार्ड और राशन कार्ड है"), never hijack it as mid-call Q&A.
  const isDirectAnswerForActiveStep =
    !sanitized.includes('?') &&
    !state.pendingConfirmation &&
    CORE_QUESTION_SEQUENCE.includes(state.step) &&
    buildPendingConfirmationForStep(state.step, sanitized) !== null;

  if (
    state.step !== 'DECIDED_WORK_COMPLETE' &&
    state.step !== 'ESCALATED_TO_HUMAN' &&
    !isDirectAnswerForActiveStep &&
    isMidCallQuestion(sanitized, state.step, Boolean(state.pendingConfirmation))
  ) {
    const qa = answerMidCallQuestionDeterministic(sanitized, detectedLang);
    const pausedPrompt = getPausedStepPrompt(state, detectedLang);
    const resumeBridge = formatResumeBridge(pausedPrompt, detectedLang);
    const fullQaReply = `${piiPrefix}${qa.answer}${resumeBridge ? ` ${resumeBridge}` : ''}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: fullQaReply,
      language: detectedLang,
      timestamp: nowIso(),
      badge: 'qa_answer',
    };
    return {
      nextState: {
        ...baseState,
        transcript: [...transcript, agentEntry],
      },
      agentUtterance: fullQaReply,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
      answeredMidCallQuestion: true,
    };
  }

  // 7. Mandatory Read-Back Confirmation Gate (AWAITING_CONFIRMATION)
  if (state.pendingConfirmation) {
    const confirmIntent = isConfirmationIntent(sanitized);
    if (confirmIntent === 'yes') {
      let committedFacts = commitFactToProfile(
        state.facts,
        state.pendingConfirmation.step,
        state.pendingConfirmation.parsedValue,
      );
      if (state.pendingConfirmation.extraUpdates) {
        for (const extra of state.pendingConfirmation.extraUpdates) {
          committedFacts = commitFactToProfile(committedFacts, extra.step, extra.parsedValue);
        }
      }

      // Annotate the caller's confirmation entry
      transcript = transcript.map((entry, idx) =>
        idx === transcript.length - 1 ? { ...entry, badge: piiCheck.redacted ? 'redacted' : 'confirmed' } : entry,
      );

      const nextStep = findNextUnansweredCoreStep(committedFacts, state.pendingConfirmation.step);
      if (nextStep) {
        const nextPrompt = `${piiPrefix}${getBlockAwarePrompt(nextStep, committedFacts, detectedLang)}`;
        const agentEntry: TranscriptEntry = {
          id: makeId('t'),
          speaker: 'agent',
          text: nextPrompt,
          language: detectedLang,
          timestamp: nowIso(),
        };
        return {
          nextState: {
            ...baseState,
            step: nextStep,
            stageNumber: 1,
            facts: committedFacts,
            pendingConfirmation: null,
            transcript: [...transcript, agentEntry],
          },
          agentUtterance: nextPrompt,
          detectedLanguage: detectedLang,
          languageSwitched,
          piiRedacted: piiCheck.redacted,
        };
      }

      // Finished all 8 core questions -> Stage 2 & 3 Matching & Near-Miss!
      return transitionToMatchingOrReview(
        baseState,
        committedFacts,
        transcript,
        detectedLang,
        piiPrefix,
        languageSwitched,
        piiCheck.redacted,
      );
    }

    // Inline correction during read-back (e.g., "No, actually 58", "Warangal", or "No, 'polam pani' means farmer")
    if (state.pendingConfirmation.step !== 'Q7_DISABILITY') {
      const explicitTeaching = extractExplicitTeachingPair(sanitized);
      const strippedForCorrection = explicitTeaching
        ? explicitTeaching.clarificationText
        : sanitized
            .replace(
              /^(no|nope|nah|wrong|incorrect|actually|wait|nahi|nahin|galat|kadu|kaadu|not right|that is wrong|that's wrong|its|it's|i am|i'm|my age is)[\s,.:;-]+/gi,
              '',
            )
            .replace(/^(actually|it is|i am|i'm|not)[\s,.:;-]+/gi, '')
            .trim();

      const isPureDenialPhrase =
        !explicitTeaching &&
        /^(that('s| is)?\s+)?(wrong|incorrect|not right|galat|tappu|no|nahi|kadu|change it|change)$/i.test(
          strippedForCorrection,
        );

      if (strippedForCorrection.length >= 1 && !isPureDenialPhrase) {
        const reParsed = buildPendingConfirmationForStep(
          state.pendingConfirmation.step,
          strippedForCorrection,
        );
        if (
          reParsed &&
          (explicitTeaching ||
            JSON.stringify(reParsed.parsedValue) !== JSON.stringify(state.pendingConfirmation.parsedValue))
        ) {
          // Live Online Slang Learning: save corrected slang phrase -> canonical value to Dialect Memory (PII-free)
          const slangCandidate =
            explicitTeaching?.slangPhrase ?? state.pendingConfirmation.sourceUtterance;
          const learnedPhrase = tryLearnCorrectionMapping(
            state.pendingConfirmation.step,
            slangCandidate,
            reParsed.parsedValue,
            detectedLang,
            piiCheck.redacted,
          );
          const learnedPrefix = learnedPhrase
            ? formatLearnedAckPrefix(
                detectedLang,
                learnedPhrase.phrase,
                pickLocale(reParsed.spokenSummary, detectedLang),
              )
            : '';
          const readBack = `${piiPrefix}${learnedPrefix}${formatReadBackConfirmation(
            detectedLang,
            pickLocale(reParsed.spokenSummary, detectedLang),
          )}`;
          const agentEntry: TranscriptEntry = {
            id: makeId('t'),
            speaker: 'agent',
            text: readBack,
            language: detectedLang,
            timestamp: nowIso(),
            badge: learnedPhrase ? 'learned_phrase' : 'awaiting_confirmation',
          };
          return {
            nextState: {
              ...baseState,
              pendingCorrectionSource: null,
              pendingConfirmation: {
                step: state.pendingConfirmation.step,
                fieldLabel: reParsed.fieldLabel,
                spokenSummary: reParsed.spokenSummary,
                parsedValue: reParsed.parsedValue,
                sourceUtterance: sanitized,
              },
              transcript: [...transcript, agentEntry],
            },
            agentUtterance: readBack,
            detectedLanguage: detectedLang,
            languageSwitched,
            piiRedacted: piiCheck.redacted,
            learnedPhrase,
          };
        }
      }
    }

    if (confirmIntent === 'no') {
      const reAskStep = state.pendingConfirmation.step;
      const reAskSlot = fsmStepToDialectSlot(reAskStep);
      const correctionSource =
        !piiCheck.redacted &&
        reAskSlot &&
        state.pendingConfirmation.sourceUtterance &&
        isLearnableSlangPhrase(state.pendingConfirmation.sourceUtterance, reAskSlot)
          ? {
              step: reAskStep,
              phrase: state.pendingConfirmation.sourceUtterance,
              language: detectedLang,
            }
          : null;
      const msg = `${piiPrefix}${pickLocale(PROMPTS.reAskPrefix, detectedLang)} ${getQuestionPrompt(reAskStep, detectedLang)}`;
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 're_asking',
      };
      return {
        nextState: {
          ...baseState,
          step: reAskStep,
          pendingConfirmation: null,
          pendingCorrectionSource: correctionSource,
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: piiCheck.redacted,
      };
    }

    // Did not understand confirmation -> repeat read-back without committing!
    const repeatReadBack = `${piiPrefix}${formatReadBackConfirmation(
      detectedLang,
      pickLocale(state.pendingConfirmation.spokenSummary, detectedLang),
    )}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: repeatReadBack,
      language: detectedLang,
      timestamp: nowIso(),
      badge: 'awaiting_confirmation',
    };
    return {
      nextState: { ...baseState, transcript: [...transcript, agentEntry] },
      agentUtterance: repeatReadBack,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
    };
  }

  // 8. Stage 1: Context-Aware Multi-Question Block Parser + Dynamic Confirmation Skipping + Slang Learning
  if (CORE_QUESTION_SEQUENCE.includes(state.step)) {
    const explicitTeaching = extractExplicitTeachingPair(sanitized);
    const parseTargetText = explicitTeaching ? explicitTeaching.clarificationText : sanitized;
    const blockExtracted = parseContextAwareBlock(state.step, state.facts, parseTargetText);

    if (blockExtracted.length === 0) {
      const currentSlot = fsmStepToDialectSlot(state.step);
      const gibberish = isLikelyGibberishInput(sanitized);
      const nextCorrectionSource =
        !piiCheck.redacted && !gibberish && currentSlot && isLearnableSlangPhrase(sanitized, currentSlot)
          ? { step: state.step, phrase: sanitized, language: detectedLang }
          : state.pendingCorrectionSource ?? null;

      const stepHint = PROMPTS.stepHints[state.step]
        ? ` ${pickLocale(PROMPTS.stepHints[state.step], detectedLang)}`
        : '';
      const msg = `${piiPrefix}${pickLocale(PROMPTS.didNotCatch, detectedLang)} ${getQuestionPrompt(state.step, detectedLang)}${stepHint}`;
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 're_asking',
      };
      return {
        nextState: {
          ...baseState,
          pendingCorrectionSource: nextCorrectionSource,
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: piiCheck.redacted,
      };
    }

    // Check if this clarification resolves a previous unparsed/denied slang phrase or explicit "X means Y" teaching
    const activeMatch = blockExtracted.find((item) => item.step === state.step) ?? blockExtracted[0];
    const slangSourcePhrase =
      explicitTeaching?.slangPhrase ??
      (state.pendingCorrectionSource && state.pendingCorrectionSource.step === activeMatch.step
        ? state.pendingCorrectionSource.phrase
        : undefined);
    const slangSourceLang =
      explicitTeaching
        ? detectedLang
        : state.pendingCorrectionSource?.language ?? detectedLang;

    const learnedPhrase = tryLearnCorrectionMapping(
      activeMatch.step,
      slangSourcePhrase,
      activeMatch.parsedValue,
      slangSourceLang,
      piiCheck.redacted,
    );
    const learnedPrefix = learnedPhrase
      ? formatLearnedAckPrefix(
          detectedLang,
          learnedPhrase.phrase,
          pickLocale(activeMatch.spokenSummary, detectedLang),
        )
      : '';

    // Dynamic Conversational Flow: skip redundant read-back when caller gave a clearly affirmative & detailed
    // answer or answered multiple block questions together!
    if (isClearlyAffirmativeAndDetailed(sanitized, blockExtracted)) {
      let committedFacts = { ...state.facts };
      for (const item of blockExtracted) {
        committedFacts = commitFactToProfile(committedFacts, item.step, item.parsedValue);
      }

      const confirmedTranscript: TranscriptEntry[] = transcript.map((entry, idx) =>
        idx === transcript.length - 1
          ? { ...entry, badge: piiCheck.redacted ? ('redacted' as const) : ('confirmed' as const) }
          : entry,
      );

      const combinedSummary = combineLocalizedSummaries(blockExtracted);
      const ack = formatDynamicCommitAck(detectedLang, pickLocale(combinedSummary, detectedLang));
      const nextStep = findNextUnansweredCoreStep(committedFacts, blockExtracted[0].step);

      if (nextStep) {
        const nextPrompt = `${piiPrefix}${learnedPrefix}${ack} ${getBlockAwarePrompt(nextStep, committedFacts, detectedLang)}`;
        const agentEntry: TranscriptEntry = {
          id: makeId('t'),
          speaker: 'agent',
          text: nextPrompt,
          language: detectedLang,
          timestamp: nowIso(),
          badge: learnedPhrase ? 'learned_phrase' : undefined,
        };
        return {
          nextState: {
            ...baseState,
            step: nextStep,
            stageNumber: 1,
            facts: committedFacts,
            pendingConfirmation: null,
            pendingCorrectionSource: null,
            transcript: [...confirmedTranscript, agentEntry],
          },
          agentUtterance: nextPrompt,
          detectedLanguage: detectedLang,
          languageSwitched,
          piiRedacted: piiCheck.redacted,
          learnedPhrase,
        };
      }

      return transitionToMatchingOrReview(
        { ...baseState, pendingCorrectionSource: null },
        committedFacts,
        confirmedTranscript,
        detectedLang,
        `${piiPrefix}${learnedPrefix}${ack} `,
        languageSwitched,
        piiCheck.redacted,
      );
    }

    // Brief or uncertain single-fact reply -> preserve safety read-back confirmation gate
    const primary = blockExtracted[0];
    const extras = blockExtracted.slice(1);
    const combinedSummary = combineLocalizedSummaries(blockExtracted);
    const readBack = `${piiPrefix}${learnedPrefix}${formatReadBackConfirmation(
      detectedLang,
      pickLocale(combinedSummary, detectedLang),
    )}`;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: readBack,
      language: detectedLang,
      timestamp: nowIso(),
      badge: learnedPhrase ? 'learned_phrase' : 'awaiting_confirmation',
    };

    return {
      nextState: {
        ...baseState,
        pendingCorrectionSource: null,
        pendingConfirmation: {
          step: primary.step,
          fieldLabel: primary.fieldLabel,
          spokenSummary: combinedSummary,
          parsedValue: primary.parsedValue,
          sourceUtterance: sanitized,
          ...(extras.length > 0
            ? { extraUpdates: extras.map((e) => ({ step: e.step, parsedValue: e.parsedValue })) }
            : {}),
        },
        transcript: [...transcript, agentEntry],
      },
      agentUtterance: readBack,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
      learnedPhrase,
    };
  }

  // 9. Stage 3: NEAR_MISS_QUESTION (e.g. "Did you sow a crop this season?" -> unlocks PMFBY)
  if (state.step === 'NEAR_MISS_QUESTION' && state.activeNearMiss) {
    const tri = parseTriState(sanitized);
    if (!tri) {
      const msg = `${piiPrefix}${pickLocale(PROMPTS.didNotCatch, detectedLang)} ${pickLocale(state.activeNearMiss.nearMiss!.question, detectedLang)}`;
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 're_asking',
      };
      return {
        nextState: { ...baseState, transcript: [...transcript, agentEntry] },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: piiCheck.redacted,
      };
    }

    const factKey = state.activeNearMiss.nearMiss!.factKey;
    const updatedFacts: CitizenFacts = {
      ...state.facts,
      nearMissAnswers: {
        ...state.facts.nearMissAnswers,
        [factKey]: tri,
      },
    };

    const unlockedNote =
      tri === state.activeNearMiss.nearMiss!.expectedAnswer
        ? detectedLang === 'hi'
          ? `बढ़िया! इससे ${state.activeNearMiss.localName.hi} भी आपकी सूची में जुड़ गई है। `
          : detectedLang === 'te'
            ? `బాగుంది! దీనితో ${state.activeNearMiss.localName.te} కూడా మీ జాబితాలో చేరింది. `
            : `Great — that also unlocks ${state.activeNearMiss.name} for your shortlist! `
        : '';

    return transitionToMatchingOrReview(
      baseState,
      updatedFacts,
      transcript,
      detectedLang,
      `${piiPrefix}${unlockedNote}`,
      languageSwitched,
      piiCheck.redacted,
    );
  }

  // 10. Stage 4 -> Stage 5: VISIT_CONFIRMATION -> DECIDED_WORK_COMPLETE
  if (state.step === 'VISIT_CONFIRMATION' && state.assignedAgent) {
    const confirm = isConfirmationIntent(sanitized);
    let chosenSlot: LocalizedText = state.assignedAgent.nextAvailableSlot;

    if (confirm === 'no') {
      // Offer alternative afternoon slot immediately and confirm
      chosenSlot = {
        en: 'Wednesday afternoon, 3:00 PM – 5:00 PM',
        hi: 'बुधवार दोपहर, 3:00 बजे से 5:00 बजे के बीच',
        te: 'బుధవారం మధ్యాహ్నం, 3:00 నుండి 5:00 గంటల మధ్య',
      };
    }

    const caseNumber = generateCaseNumber(state.facts.state);
    const agent = state.assignedAgent;
    const deadlines = collectSchemeDeadlines(state.matchedSchemes);
    const closingText = `${piiPrefix}${formatDecidedWorkClosing({
      lang: detectedLang,
      agentName: agent.name,
      agentRole: agent.role,
      centerName: agent.centerName,
      visitSlot: pickLocale(chosenSlot, detectedLang),
      schemeNames: state.matchedSchemes.map((m) => pickLocale(m.scheme.localName, detectedLang)),
      haveDocs: state.papers.have,
      missingDocs: state.papers.missing,
      caseNumber,
    })}`;

    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: closingText,
      language: detectedLang,
      timestamp: nowIso(),
      badge: 'confirmed',
    };

    const finalTranscript = [...transcript, agentEntry];

    const createdCase: HandoffCase = {
      caseNumber,
      createdAt: nowIso(),
      language: detectedLang,
      villageKey: agent.villageKey,
      agent,
      visitSlot: chosenSlot,
      facts: { ...state.facts, nearMissAnswers: { ...state.facts.nearMissAnswers } },
      matchedSchemeIds: state.matchedSchemes.map((m) => m.scheme.id),
      matchedSchemes: state.matchedSchemes.map((m) => ({
        id: m.scheme.id,
        name: m.scheme.name,
        category: m.scheme.category,
        level: m.scheme.level,
        agentAction: m.scheme.agentAction,
        matchedViaNearMiss: m.matchedViaNearMiss,
      })),
      papers: state.papers,
      deadlines,
      status: 'new',
      voiceUpdates: [
        {
          id: makeId('vu'),
          status: 'new',
          language: detectedLang,
          message: formatPostVisitVoiceUpdate({
            lang: detectedLang,
            status: 'new',
            caseNumber,
            agentName: agent.name,
            visitSlot: pickLocale(chosenSlot, detectedLang),
            schemeCount: state.matchedSchemes.length,
          }),
          timestamp: nowIso(),
        },
      ],
      transcript: finalTranscript,
      metadata: {
        redactionCount: nextRedactionCount,
        languageSwitches: updatedSwitches,
        noiseEvents: state.totalNoiseEvents,
        sentiment: inferCallSentiment(finalTranscript, {
          noiseEvents: state.totalNoiseEvents,
          redactionCount: nextRedactionCount,
          missingPapersCount: state.papers.missing.length,
        }),
      },
    };

    return {
      nextState: {
        ...baseState,
        step: 'DECIDED_WORK_COMPLETE',
        stageNumber: 5,
        confirmedVisitSlot: chosenSlot,
        caseNumber,
        transcript: finalTranscript,
      },
      agentUtterance: closingText,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: piiCheck.redacted,
      createdCase,
    };
  }

  // Already completed or escalated
  const doneMsg =
    detectedLang === 'hi'
      ? `आपका केस नंबर ${state.caseNumber ?? ''} दर्ज है। नया कॉल शुरू करने के लिए 'नया कॉल' दबाएं।`
      : detectedLang === 'te'
        ? `మీ కేసు నంబర్ ${state.caseNumber ?? ''} నమోదైంది. కొత్త కాల్ కోసం 'కొత్త కాల్' నొక్కండి.`
        : `Your case ${state.caseNumber ?? ''} is already saved and handed off to your local village agent. Tap New Call anytime to start another call.`;
  const agentEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'agent',
    text: doneMsg,
    language: detectedLang,
    timestamp: nowIso(),
  };
  return {
    nextState: { ...baseState, transcript: [...transcript, agentEntry] },
    agentUtterance: doneMsg,
    detectedLanguage: detectedLang,
    languageSwitched,
    piiRedacted: piiCheck.redacted,
  };
}

interface ExtractedMlFact {
  step: FsmStep;
  parsedValue: unknown;
  fieldLabel: LocalizedText;
  spokenSummary: LocalizedText;
}

const VALID_DOC_KEYS = new Set<DocumentKey>([
  'aadhaar',
  'ration_card',
  'bank_account',
  'land_papers',
  'job_card',
  'e_shram',
  'ayushman',
  'lpg',
]);

function extractMlFacts(ml: MlUnderstandingResult): ExtractedMlFact[] {
  const results: ExtractedMlFact[] = [];

  if (typeof ml.age === 'number' && ml.age >= 1 && ml.age <= 115) {
    results.push({
      step: 'Q1_AGE',
      parsedValue: Math.round(ml.age),
      fieldLabel: { en: 'Age', hi: 'आयु', te: 'వయస్సు' },
      spokenSummary: {
        en: `${Math.round(ml.age)}`,
        hi: `${Math.round(ml.age)}`,
        te: `${Math.round(ml.age)}`,
      },
    });
  }

  if (ml.gender) {
    const mappedGender = ml.gender === 'prefer_not_to_say' ? 'other' : ml.gender;
    if (mappedGender in GENDER_LABELS) {
      results.push({
        step: 'Q2_GENDER',
        parsedValue: mappedGender,
        fieldLabel: { en: 'Gender', hi: 'लिंग', te: 'లింగం' },
        spokenSummary: GENDER_LABELS[mappedGender],
      });
    }
  }

  if (ml.village || ml.district || ml.state) {
    const rawLoc = [ml.village, ml.district, ml.state].filter(Boolean).join(', ');
    const normalizedLoc = parseLocation(rawLoc);
    if (normalizedLoc && normalizedLoc !== 'unknown') {
      results.push({
        step: 'Q3_LOCATION',
        parsedValue: normalizedLoc,
        fieldLabel: { en: 'Location', hi: 'स्थान', te: 'ప్రాంతం' },
        spokenSummary: { en: normalizedLoc.raw, hi: normalizedLoc.raw, te: normalizedLoc.raw },
      });
    }
  }

  if (ml.occupation && ml.occupation in OCCUPATION_LABELS) {
    results.push({
      step: 'Q4_OCCUPATION',
      parsedValue: ml.occupation,
      fieldLabel: { en: 'Occupation', hi: 'काम / पेशा', te: 'వృత్తి' },
      spokenSummary: OCCUPATION_LABELS[ml.occupation],
    });
  }

  if (ml.incomeBand && ml.incomeBand in INCOME_LABELS) {
    results.push({
      step: 'Q5_INCOME',
      parsedValue: ml.incomeBand,
      fieldLabel: { en: 'Income Band', hi: 'आय वर्ग', te: 'ఆదాయ స్థాయి' },
      spokenSummary: INCOME_LABELS[ml.incomeBand],
    });
  }

  if (Array.isArray(ml.documents) && ml.documents.length > 0) {
    if (ml.documents.includes('none')) {
      results.push({
        step: 'Q6_DOCUMENTS',
        parsedValue: [],
        fieldLabel: { en: 'Documents Held', hi: 'कागज़ात', te: 'పత్రాలు' },
        spokenSummary: {
          en: 'no documents right now',
          hi: 'अभी कोई कागज़ नहीं',
          te: 'ప్రస్తుతం ఏ పత్రాలు లేవు',
        },
      });
    } else {
      const validDocs = ml.documents.filter((d): d is DocumentKey => VALID_DOC_KEYS.has(d as DocumentKey));
      if (validDocs.length > 0) {
        results.push({
          step: 'Q6_DOCUMENTS',
          parsedValue: validDocs,
          fieldLabel: { en: 'Documents Held', hi: 'कागज़ात', te: 'పత్రాలు' },
          spokenSummary: {
            en: validDocs.map((d) => DOCUMENT_LABELS[d].en).join(' and '),
            hi: validDocs.map((d) => DOCUMENT_LABELS[d].hi).join(' और '),
            te: validDocs.map((d) => DOCUMENT_LABELS[d].te).join(' మరియు '),
            ta: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'ta')).join(', '),
            kn: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'kn')).join(', '),
            ml: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'ml')).join(', '),
            mr: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'mr')).join(', '),
            bn: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'bn')).join(', '),
            gu: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'gu')).join(', '),
            pa: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'pa')).join(', '),
            or: validDocs.map((d) => pickLocale(DOCUMENT_LABELS[d], 'or')).join(', '),
          },
        });
      }
    }
  }

  if (ml.disabilityUdid && ml.disabilityUdid in TRISTATE_LABELS) {
    results.push({
      step: 'Q7_DISABILITY',
      parsedValue: ml.disabilityUdid,
      fieldLabel: {
        en: 'Disability Certificate (UDID)',
        hi: 'दिव्यांगता प्रमाण पत्र (UDID)',
        te: 'దివ్యాంగుల పత్రం (UDID)',
      },
      spokenSummary: TRISTATE_LABELS[ml.disabilityUdid],
    });
  }

  if (ml.category && ml.category in CATEGORY_LABELS) {
    results.push({
      step: 'Q8_CATEGORY',
      parsedValue: ml.category,
      fieldLabel: { en: 'Category', hi: 'वर्ग', te: 'వర్గం' },
      spokenSummary: CATEGORY_LABELS[ml.category],
    });
  }

  return results;
}

function combineLocalizedSummaries(items: ExtractedMlFact[]): LocalizedText {
  const joinFor = (lang: SupportedLanguage) =>
    items.map((item) => pickLocale(item.spokenSummary, lang)).join(', ');
  return {
    en: joinFor('en'),
    hi: joinFor('hi'),
    te: joinFor('te'),
    ta: joinFor('ta'),
    kn: joinFor('kn'),
    ml: joinFor('ml'),
    mr: joinFor('mr'),
    bn: joinFor('bn'),
    gu: joinFor('gu'),
    pa: joinFor('pa'),
    or: joinFor('or'),
  };
}

/**
 * Decides whether a caller utterance should invoke the fast ML understanding route
 * (e.g., deterministic parser couldn't parse colloquial phrasing, caller asked a side question,
 * or caller spoke a rich multi-fact sentence).
 */
export function needsMlUnderstanding(
  prevState: CallState,
  firstPass: TurnResult,
  sanitizedInput: string,
): boolean {
  if (
    firstPass.piiRedacted ||
    prevState.step === 'IDLE' ||
    prevState.step === 'DECIDED_WORK_COMPLETE' ||
    prevState.step === 'ESCALATED_TO_HUMAN'
  ) {
    return false;
  }

  const trimmed = sanitizedInput.trim();
  if (
    !trimmed ||
    isNoisyInput(trimmed) ||
    isLikelyGibberishInput(trimmed) ||
    isScopeDriftOrPromptInjection(trimmed) ||
    isClosedSchemeQuery(trimmed) ||
    isHumanEscalationRequest(trimmed) ||
    isDistressSignal(trimmed)
  ) {
    return false;
  }

  // Caller asked a side question (e.g. "Is this free?", "Who will visit?")
  if (
    /\?/.test(trimmed) ||
    /^(what|why|how|who|when|where|is this|are you|will you|do i|can i|can you|kya|kaise|kaun|kab|emi|ela|evaru)\b/i.test(
      trimmed,
    )
  ) {
    return true;
  }

  const lastEntry = firstPass.nextState.transcript[firstPass.nextState.transcript.length - 1];
  if (lastEntry?.badge === 're_asking') {
    return true;
  }

  // Pending confirmation did not resolve to confirm, deny, or inline correction
  if (
    prevState.pendingConfirmation &&
    firstPass.nextState.pendingConfirmation &&
    JSON.stringify(firstPass.nextState.pendingConfirmation.parsedValue) ===
      JSON.stringify(prevState.pendingConfirmation.parsedValue)
  ) {
    return true;
  }

  // If deterministic parser already answered the current core step (or built a clean confirmation for it),
  // skip redundant ML network round-trip so responses stay instant and deterministic.
  const countAnswered = (facts: CitizenFacts) =>
    CORE_QUESTION_SEQUENCE.filter((step) => isStepAnswered(facts, step)).length;
  const prevAnswered = countAnswered(prevState.facts);
  const nextAnswered = countAnswered(firstPass.nextState.facts);
  if (nextAnswered > prevAnswered) {
    return false;
  }
  if (
    CORE_QUESTION_SEQUENCE.includes(prevState.step) &&
    firstPass.nextState.pendingConfirmation?.step === prevState.step
  ) {
    return false;
  }

  // Rich multi-fact sentence (5+ words) during greeting or when deterministic parser did not resolve the step
  const wordCount = trimmed.split(/\s+/).length;
  if (
    wordCount >= 5 &&
    !prevState.pendingConfirmation &&
    (prevState.step === 'GREETING_AND_SAFETY' || CORE_QUESTION_SEQUENCE.includes(prevState.step))
  ) {
    return true;
  }

  return false;
}

/**
 * Applies structured ML understanding from `/api/understand` cleanly onto the FSM state
 * while preserving mandatory read-back confirmations, PII safety, and full transcript integrity.
 */
export function applyMlUnderstanding(
  state: CallState,
  rawInput: string,
  ml: MlUnderstandingResult,
): TurnResult | null {
  if (!ml.enhanced || state.step === 'IDLE') return null;

  const piiCheck = redactSensitivePii(rawInput);
  const sanitized = piiCheck.sanitizedText.trim();
  if (piiCheck.redacted) return null;

  const detectedLang = state.languageLocked
    ? detectLanguageFromUtterance(sanitized, state.language, { languageLocked: true })
    : (ml.detectedLanguage ?? detectLanguageFromUtterance(sanitized, state.language));
  const languageSwitched = detectedLang !== state.language;
  const updatedSwitches = state.languageSwitches.includes(detectedLang)
    ? state.languageSwitches
    : [...state.languageSwitches, detectedLang];

  const citizenEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'citizen',
    text: sanitized,
    language: detectedLang,
    timestamp: nowIso(),
    badge: languageSwitched ? 'language_switch' : undefined,
  };

  const transcript = [...state.transcript, citizenEntry];
  const baseState: CallState = {
    ...state,
    language: detectedLang,
    languageSwitches: updatedSwitches,
    consecutiveNoiseCount: 0,
    transcript,
  };

  // 1. Human escalation intent
  if (ml.intent === 'human') {
    return escalateToHuman(baseState, 'caller_requested_human');
  }

  // 2. Repeat intent
  if (ml.intent === 'repeat') {
    const repeatText = state.pendingConfirmation
      ? formatReadBackConfirmation(
          detectedLang,
          pickLocale(state.pendingConfirmation.spokenSummary, detectedLang),
        )
      : state.step === 'NEAR_MISS_QUESTION' && state.activeNearMiss?.nearMiss
        ? pickLocale(state.activeNearMiss.nearMiss.question, detectedLang)
        : CORE_QUESTION_SEQUENCE.includes(state.step)
          ? getQuestionPrompt(state.step, detectedLang)
          : pickLocale(PROMPTS.greeting, detectedLang);
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: repeatText,
      language: detectedLang,
      timestamp: nowIso(),
    };
    return {
      nextState: { ...baseState, transcript: [...transcript, agentEntry] },
      agentUtterance: repeatText,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: false,
    };
  }

  // 3. Unexpected citizen side question (e.g. "Is this free?", "Will I lose my ration card?", "How much does IGNOAPS give?")
  const replyText = (ml.contextualReply || ml.streamedSpeechText || '').trim();
  const isOpenQuestion = isMidCallQuestion(
    sanitized,
    state.step,
    Boolean(state.pendingConfirmation),
  );
  if (ml.intent === 'question' && replyText) {
    const pausedPrompt = getPausedStepPrompt(state, detectedLang);
    const resumeBridge = formatResumeBridge(pausedPrompt, detectedLang);
    const msg = resumeBridge ? `${replyText} ${resumeBridge}` : replyText;
    const agentEntry: TranscriptEntry = {
      id: makeId('t'),
      speaker: 'agent',
      text: msg,
      language: detectedLang,
      timestamp: nowIso(),
      badge: 'qa_answer',
    };
    return {
      nextState: { ...baseState, transcript: [...transcript, agentEntry] },
      agentUtterance: msg,
      detectedLanguage: detectedLang,
      languageSwitched,
      piiRedacted: false,
      answeredMidCallQuestion: true,
    };
  }
  // If deterministic detector identified an open mid-call question and ML did not return a grounded question reply,
  // return null so the deterministic 85-scheme RAG answer from firstPass is preserved intact!
  if (isOpenQuestion) {
    return null;
  }

  const extracted = extractMlFacts(ml);

  // 4. While awaiting read-back confirmation
  if (state.pendingConfirmation) {
    if (ml.intent === 'confirm') {
      const confirmedResult = processCallerTurn(state, 'Yes', { explicitLanguage: detectedLang });
      // Preserve the caller's actual natural phrasing in transcript instead of synthetic "Yes"
      const patchedTranscript = confirmedResult.nextState.transcript.map((entry, idx) =>
        idx === confirmedResult.nextState.transcript.length - 2
          ? { ...entry, text: sanitized }
          : entry,
      );
      return {
        ...confirmedResult,
        nextState: { ...confirmedResult.nextState, transcript: patchedTranscript },
      };
    }

    if (ml.intent === 'correction') {
      const targetFact =
        extracted.find((item) => item.step === state.pendingConfirmation!.step) ?? extracted[0];
      if (targetFact) {
        const readBack = formatReadBackConfirmation(
          detectedLang,
          pickLocale(targetFact.spokenSummary, detectedLang),
        );
        const agentEntry: TranscriptEntry = {
          id: makeId('t'),
          speaker: 'agent',
          text: readBack,
          language: detectedLang,
          timestamp: nowIso(),
          badge: 'awaiting_confirmation',
        };
        return {
          nextState: {
            ...baseState,
            pendingConfirmation: {
              step: targetFact.step,
              fieldLabel: targetFact.fieldLabel,
              spokenSummary: targetFact.spokenSummary,
              parsedValue: targetFact.parsedValue,
            },
            transcript: [...transcript, agentEntry],
          },
          agentUtterance: readBack,
          detectedLanguage: detectedLang,
          languageSwitched,
          piiRedacted: false,
        };
      }
    }

    if (ml.intent === 'deny') {
      const reAskStep = state.pendingConfirmation.step;
      const msg = `${pickLocale(PROMPTS.reAskPrefix, detectedLang)} ${getQuestionPrompt(reAskStep, detectedLang)}`;
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 're_asking',
      };
      return {
        nextState: {
          ...baseState,
          step: reAskStep,
          pendingConfirmation: null,
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: false,
      };
    }

    return null;
  }

  // 5. During GREETING_AND_SAFETY
  if (state.step === 'GREETING_AND_SAFETY') {
    if (ml.intent === 'deny') {
      const msg = pickLocale(PROMPTS.callbackScheduled, detectedLang);
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: msg,
        language: detectedLang,
        timestamp: nowIso(),
      };
      return {
        nextState: { ...baseState, transcript: [...transcript, agentEntry] },
        agentUtterance: msg,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: false,
      };
    }

    if (extracted.length > 0) {
      // Dynamic flow: skip redundant read-back when clearly affirmative & detailed or multi-fact block!
      if (isClearlyAffirmativeAndDetailed(sanitized, extracted)) {
        let committedFacts = { ...state.facts };
        for (const item of extracted) {
          committedFacts = commitFactToProfile(committedFacts, item.step, item.parsedValue);
        }
        const combinedSummary = combineLocalizedSummaries(extracted);
        const ack = formatDynamicCommitAck(detectedLang, pickLocale(combinedSummary, detectedLang));
        const confirmedTranscript = transcript.map((entry, idx) =>
          idx === transcript.length - 1 ? { ...entry, badge: 'confirmed' as const } : entry,
        );
        const nextStep = findNextUnansweredCoreStep(committedFacts, extracted[0].step);
        if (nextStep) {
          const nextPrompt = `${ack} ${getBlockAwarePrompt(nextStep, committedFacts, detectedLang)}`;
          const agentEntry: TranscriptEntry = {
            id: makeId('t'),
            speaker: 'agent',
            text: nextPrompt,
            language: detectedLang,
            timestamp: nowIso(),
          };
          return {
            nextState: {
              ...baseState,
              step: nextStep,
              stageNumber: 1,
              facts: committedFacts,
              pendingConfirmation: null,
              transcript: [...confirmedTranscript, agentEntry],
            },
            agentUtterance: nextPrompt,
            detectedLanguage: detectedLang,
            languageSwitched,
            piiRedacted: false,
          };
        }
        return transitionToMatchingOrReview(
          baseState,
          committedFacts,
          confirmedTranscript,
          detectedLang,
          `${ack} `,
          languageSwitched,
          false,
        );
      }

      const [primary, ...rest] = extracted;
      const combinedSummary = combineLocalizedSummaries(extracted);
      const readBack = formatReadBackConfirmation(
        detectedLang,
        pickLocale(combinedSummary, detectedLang),
      );
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: readBack,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 'awaiting_confirmation',
      };
      return {
        nextState: {
          ...baseState,
          step: primary.step,
          stageNumber: 1,
          pendingConfirmation: {
            step: primary.step,
            fieldLabel: primary.fieldLabel,
            spokenSummary: combinedSummary,
            parsedValue: primary.parsedValue,
            extraUpdates: rest.map((r) => ({ step: r.step, parsedValue: r.parsedValue })),
          },
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: readBack,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: false,
      };
    }

    if (ml.intent === 'confirm') {
      const q1 = getBlockAwarePrompt('Q1_AGE', state.facts, detectedLang);
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: q1,
        language: detectedLang,
        timestamp: nowIso(),
      };
      return {
        nextState: {
          ...baseState,
          step: 'Q1_AGE',
          stageNumber: 1,
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: q1,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: false,
      };
    }

    return null;
  }

  // 6. During Q1..Q8 core questions (supports dynamic block commits + single-fact read-back)
  if (CORE_QUESTION_SEQUENCE.includes(state.step)) {
    if (ml.intent === 'unknown' && extracted.length === 0) {
      const unknownParsed = buildPendingConfirmationForStep(state.step, 'I do not know');
      if (unknownParsed) {
        const readBack = formatReadBackConfirmation(
          detectedLang,
          pickLocale(unknownParsed.spokenSummary, detectedLang),
        );
        const agentEntry: TranscriptEntry = {
          id: makeId('t'),
          speaker: 'agent',
          text: readBack,
          language: detectedLang,
          timestamp: nowIso(),
          badge: 'awaiting_confirmation',
        };
        return {
          nextState: {
            ...baseState,
            pendingConfirmation: {
              step: state.step,
              fieldLabel: unknownParsed.fieldLabel,
              spokenSummary: unknownParsed.spokenSummary,
              parsedValue: unknownParsed.parsedValue,
            },
            transcript: [...transcript, agentEntry],
          },
          agentUtterance: readBack,
          detectedLanguage: detectedLang,
          languageSwitched,
          piiRedacted: false,
        };
      }
    }

    if (extracted.length > 0) {
      const primary = extracted.find((item) => item.step === state.step) ?? extracted[0];
      const extras = extracted.filter((item) => item.step !== primary.step);
      const ordered = [primary, ...extras];

      // Dynamic confirmation skip when clearly affirmative & detailed or multi-fact block!
      if (isClearlyAffirmativeAndDetailed(sanitized, ordered)) {
        let committedFacts = { ...state.facts };
        for (const item of ordered) {
          committedFacts = commitFactToProfile(committedFacts, item.step, item.parsedValue);
        }
        const combinedSummary = combineLocalizedSummaries(ordered);
        const ack = formatDynamicCommitAck(detectedLang, pickLocale(combinedSummary, detectedLang));
        const confirmedTranscript = transcript.map((entry, idx) =>
          idx === transcript.length - 1 ? { ...entry, badge: 'confirmed' as const } : entry,
        );
        const nextStep = findNextUnansweredCoreStep(committedFacts, primary.step);

        if (nextStep) {
          const nextPrompt = `${ack} ${getBlockAwarePrompt(nextStep, committedFacts, detectedLang)}`;
          const agentEntry: TranscriptEntry = {
            id: makeId('t'),
            speaker: 'agent',
            text: nextPrompt,
            language: detectedLang,
            timestamp: nowIso(),
          };
          return {
            nextState: {
              ...baseState,
              step: nextStep,
              stageNumber: 1,
              facts: committedFacts,
              pendingConfirmation: null,
              transcript: [...confirmedTranscript, agentEntry],
            },
            agentUtterance: nextPrompt,
            detectedLanguage: detectedLang,
            languageSwitched,
            piiRedacted: false,
          };
        }

        return transitionToMatchingOrReview(
          baseState,
          committedFacts,
          confirmedTranscript,
          detectedLang,
          `${ack} `,
          languageSwitched,
          false,
        );
      }

      const combinedSummary = combineLocalizedSummaries(ordered);
      const readBack = formatReadBackConfirmation(
        detectedLang,
        pickLocale(combinedSummary, detectedLang),
      );
      const agentEntry: TranscriptEntry = {
        id: makeId('t'),
        speaker: 'agent',
        text: readBack,
        language: detectedLang,
        timestamp: nowIso(),
        badge: 'awaiting_confirmation',
      };
      return {
        nextState: {
          ...baseState,
          pendingConfirmation: {
            step: primary.step,
            fieldLabel: primary.fieldLabel,
            spokenSummary: combinedSummary,
            parsedValue: primary.parsedValue,
            extraUpdates: extras.map((e) => ({ step: e.step, parsedValue: e.parsedValue })),
          },
          transcript: [...transcript, agentEntry],
        },
        agentUtterance: readBack,
        detectedLanguage: detectedLang,
        languageSwitched,
        piiRedacted: false,
      };
    }

    return null;
  }

  // 7. During NEAR_MISS_QUESTION
  if (state.step === 'NEAR_MISS_QUESTION' && state.activeNearMiss) {
    const tri =
      ml.nearMissAnswer === 'yes' || ml.nearMissAnswer === 'no' || ml.nearMissAnswer === 'unknown'
        ? ml.nearMissAnswer
        : ml.intent === 'confirm'
          ? 'yes'
          : ml.intent === 'deny'
            ? 'no'
            : ml.intent === 'unknown'
              ? 'unknown'
              : null;
    if (tri) {
      const res = processCallerTurn(
        state,
        tri === 'yes' ? 'Yes' : tri === 'no' ? 'No' : 'I do not know',
        { explicitLanguage: detectedLang },
      );
      const patchedTranscript = res.nextState.transcript.map((entry, idx) =>
        idx === res.nextState.transcript.length - 2 ? { ...entry, text: sanitized } : entry,
      );
      return {
        ...res,
        nextState: { ...res.nextState, transcript: patchedTranscript },
      };
    }
    return null;
  }

  // 8. During VISIT_CONFIRMATION
  if (state.step === 'VISIT_CONFIRMATION' && state.assignedAgent) {
    if (ml.intent === 'confirm' || ml.intent === 'deny') {
      const res = processCallerTurn(state, ml.intent === 'confirm' ? 'Yes' : 'No', {
        explicitLanguage: detectedLang,
      });
      const patchedTranscript = res.nextState.transcript.map((entry, idx) =>
        idx === res.nextState.transcript.length - 2 ? { ...entry, text: sanitized } : entry,
      );
      return {
        ...res,
        nextState: { ...res.nextState, transcript: patchedTranscript },
      };
    }
  }

  return null;
}

/**
 * Applies a server-side Google Search grounded Q&A response (`gemini-4-hydrogen` + `googleSearch`)
 * to a mid-call question turn while preserving the exact paused FSM step, redacting PII,
 * attaching verified source links, and appending a smooth resume bridge.
 */
export function applyGroundedQaOverride(
  state: CallState,
  rawQuestion: string,
  groundedAnswer: string,
  sources: GroundingSource[],
  detectedLang: SupportedLanguage,
): TurnResult {
  const pii = redactSensitivePii(rawQuestion);
  const sanitizedQuestion = pii.sanitizedText;
  const languageSwitched = detectedLang !== state.language;
  const languageSwitches = languageSwitched
    ? Array.from(new Set([...state.languageSwitches, detectedLang]))
    : state.languageSwitches;

  const citizenEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'citizen',
    text: sanitizedQuestion,
    language: detectedLang,
    timestamp: nowIso(),
    badge: pii.redacted ? 'redacted' : languageSwitched ? 'language_switch' : undefined,
  };

  const cleanAnswer = redactSensitivePii(groundedAnswer).sanitizedText.trim();
  const pausedPrompt = getPausedStepPrompt(state, detectedLang);
  const resumeBridge = formatResumeBridge(pausedPrompt, detectedLang);
  const piiReminder = pii.redacted ? `${pickLocale(PROMPTS.piiWarning, detectedLang)} ` : '';
  const combinedUtterance = resumeBridge
    ? `${piiReminder}${cleanAnswer} ${resumeBridge}`
    : `${piiReminder}${cleanAnswer}`;

  const safeSources = sources
    .filter((s) => typeof s?.uri === 'string' && /^https?:\/\//i.test(s.uri))
    .slice(0, 4);

  const agentEntry: TranscriptEntry = {
    id: makeId('t'),
    speaker: 'agent',
    text: combinedUtterance,
    language: detectedLang,
    timestamp: nowIso(),
    badge: safeSources.length > 0 ? 'search_grounded' : 'qa_answer',
    sources: safeSources.length > 0 ? safeSources : undefined,
  };

  return {
    nextState: {
      ...state,
      language: detectedLang,
      languageSwitches,
      redactionCount: state.redactionCount + (pii.redacted ? 1 : 0),
      consecutiveNoiseCount: 0,
      transcript: [...state.transcript, citizenEntry, agentEntry],
    },
    agentUtterance: combinedUtterance,
    detectedLanguage: detectedLang,
    languageSwitched,
    piiRedacted: pii.redacted,
    answeredMidCallQuestion: true,
  };
}

/**
 * Merges real-time facts extracted by `gemini-3.8-live` function calling into `CallState`,
 * dynamically updating the 8-Fact Verification Ledger, active matched schemes (excluding closed PMGDISHA),
 * unified papers checklist, and nearest verified village agent.
 */
export function applyLiveExtractedFacts(
  state: CallState,
  extracted: {
    age?: number;
    gender?: string;
    village?: string;
    district?: string;
    state?: string;
    occupation?: string;
    incomeBand?: string;
    documents?: string[];
    disabilityUdid?: string;
    category?: string;
  },
): CallState {
  const nextFacts: CitizenFacts = { ...state.facts };

  if (typeof extracted.age === 'number' && extracted.age >= 1 && extracted.age <= 110) {
    const rounded = Math.round(extracted.age);
    nextFacts.age = rounded;
    nextFacts.ageBand = deriveAgeBand(rounded);
  }

  if (
    extracted.gender === 'male' ||
    extracted.gender === 'female' ||
    extracted.gender === 'other'
  ) {
    nextFacts.gender = extracted.gender;
  } else if (extracted.gender === 'prefer_not_to_say') {
    nextFacts.gender = 'unknown';
  }

  const cleanVillage =
    typeof extracted.village === 'string'
      ? redactSensitivePii(extracted.village).sanitizedText.trim()
      : '';
  const cleanDistrict =
    typeof extracted.district === 'string'
      ? redactSensitivePii(extracted.district).sanitizedText.trim()
      : '';
  const cleanState =
    typeof extracted.state === 'string'
      ? redactSensitivePii(extracted.state).sanitizedText.trim()
      : '';

  if (cleanVillage || cleanDistrict || cleanState) {
    const locationJoined = [cleanVillage, cleanDistrict, cleanState].filter(Boolean).join(', ');
    const parsedLoc = parseLocation(locationJoined);
    const resolvedLoc = parsedLoc && parsedLoc !== 'unknown' ? parsedLoc : null;
    nextFacts.village = resolvedLoc?.village ?? (cleanVillage || nextFacts.village);
    nextFacts.district = resolvedLoc?.district ?? (cleanDistrict || nextFacts.district);
    nextFacts.state = resolvedLoc?.state ?? (cleanState || nextFacts.state);
    nextFacts.locationRaw =
      resolvedLoc?.raw ??
      [nextFacts.village, nextFacts.district, nextFacts.state].filter(Boolean).join(', ');
  }

  const validOccupations = new Set([
    'farmer',
    'wage_worker',
    'job_seeker',
    'street_vendor',
    'homemaker',
    'artisan',
    'small_business',
    'student',
    'senior_retired',
  ]);
  if (typeof extracted.occupation === 'string' && validOccupations.has(extracted.occupation)) {
    nextFacts.occupation = extracted.occupation as CitizenFacts['occupation'];
  }

  if (
    extracted.incomeBand === 'low' ||
    extracted.incomeBand === 'medium' ||
    extracted.incomeBand === 'higher' ||
    extracted.incomeBand === 'unknown'
  ) {
    nextFacts.incomeBand = extracted.incomeBand;
  }

  if (Array.isArray(extracted.documents) && extracted.documents.length > 0) {
    const validDocs = new Set<DocumentKey>([
      'aadhaar',
      'ration_card',
      'bank_account',
      'land_papers',
      'job_card',
      'e_shram',
      'ayushman',
      'lpg',
    ]);
    const filtered = extracted.documents.filter((d): d is DocumentKey =>
      validDocs.has(d as DocumentKey),
    );
    if (extracted.documents.includes('none')) {
      nextFacts.documents = [];
    } else if (filtered.length > 0) {
      const existing = Array.isArray(nextFacts.documents) ? nextFacts.documents : [];
      nextFacts.documents = Array.from(new Set([...existing, ...filtered]));
    }
  }

  if (
    extracted.disabilityUdid === 'yes' ||
    extracted.disabilityUdid === 'no' ||
    extracted.disabilityUdid === 'unknown'
  ) {
    nextFacts.disabilityUdid = extracted.disabilityUdid;
  }

  const validCategories = new Set([
    'sc',
    'st',
    'obc',
    'minority',
    'general',
    'prefer_not_to_say',
    'unknown',
  ]);
  if (typeof extracted.category === 'string' && validCategories.has(extracted.category)) {
    nextFacts.category = extracted.category as CitizenFacts['category'];
  }

  const confirmedCount = [
    nextFacts.age !== null,
    nextFacts.gender !== null,
    nextFacts.locationRaw !== null,
    nextFacts.occupation !== null,
    nextFacts.incomeBand !== null,
    nextFacts.documents !== null,
    nextFacts.disabilityUdid !== null,
    nextFacts.category !== null,
  ].filter(Boolean).length;

  let matchedSchemes = state.matchedSchemes;
  let papers = state.papers;
  let assignedAgent = state.assignedAgent;
  let stageNumber = state.stageNumber;

  if (confirmedCount >= 2) {
    const evalResult = evaluateSchemes(nextFacts);
    matchedSchemes = evalResult.matched;
    papers = buildUnifiedPapersChecklist(matchedSchemes, nextFacts.documents);
    stageNumber = confirmedCount >= 6 ? 4 : 2;
  }
  if (nextFacts.village || nextFacts.district || nextFacts.state) {
    assignedAgent = findNearestVillageAgent(
      nextFacts.village,
      nextFacts.district,
      nextFacts.state,
    );
  }

  return {
    ...state,
    stageNumber: Math.max(state.stageNumber, stageNumber) as CallState['stageNumber'],
    facts: nextFacts,
    matchedSchemes,
    papers,
    assignedAgent,
  };
}


