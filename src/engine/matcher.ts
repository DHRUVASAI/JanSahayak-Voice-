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

  // Sort matched schemes so flagship priority schemes appear first cleanly:
  // 1. Pensions / Age-specific priority (IGNOAPS)
  // 2. Occupation flagship (PM-KISAN, PMFBY)
  // 3. Universal safety & essentials (PM-JAY, NFSA Ration, PMAY-G, PMJDY, PMSBY)
  // 4. Telangana State flagships (Rythu Bharosa, Gruha Jyothi, Indiramma Indlu, etc.)
  const priorityOrder = [
    'ignoaps',
    'pm-kisan',
    'pmfby',
    'pm-jay',
    'nfsa-ration',
    'pmay-g',
    'tg-rythu-bharosa',
    'tg-aasara-cheyutha',
    'tg-aarogyasri',
    'tg-gruha-jyothi',
    'tg-indiramma-indlu',
    'pmjdy',
    'pmsby',
  ];

  matched.sort((a, b) => {
    const ia = priorityOrder.indexOf(a.scheme.id);
    const ib = priorityOrder.indexOf(b.scheme.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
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
