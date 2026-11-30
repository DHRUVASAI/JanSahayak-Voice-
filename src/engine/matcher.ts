import { ALL_SCHEMES } from '../data/schemesCatalogue';
import {
  AgeBand,
  CitizenFacts,
  DocumentKey,
  LocalizedText,
  MatchedSchemeResult,
  PapersChecklist,
  SchemeDefinition,
} from '../types/welfare';

export function deriveAgeBand(age: number | 'unknown' | null): AgeBand {
  if (age === null || age === 'unknown') return 'unknown';
  if (age < 18) return 'under_18';
  if (age <= 30) return '18_30';
  if (age <= 59) return '18_59';
  return '60_plus';
}

function matchesBaseEligibility(scheme: SchemeDefinition, facts: CitizenFacts): boolean {
  const e = scheme.eligibility;
  const age = typeof facts.age === 'number' ? facts.age : null;
  const ageBand = facts.ageBand ?? deriveAgeBand(facts.age);

  // State restriction
  if (e.states && e.states.length > 0) {
    const citizenState = (facts.state ?? '').toLowerCase();
    if (!citizenState || !e.states.some((s) => citizenState.includes(s.toLowerCase()))) {
      return false;
    }
  }

  // Disability requirement
  if (e.requiresDisability) {
    if (facts.disabilityUdid !== 'yes') return false;
  }

  // Gender restriction
  if (e.genders && e.genders.length > 0) {
    if (!facts.gender || !e.genders.includes(facts.gender)) return false;
  }

  // Age min/max checks
  if (age !== null) {
    if (e.minAge !== undefined && age < e.minAge) return false;
    if (e.maxAge !== undefined && age > e.maxAge) return false;
  } else {
    // When age is unknown, avoid matching age-exclusive schemes unless universal
    if (!scheme.universal && (e.minAge !== undefined || e.maxAge !== undefined || e.ageBands)) {
      return false;
    }
  }

  // AgeBand checks
  if (e.ageBands && e.ageBands.length > 0) {
    if (ageBand === 'unknown') return false;
    if (!e.ageBands.includes(ageBand)) {
      // Allow 18_30 to also qualify for 18_59 working schemes
      if (!(ageBand === '18_30' && e.ageBands.includes('18_59'))) {
        return false;
      }
    }
  }

  // Occupation checks
  if (e.occupations && e.occupations.length > 0) {
    if (!facts.occupation || facts.occupation === 'unknown') return false;
    if (!e.occupations.includes(facts.occupation)) return false;
  }

  // Income band checks
  if (e.incomeBands && e.incomeBands.length > 0) {
    const inc = facts.incomeBand ?? 'unknown';
    if (!e.incomeBands.includes(inc)) return false;
  }

  // Category checks
  if (e.categories && e.categories.length > 0) {
    if (!facts.category || !e.categories.includes(facts.category)) return false;
  }

  return true;
}

export interface SchemeEvaluationResult {
  matched: MatchedSchemeResult[];
  pendingNearMisses: SchemeDefinition[];
}

/**
 * Evaluates the ~81-scheme catalogue against the citizen's 8 confirmed answers.
 * - Always checks universal schemes (PM-JAY, NFSA Ration, PMAY-G, PMJDY, PMSBY/PMJJBY).
 * - Separates schemes requiring 1-2 near-miss follow-up facts (e.g. PMFBY when farmer matches PM-KISAN).
 */
