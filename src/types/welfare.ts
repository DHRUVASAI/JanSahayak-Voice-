export type SupportedLanguage =
  | 'en'
  | 'hi'
  | 'te'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'mr'
  | 'bn'
  | 'gu'
  | 'pa'
  | 'or';

export type CallSentiment = 'positive' | 'neutral' | 'concerned';

export type AgeBand = 'under_18' | '18_30' | '18_59' | '60_plus' | 'unknown';

export type GenderOption = 'male' | 'female' | 'other' | 'unknown';

export type OccupationOption =
  | 'farmer'
  | 'wage_worker'
  | 'job_seeker'
  | 'street_vendor'
  | 'homemaker'
  | 'artisan'
  | 'small_business'
  | 'student'
  | 'senior_retired'
  | 'unknown';

export type IncomeBand = 'low' | 'medium' | 'higher' | 'unknown';

export type DocumentKey =
  | 'aadhaar'
  | 'ration_card'
  | 'bank_account'
  | 'land_papers'
  | 'job_card'
  | 'e_shram'
  | 'ayushman'
  | 'lpg';

export type TriState = 'yes' | 'no' | 'unknown';

export type CategoryOption =
  | 'sc'
  | 'st'
  | 'obc'
  | 'minority'
  | 'general'
  | 'prefer_not_to_say'
  | 'unknown';

export type SchemeCategory =
  | 'Health'
  | 'Food'
  | 'Housing'
  | 'Pensions'
  | 'Farming'
  | 'Work & Skills'
  | 'Business'
  | 'Women & Children'
  | 'Students'
  | 'SC/ST/OBC/Minority'
  | 'Disability'
  | 'Seniors'
  | 'Safety Net'
  | 'Energy & Home'
  | 'Telangana State';

export interface LocalizedText {
  en: string;
  hi: string;
  te: string;
  ta?: string;
  kn?: string;
  ml?: string;
  mr?: string;
  bn?: string;
  gu?: string;
  pa?: string;
  or?: string;
}

export interface NearMissRule {
  factKey: string;
  question: LocalizedText;
  expectedAnswer: 'yes' | 'no';
  requiresSchemeId?: string;
}

export interface SchemeDefinition {
  id: string;
  name: string;
  localName: LocalizedText;
  category: SchemeCategory;
  level: 'central' | 'telangana';
  universal?: boolean;
  closed?: boolean;
  summary: LocalizedText;
  agentAction: LocalizedText;
  requiredPapers: DocumentKey[];
  eligibility: {
    ageBands?: AgeBand[];
    minAge?: number;
    maxAge?: number;
    genders?: GenderOption[];
    occupations?: OccupationOption[];
    incomeBands?: IncomeBand[];
    categories?: CategoryOption[];
    requiresDisability?: boolean;
    states?: string[];
  };
  nearMiss?: NearMissRule;
  deadlineNote?: LocalizedText;
}

export interface CitizenFacts {
  age: number | 'unknown' | null;
  ageBand: AgeBand | null;
  gender: GenderOption | null;
  state: string | null;
  district: string | null;
  village: string | null;
  locationRaw: string | null;
  occupation: OccupationOption | null;
  incomeBand: IncomeBand | null;
  documents: DocumentKey[] | 'unknown' | null;
  disabilityUdid: TriState | null;
  category: CategoryOption | null;
  nearMissAnswers: Record<string, TriState>;
}

export type CallStageNumber = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type FsmStep =
  | 'IDLE'
  | 'GREETING_AND_SAFETY'
  | 'Q1_AGE'
  | 'Q2_GENDER'
  | 'Q3_LOCATION'
  | 'Q4_OCCUPATION'
  | 'Q5_INCOME'
  | 'Q6_DOCUMENTS'
  | 'Q7_DISABILITY'
  | 'Q8_CATEGORY'
  | 'NEAR_MISS_QUESTION'
  | 'PAPERS_AND_SCHEMES_REVIEW'
  | 'VISIT_CONFIRMATION'
  | 'DECIDED_WORK_COMPLETE'
  | 'NOISE_RECOVERY_OFFER'
  | 'ESCALATED_TO_HUMAN';

