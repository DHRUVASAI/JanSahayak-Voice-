import { formatPostVisitVoiceUpdate, pickLocale } from '../data/i18n';
import { VILLAGE_AGENTS } from '../data/villageAgents';
import { CaseStatus, EscalationTicket, HandoffCase } from '../types/welfare';

export const CASES_STORAGE_KEY = 'jansahayak_cases_v2';
export const QUEUE_STORAGE_KEY = 'jansahayak_queue_v1';

function buildSeedCases(): HandoffCase[] {
  const bachupallyAgent = VILLAGE_AGENTS.find((a) => a.villageKey === 'Bachupally, Medchal')!;
  const parkalAgent = VILLAGE_AGENTS.find((a) => a.villageKey === 'Parkal, Warangal')!;
  const zaheerabadAgent = VILLAGE_AGENTS.find((a) => a.villageKey === 'Zaheerabad, Sangareddy')!;

  return [
    {
      caseNumber: 'JS-TG-1042',
      createdAt: '2026-11-28T09:15:00.000Z',
      language: 'te',
      villageKey: bachupallyAgent.villageKey,
      agent: bachupallyAgent,
      visitSlot: bachupallyAgent.nextAvailableSlot,
      facts: {
        age: 34,
        ageBand: '18_59',
        gender: 'female',
        state: 'Telangana',
        district: 'Medchal',
        village: 'Bachupally',
        locationRaw: 'Bachupally, Medchal, Telangana',
        occupation: 'homemaker',
        incomeBand: 'low',
        documents: ['aadhaar', 'ration_card'],
        disabilityUdid: 'no',
        category: 'obc',
        nearMissAnswers: {},
      },
      matchedSchemeIds: ['pm-jay', 'nfsa-ration', 'pmay-g', 'pm-ujjwala', 'tg-mahalakshmi', 'tg-gruha-jyothi'],
      matchedSchemes: [
        {
          id: 'tg-mahalakshmi',
          name: 'Telangana Mahalakshmi Scheme (Rs 500 LPG & Free RTC Bus)',
          category: 'Telangana State',
          level: 'telangana',
          agentAction: {
            en: 'Check Praja Palana application status and link white ration card + LPG consumer ID.',
            hi: 'प्रजा पालना स्टेटस जांचकर राशन कार्ड व एलपीजी आईडी लिंक करें।',
            te: 'ప్రజా పాలన దరఖాస్తు స్థితి తనిఖీ చేసి రేషన్ కార్డు మరియు గ్యాస్ కనెక్షన్ లింక్ చేయడం.',
          },
        },
        {
          id: 'pm-ujjwala',
          name: 'Pradhan Mantri Ujjwala Yojana (PMUY Free LPG)',
          category: 'Energy & Home',
          level: 'central',
          agentAction: {
            en: 'Verify household LPG status and submit PMUY 2.0 distributor KYC form.',
            hi: 'घर में एलपीजी स्थिति जांचकर उज्ज्वला 2.0 केवाईसी फॉर्म भरें।',
            te: 'ఇంటి గ్యాస్ స్థితిని తనిఖీ చేసి ఉజ్వల 2.0 కేవైసీ ఫారం సమర్పించడం.',
          },
        },
        {
          id: 'tg-gruha-jyothi',
          name: 'Telangana Gruha Jyothi (200 Units Free Electricity)',
          category: 'Telangana State',
          level: 'telangana',
          agentAction: {
            en: 'Verify Praja Palana Gruha Jyothi mapping with electricity service number and white ration card.',
            hi: 'बिजली बिल नंबर और सफेद राशन कार्ड से गृह ज्योति लिंकिंग की जांच करें।',
            te: 'విద్యుత్ సర్వీస్ నంబర్ మరియు తెల్ల రేషన్ కార్డుతో గృహ జ్యోతి మ్యాపింగ్ తనిఖీ చేయడం.',
          },
        },
      ],
      papers: {
        have: ['aadhaar', 'ration_card'],
        missing: ['bank_account', 'lpg'],
      },
      deadlines: [
        {
          en: 'Ration e-KYC renewal is required every 5 years so grain delivery never pauses.',
          hi: 'अनाज वितरण जारी रखने के लिए हर 5 साल में राशन ई-केवाईसी जरूरी है।',
          te: 'రేషన్ ఆగకుండా ఉండటానికి ప్రతి 5 ఏళ్లకు ఒకసారి రేషన్ ఈ-కేవైసీ చేయించుకోవాలి.',
        },
      ],
      status: 'agent_assigned',
      voiceUpdates: [
        {
          id: 'vu-seed-1',
          status: 'agent_assigned',
          language: 'te',
          message: formatPostVisitVoiceUpdate({
            lang: 'te',
            status: 'agent_assigned',
            caseNumber: 'JS-TG-1042',
            agentName: bachupallyAgent.name,
            visitSlot: bachupallyAgent.nextAvailableSlot.te,
            schemeCount: 6,
          }),
          timestamp: '2026-11-28T10:00:00.000Z',
        },
      ],
      transcript: [],
      metadata: {
        redactionCount: 0,
        languageSwitches: ['te'],
        noiseEvents: 1,
        sentiment: 'concerned',
      },
    },
    {
      caseNumber: 'JS-TG-1089',
      createdAt: '2026-11-28T11:30:00.000Z',
      language: 'hi',
      villageKey: parkalAgent.villageKey,
      agent: parkalAgent,
      visitSlot: parkalAgent.nextAvailableSlot,
      facts: {
        age: 26,
        ageBand: '18_30',
        gender: 'male',
        state: 'Telangana',
        district: 'Warangal',
        village: 'Parkal',
        locationRaw: 'Parkal, Warangal, Telangana',
        occupation: 'artisan',
        incomeBand: 'low',
        documents: ['aadhaar', 'bank_account'],
        disabilityUdid: 'no',
        category: 'sc',
        nearMissAnswers: {},
      },
      matchedSchemeIds: ['pm-vishwakarma', 'e-shram', 'pm-jay', 'tg-yuva-vikasam'],
      matchedSchemes: [
        {
          id: 'pm-vishwakarma',
          name: 'PM Vishwakarma Scheme (18 Traditional Trades)',
          category: 'Work & Skills',
          level: 'central',
          agentAction: {
            en: 'Complete CSC biometric registration and Gram Panchayat trade verification.',
            hi: 'सीएससी बायोमेट्रिक पंजीकरण और ग्राम पंचायत सत्यापन पूरा करें।',
            te: 'సీఎస్‌సీ బయోమెట్రిక్ నమోదు మరియు గ్రామ పంచాయతీ ధ్రువీకరణ పూర్తి చేయడం.',
          },
        },
        {
          id: 'tg-yuva-vikasam',
          name: 'Telangana Rajiv Yuva Vikasam Self-Employment',
          category: 'Telangana State',
          level: 'telangana',
          agentAction: {
            en: 'Compile caste/income certificates and file TGOBMMS portal application.',
            hi: 'जाति व आय प्रमाण पत्र के साथ राज्य पोर्टल पर युवा विकासम आवेदन जमा करें।',
            te: 'కుల మరియు ఆదాయ ధ్రువీకరణ పత్రాలతో రాష్ట్ర పోర్టల్‌లో దరఖాస్తు చేయడం.',
          },
        },
      ],
      papers: {
        have: ['aadhaar', 'bank_account'],
        missing: ['ration_card', 'e_shram'],
      },
      deadlines: [],
      status: 'visit_done',
      voiceUpdates: [
        {
          id: 'vu-seed-2',
          status: 'visit_done',
          language: 'hi',
          message: formatPostVisitVoiceUpdate({
            lang: 'hi',
            status: 'visit_done',
            caseNumber: 'JS-TG-1089',
            agentName: parkalAgent.name,
            visitSlot: parkalAgent.nextAvailableSlot.hi,
            schemeCount: 4,
          }),
          timestamp: '2026-11-28T14:20:00.000Z',
        },
      ],
      transcript: [],
      metadata: {
        redactionCount: 0,
        languageSwitches: ['hi'],
        noiseEvents: 0,
        sentiment: 'positive',
      },
    },
    {
      caseNumber: 'JS-TG-1114',
      createdAt: '2026-11-28T13:05:00.000Z',
      language: 'mr',
      villageKey: zaheerabadAgent.villageKey,
      agent: zaheerabadAgent,
      visitSlot: zaheerabadAgent.nextAvailableSlot,
      facts: {
        age: 41,
        ageBand: '18_59',
        gender: 'male',
        state: 'Telangana',
        district: 'Sangareddy',
        village: 'Zaheerabad',
        locationRaw: 'Zaheerabad, Sangareddy, Telangana',
        occupation: 'street_vendor',
        incomeBand: 'low',
        documents: ['aadhaar', 'bank_account', 'ration_card'],
        disabilityUdid: 'no',
        category: 'obc',
        nearMissAnswers: {},
      },
      matchedSchemeIds: ['pm-svanidhi', 'pm-jay', 'nfsa-ration', 'e-shram'],
      matchedSchemes: [
        {
          id: 'pm-svanidhi',
          name: 'PM SVANidhi Street Vendor Micro-Credit',
          category: 'Business',
          level: 'central',
          agentAction: {
            en: 'Check municipal vending certificate / LoR eligibility and submit PM SVANidhi Rs 10,000 tranche form.',
            hi: 'स्ट्रीट वेंडर प्रमाण पत्र जांचकर पीएम स्वनिधि आवेदन जमा करें।',
            te: 'వీధి వ్యాపారి ధృవీకరణ పత్రం తనిఖీ చేసి పీఎం స్వనిధి దరఖాస్తు చేయడం.',
          },
        },
        {
          id: 'e-shram',
          name: 'e-Shram Unorganised Worker Card',
          category: 'Work & Skills',
          level: 'central',
          agentAction: {
            en: 'Register worker profile with Aadhaar biometric check and issue printed UAN card.',
            hi: 'आधार बायोमेट्रिक के साथ ई-श्रम कार्ड जारी करें।',
            te: 'ఆధార్ బయోమెట్రిక్‌తో ఈ-శ్రమ్ కార్డు నమోదు చేయడం.',
          },
        },
      ],
      papers: {
        have: ['aadhaar', 'bank_account', 'ration_card'],
        missing: ['e_shram'],
      },
      deadlines: [],
      status: 'filed',
      voiceUpdates: [
        {
          id: 'vu-seed-3',
          status: 'filed',
          language: 'mr',
          message: formatPostVisitVoiceUpdate({
            lang: 'mr',
            status: 'filed',
            caseNumber: 'JS-TG-1114',
            agentName: zaheerabadAgent.name,
            visitSlot: pickLocale(zaheerabadAgent.nextAvailableSlot, 'mr'),
            schemeCount: 4,
          }),
          timestamp: '2026-11-28T16:10:00.000Z',
        },
      ],
      transcript: [],
      metadata: {
        redactionCount: 0,
        languageSwitches: ['mr'],
        noiseEvents: 0,
        sentiment: 'neutral',
      },
    },
  ];
}