export function evaluateSchemes(facts: CitizenFacts): SchemeEvaluationResult {
  const baseMatchedIds = new Set<string>();
  const matched: MatchedSchemeResult[] = [];
  const nearMissCandidates: SchemeDefinition[] = [];

  // First pass: direct matches (strictly exclude closed/discontinued schemes)
  for (const scheme of ALL_SCHEMES) {
    if (scheme.closed) {
      continue;
    }
    if (scheme.nearMiss) {
      nearMissCandidates.push(scheme);
      continue;
    }
    if (matchesBaseEligibility(scheme, facts)) {
      baseMatchedIds.add(scheme.id);
      matched.push({ scheme });
    }
  }

  // Second pass: near-miss evaluation
  const pendingNearMisses: SchemeDefinition[] = [];
  for (const scheme of nearMissCandidates) {
    if (!matchesBaseEligibility(scheme, facts)) continue;
    const rule = scheme.nearMiss!;
    if (rule.requiresSchemeId && !baseMatchedIds.has(rule.requiresSchemeId)) {
      continue;
    }

    const existingAnswer = facts.nearMissAnswers[rule.factKey];
    if (existingAnswer === undefined) {
      pendingNearMisses.push(scheme);
    } else if (existingAnswer === rule.expectedAnswer) {
      matched.push({ scheme, matchedViaNearMiss: true });
    }
  }

  // Dynamic profile-aware ranking so the citizen's highest-relevance schemes always appear at the top:
  // - Students -> scholarships & education schemes first
  // - Unemployed / Job seekers -> DDU-GKY, PMKVY 4.0, NAPS/NATS, MGNREGA, e-Shram first
  // - Farmers -> PM-KISAN, PMFBY, Rythu Bharosa, KCC first
  // - Seniors 60+ -> IGNOAPS, PM-JAY 70+, Aasara Cheyutha first
  // - Disability (UDID) -> IGNDPS, ADIP, UDID, DePwD scholarship boosted
  // - Condition-specific medical/maternal schemes (TB Nikshay Poshan, JSY, PMMVY) stay at bottom
  const scoreSchemeForProfile = (scheme: SchemeDefinition): number => {
    let score = 0;
    const occ = facts.occupation;
    const age = typeof facts.age === 'number' ? facts.age : null;
    const ageBand = facts.ageBand ?? deriveAgeBand(facts.age);

    // 1. Primary Occupation & Life-Stage Flagships (highest weight)
    if (occ === 'student' || ageBand === 'under_18') {
      const studentTop: Record<string, number> = {
        'nsp-post-matric': 300,
        'pm-usp-csss': 290,
        'pm-yasasvi': 285,
        'vidyalakshmi-edu': 280,
        'nsp-pre-matric': 295,
        'nmmss': 282,
        'depwd-scholarship': 292,
        'pmkvy': 220,
        'naps-nats': 215,
        'ddu-gky': 210,
        'tg-task-skill-youth': 205,
        'pm-daksh': 195,
        'tg-yuva-vikasam': 190,
      };
      if (studentTop[scheme.id]) score += studentTop[scheme.id];
      else if (scheme.category === 'Students') score += 260;
      else if (scheme.category === 'Work & Skills') score += 180;
    }

    if (occ === 'job_seeker') {
      const jobSeekerTop: Record<string, number> = {
        'ddu-gky': 300,
        'pmkvy': 295,
        'naps-nats': 288,
        'mgnrega': 282,
        'e-shram': 276,
        'tg-task-skill-youth': 270,
        'pm-daksh': 265,
        'tg-yuva-vikasam': 260,
        'pmegp': 245,
        'pm-mudra': 235,
      };
      if (jobSeekerTop[scheme.id]) score += jobSeekerTop[scheme.id];
      else if (scheme.category === 'Work & Skills') score += 240;
    }

    if (occ === 'wage_worker') {
      const workerTop: Record<string, number> = {
        'mgnrega': 260,
        'e-shram': 250,
        'ddu-gky': 240,
        'pmkvy': 235,
        'pm-sym': 220,
        'tg-task-skill-youth': 215,
      };
      if (workerTop[scheme.id]) score += workerTop[scheme.id];
    }

    if (occ === 'farmer') {
      const farmerTop: Record<string, number> = {
        'pm-kisan': 290,
        'pmfby': 285,
        'tg-rythu-bharosa': 275,
        'kcc': 230,
        'pm-kusum': 210,
        'pm-kmy': 195,
      };
      if (farmerTop[scheme.id]) score += farmerTop[scheme.id];
    }

    if (occ === 'street_vendor' && scheme.id === 'pm-svanidhi') score += 280;
    if (occ === 'artisan' && scheme.id === 'pm-vishwakarma') score += 280;
    if (occ === 'small_business') {
      if (scheme.id === 'pm-mudra') score += 275;
      if (scheme.id === 'pmegp') score += 270;
      if (scheme.id === 'stand-up-india') score += 260;
      if (scheme.id === 'udyam-assist') score += 250;
    }
    if (occ === 'homemaker') {
      if (scheme.id === 'pm-ujjwala') score += 250;
      if (scheme.id === 'lakhpati-didi-nrlm') score += 245;
      if (scheme.id === 'tg-mahalakshmi') score += 240;
    }

    // 2. Senior Citizen (60+) Flagships
    if (ageBand === '60_plus' || (age !== null && age >= 60)) {
      if (scheme.id === 'ignoaps') score += 310;
      if (scheme.id === 'pm-jay-70-plus') score += 305;
      if (scheme.id === 'tg-aasara-cheyutha') score += 270;
      if (scheme.id === 'rashtriya-vayoshri') score += 210;
      if (scheme.category === 'Seniors') score += 160;
    }

    // 3. Disability (UDID) Flagships
    if (facts.disabilityUdid === 'yes' && scheme.category === 'Disability') {
      score += scheme.id === 'igndps' ? 275 : 240;
    }

    // 4. Universal Safety Net & Housing Essentials (high baseline, below specialized top matches for students/job-seekers)
    const universalBaseline: Record<string, number> = {
      'pm-jay': 160,
      'nfsa-ration': 155,
      'pmay-g': 150,
      'tg-aarogyasri': 145,
      'tg-gruha-jyothi': 140,
      'tg-indiramma-indlu': 138,
      'pmjdy': 115,
      'pmsby': 110,
      'pmjjby': 105,
    };
    if (universalBaseline[scheme.id]) {
      score += universalBaseline[scheme.id];
    }

    // 5. Deprioritize rare medical / maternity condition-specific schemes so they never crowd out primary schemes
    if (
      scheme.id === 'nikshay-poshan' ||
      scheme.id === 'jsy' ||
      scheme.id === 'pmmvy' ||
      scheme.id === 'tg-kcr-nutrition-kit'
    ) {
      score -= 120;
    }

    return score;
  };

  matched.sort((a, b) => {
    const scoreDiff = scoreSchemeForProfile(b.scheme) - scoreSchemeForProfile(a.scheme);
    if (scoreDiff !== 0) return scoreDiff;
    return a.scheme.name.localeCompare(b.scheme.name);
  });

  return { matched, pendingNearMisses };
}