export interface PendingConfirmation {
  step: FsmStep;
  fieldLabel: LocalizedText;
  spokenSummary: LocalizedText;
  parsedValue: unknown;
  sourceUtterance?: string;
  extraUpdates?: Array<{ step: FsmStep; parsedValue: unknown }>;
}

export interface PapersChecklist {
  have: DocumentKey[];
  missing: DocumentKey[];
}

export interface VillageAgent {
  id: string;
  name: string;
  role: 'CSC VLE' | 'India Post Postman' | 'Bank Mitra';
  villageKey: string;
  village: string;
  district: string;
  state: string;
  centerName: string;
  distanceKm: number;
  languages: SupportedLanguage[];
  nextAvailableSlot: LocalizedText;
}

export type CaseStatus = 'new' | 'agent_assigned' | 'visit_done' | 'filed' | 'done';

export interface OutboundVoiceUpdate {
  id: string;
  status: CaseStatus;
  language: SupportedLanguage;
  message: string;
  timestamp: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface TranscriptEntry {
  id: string;
  speaker: 'agent' | 'citizen' | 'system';
  text: string;
  language: SupportedLanguage;
  timestamp: string;
  sources?: GroundingSource[];
  badge?:
    | 'confirmed'
    | 'awaiting_confirmation'
    | 're_asking'
    | 'redacted'
    | 'language_switch'
    | 'near_miss'
    | 'escalated'
    | 'learned_phrase'
    | 'qa_answer'
    | 'search_grounded'
    | 'live_voice'
    | 'transcribed';
}

export interface MatchedSchemeResult {
  scheme: SchemeDefinition;
  matchedViaNearMiss?: boolean;
}

export interface HandoffCase {
  caseNumber: string;
  createdAt: string;
  language: SupportedLanguage;
  villageKey: string;
  agent: VillageAgent;
  visitSlot: LocalizedText;
  facts: CitizenFacts;
  matchedSchemeIds: string[];
  matchedSchemes: Array<{
    id: string;
    name: string;
    category: SchemeCategory;
    level: 'central' | 'telangana';
    agentAction: LocalizedText;
    matchedViaNearMiss?: boolean;
  }>;
  papers: PapersChecklist;
  deadlines: LocalizedText[];
  status: CaseStatus;
  voiceUpdates: OutboundVoiceUpdate[];
  transcript: TranscriptEntry[];
  metadata: {
    redactionCount: number;
    languageSwitches: SupportedLanguage[];
    noiseEvents: number;
    sentiment?: CallSentiment;
  };
}

export type EscalationReason = 'caller_requested_human' | 'repeated_line_noise' | 'caller_distress';

export interface EscalationTicket {
  id: string;
  createdAt: string;
  reason: EscalationReason;
  language: SupportedLanguage;
  stageReached: FsmStep;
  factsCollected: CitizenFacts;
  transcript: TranscriptEntry[];
  resolved: boolean;
}

export interface CallState {
  step: FsmStep;
  stageNumber: CallStageNumber;
  language: SupportedLanguage;
  languageLocked?: boolean;
  languageSwitches: SupportedLanguage[];
  facts: CitizenFacts;
  pendingConfirmation: PendingConfirmation | null;
  pendingNearMissQueue: SchemeDefinition[];
  activeNearMiss: SchemeDefinition | null;
  matchedSchemes: MatchedSchemeResult[];
  papers: PapersChecklist;
  assignedAgent: VillageAgent | null;
  confirmedVisitSlot: LocalizedText | null;
  caseNumber: string | null;
  consecutiveNoiseCount: number;
  totalNoiseEvents: number;
  redactionCount: number;
  transcript: TranscriptEntry[];
  lastStepBeforeNoise: FsmStep | null;
  pendingCorrectionSource?: {
    step: FsmStep;
    phrase: string;
    language: SupportedLanguage;
  } | null;
}