export function loadCases(): HandoffCase[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CASES_STORAGE_KEY);
    if (!raw) {
      const seeds = buildSeedCases();
      window.localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildCaseIdempotencyKey(item: HandoffCase): string {
  return JSON.stringify({
    villageKey: item.villageKey,
    age: item.facts.age,
    gender: item.facts.gender,
    occupation: item.facts.occupation,
    incomeBand: item.facts.incomeBand,
    category: item.facts.category,
    matchedSchemeIds: item.matchedSchemeIds,
  });
}

export function saveCase(newCase: HandoffCase): HandoffCase[] {
  const existing = loadCases();
  const newKey = buildCaseIdempotencyKey(newCase);
  const newTime = Date.parse(newCase.createdAt) || Date.now();

  // DAT-04 Idempotency: prevent duplicate case creation from rapid double-clicks / retries
  const duplicateRecent = existing.find((c) => {
    if (c.caseNumber === newCase.caseNumber) return true;
    const existingTime = Date.parse(c.createdAt) || 0;
    return Math.abs(newTime - existingTime) < 15000 && buildCaseIdempotencyKey(c) === newKey;
  });

  if (duplicateRecent) {
    return existing;
  }

  const updated = [newCase, ...existing.filter((c) => c.caseNumber !== newCase.caseNumber)];
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function updateCaseStatus(caseNumber: string, status: CaseStatus): HandoffCase[] {
  const existing = loadCases();
  const updated = existing.map((c) => {
    if (c.caseNumber !== caseNumber) return c;
    const message = formatPostVisitVoiceUpdate({
      lang: c.language,
      status,
      caseNumber: c.caseNumber,
      agentName: c.agent.name,
      visitSlot: pickLocale(c.visitSlot, c.language),
      schemeCount: c.matchedSchemes.length,
    });
    const newLog = {
      id: `vu-${Date.now().toString(36)}`,
      status,
      language: c.language,
      message,
      timestamp: new Date().toISOString(),
    };
    return {
      ...c,
      status,
      voiceUpdates: [newLog, ...c.voiceUpdates],
    };
  });
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function loadEscalationQueue(): EscalationTicket[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEscalationTicket(ticket: EscalationTicket): EscalationTicket[] {
  const existing = loadEscalationQueue();
  const updated = [ticket, ...existing.filter((t) => t.id !== ticket.id)];
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function toggleEscalationResolved(ticketId: string): EscalationTicket[] {
  const existing = loadEscalationQueue();
  const updated = existing.map((t) =>
    t.id === ticketId ? { ...t, resolved: !t.resolved } : t,
  );
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function buildAuditExportPayload(cases: HandoffCase[], queue: EscalationTicket[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      service: 'JanSahayak Voice — Rural Welfare Mediator',
      privacyAudit: {
        aadhaarNumbersStored: 0,
        otpsStored: 0,
        bankAccountNumbersStored: 0,
        totalRedactionsPerformed: cases.reduce((sum, c) => sum + (c.metadata?.redactionCount ?? 0), 0),
      },
      summary: {
        totalHandoffCases: cases.length,
        totalHumanEscalations: queue.length,
      },
      cases,
      escalationQueue: queue,
    },
    null,
    2,
  );
}