/**
 * Compiles one unified Papers List across all matched schemes, split into Have it vs Missing.
 */
export function buildUnifiedPapersChecklist(
  matched: MatchedSchemeResult[],
  heldDocuments: DocumentKey[] | 'unknown' | null,
): PapersChecklist {
  const requiredSet = new Set<DocumentKey>();
  for (const { scheme } of matched) {
    for (const doc of scheme.requiredPapers) {
      requiredSet.add(doc);
    }
  }

  const heldSet = new Set<DocumentKey>(Array.isArray(heldDocuments) ? heldDocuments : []);
  const have: DocumentKey[] = [];
  const missing: DocumentKey[] = [];

  const canonicalOrder: DocumentKey[] = [
    'aadhaar',
    'ration_card',
    'bank_account',
    'land_papers',
    'job_card',
    'e_shram',
    'ayushman',
    'lpg',
  ];

  for (const doc of canonicalOrder) {
    if (!requiredSet.has(doc)) continue;
    if (heldSet.has(doc)) {
      have.push(doc);
    } else {
      missing.push(doc);
    }
  }

  return { have, missing };
}

export function collectSchemeDeadlines(matched: MatchedSchemeResult[]): LocalizedText[] {
  const seen = new Set<string>();
  const notes: LocalizedText[] = [];
  for (const { scheme } of matched) {
    if (scheme.deadlineNote && !seen.has(scheme.deadlineNote.en)) {
      seen.add(scheme.deadlineNote.en);
      notes.push(scheme.deadlineNote);
    }
  }
  return notes;
}
