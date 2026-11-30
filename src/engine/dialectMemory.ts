import { FsmStep, SupportedLanguage } from '../types/welfare';
import { redactSensitivePii } from './pii';

export const DIALECT_MEMORY_STORAGE_KEY = 'jansahayak_dialect_memory_v1';

export type DialectSlot =
  | 'age'
  | 'gender'
  | 'location'
  | 'occupation'
  | 'incomeBand'
  | 'documents'
  | 'disabilityUdid'
  | 'category';

export interface DialectMapping {
  id: string;
  phrase: string;
  language: SupportedLanguage;
  slot: DialectSlot;
  canonicalValue: string;
  learnedAt: string;
  uses: number;
  source: 'seed' | 'correction' | 'manual';
}

export interface SaveDialectInput {
  phrase: string;
  language: SupportedLanguage;
  slot: DialectSlot;
  canonicalValue: string;
  source?: 'seed' | 'correction' | 'manual';
}

const SEED_TIMESTAMP = '2026-01-01T00:00:00.000Z';

export const SEEDED_DIALECT_MAPPINGS: DialectMapping[] = [
  // Telangana Telugu / Tanglish slang
  {
    id: 'seed-te-polam-pani',
    phrase: 'polam pani',
    language: 'te',
    slot: 'occupation',
    canonicalValue: 'farmer',
    learnedAt: SEED_TIMESTAMP,
    uses: 4,
    source: 'seed',
  },
  {
    id: 'seed-te-vyavasayam',
    phrase: 'vyavasayam',
    language: 'te',
    slot: 'occupation',
    canonicalValue: 'farmer',
    learnedAt: SEED_TIMESTAMP,
    uses: 3,
    source: 'seed',
  },
  {
    id: 'seed-te-roju-kooli',
    phrase: 'roju kooli',
    language: 'te',
    slot: 'occupation',
    canonicalValue: 'wage_worker',
    learnedAt: SEED_TIMESTAMP,
    uses: 3,
    source: 'seed',
  },
  {
    id: 'seed-te-bandi',
    phrase: 'bandi',
    language: 'te',
    slot: 'occupation',
    canonicalValue: 'street_vendor',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  {
    id: 'seed-te-intlo-unta',
    phrase: 'intlo unta',
    language: 'te',
    slot: 'occupation',
    canonicalValue: 'homemaker',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  {
    id: 'seed-te-aravai-rendu',
    phrase: 'aravai rendu',
    language: 'te',
    slot: 'age',
    canonicalValue: '62',
    learnedAt: SEED_TIMESTAMP,
    uses: 3,
    source: 'seed',
  },
  {
    id: 'seed-te-white-card',
    phrase: 'white card',
    language: 'te',
    slot: 'documents',
    canonicalValue: 'ration_card',
    learnedAt: SEED_TIMESTAMP,
    uses: 4,
    source: 'seed',
  },
  {
    id: 'seed-te-takkuva-aadayam',
    phrase: 'takkuva aadayam',
    language: 'te',
    slot: 'incomeBand',
    canonicalValue: 'low',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  // Hindi / Hinglish rural slang
  {
    id: 'seed-hi-kheti',
    phrase: 'kheti',
    language: 'hi',
    slot: 'occupation',
    canonicalValue: 'farmer',
    learnedAt: SEED_TIMESTAMP,
    uses: 4,
    source: 'seed',
  },
  {
    id: 'seed-hi-hal-chalata',
    phrase: 'hal chalata hoon',
    language: 'hi',
    slot: 'occupation',
    canonicalValue: 'farmer',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  {
    id: 'seed-hi-majdoori',
    phrase: 'majdoori',
    language: 'hi',
    slot: 'occupation',
    canonicalValue: 'wage_worker',
    learnedAt: SEED_TIMESTAMP,
    uses: 3,
    source: 'seed',
  },
  {
    id: 'seed-hi-thela',
    phrase: 'thela',
    language: 'hi',
    slot: 'occupation',
    canonicalValue: 'street_vendor',
    learnedAt: SEED_TIMESTAMP,
    uses: 3,
    source: 'seed',
  },
  {
    id: 'seed-hi-ghar-sambhalti',
    phrase: 'ghar sambhalti',
    language: 'hi',
    slot: 'occupation',
    canonicalValue: 'homemaker',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  {
    id: 'seed-hi-saath-ke-upar',
    phrase: 'saath ke upar',
    language: 'hi',
    slot: 'age',
    canonicalValue: '62',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  {
    id: 'seed-hi-kam-aamdani',
    phrase: 'kam aamdani',
    language: 'hi',
    slot: 'incomeBand',
    canonicalValue: 'low',
    learnedAt: SEED_TIMESTAMP,
    uses: 2,
    source: 'seed',
  },
  {
    id: 'seed-en-coolie',
    phrase: 'coolie',
    language: 'en',
    slot: 'occupation',
    canonicalValue: 'wage_worker',
    learnedAt: SEED_TIMESTAMP,
    uses: 3,
    source: 'seed',
  },
];

// Fallback in-memory store for headless environments without window.localStorage
let memoryFallbackStore: DialectMapping[] | null = null;

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeDialectPhrase(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/["'“”‘’`()[\]{}]/g, ' ')
    .replace(/[.,!?;:/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strict zero-PII guard: blocks Aadhaar numbers, OTPs, IFSC codes, bank account numbers,
 * phone numbers, or pre-redacted tokens from ever entering Dialect Memory or JSONL exports.
 */
export function containsDialectPii(raw: string): boolean {
  if (!raw) return false;
  if (/\[REDACTED\]/i.test(raw)) return true;
  const check = redactSensitivePii(raw);
  if (check.redacted) return true;
  // Block any sequence of 6+ digits (even spaced/hyphenated) such as phone/OTP/account/Aadhaar
  const digitsOnly = raw.replace(/\D/g, '');
  if (digitsOnly.length >= 6) return true;
  // Block IFSC pattern explicitly
  if (/\b[A-Z]{4}0[A-Z0-9]{6}\b/i.test(raw)) return true;
  return false;
}

const CANONICAL_STOP_PHRASES = new Set([
  'yes',
  'no',
  'ok',
  'okay',
  'haan',
  'han',
  'ji',
  'ji haan',
  'nahi',
  'nahin',
  'avunu',
  'kadu',
  'kaadu',
  'aam',
  'illai',
  'houdu',
  'illa',
  'athe',
  'hoy',
  'naahi',
  'hyan',
  'haa',
  // Indic-script yes/no & confirmation words across all 11 languages
  'हाँ',
  'हां',
  'जी',
  'जी हाँ',
  'जी हां',
  'सही',
  'सही है',
  'ठीक',
  'ठीक है',
  'नहीं',
  'नही',
  'ना',
  'गलत',
  'అవును',
  'సరే',
  'కాదు',
  'లేదు',
  'ஆம்',
  'சரி',
  'இல்லை',
  'ಹೌದು',
  'ಸರಿ',
  'ಇಲ್ಲ',
  'അതെ',
  'ശരി',
  'ഇല്ല',
  'होय',
  'हो',
  'नाही',
  'হ্যাঁ',
  'ঠিক আছে',
  'না',
  'હા',
  'બરાબર',
  'ના',
  'ਹਾਂ',
  'ਠੀਕ ਹੈ',
  'ਨਹੀਂ',
  'ହଁ',
  'ଠିକ୍ ଅଛି',
  'ନା',
  'wrong',
  'correct',
  'man',
  'woman',
  'male',
  'female',
  'other',
  'farmer',
  'worker',
  'student',
  'artisan',
  'homemaker',
  'retired',
  'low',
  'medium',
  'higher',
  'high',
  'sc',
  'st',
  'obc',
  'general',
  'minority',
  'unknown',
  'none',
  'aadhaar',
  'ration card',
  'bank account',
  'land papers',
]);

export function isLearnableSlangPhrase(raw: string, slot: DialectSlot): boolean {
  if (!raw || containsDialectPii(raw)) return false;
  const normalized = normalizeDialectPhrase(raw);
  if (normalized.length < 3 || normalized.length > 64) return false;
  // Never learn pure numbers or trivial canonical/confirmation answers
  if (/^\d+$/.test(normalized)) return false;
  if (CANONICAL_STOP_PHRASES.has(normalized)) return false;
  // Must contain at least 3 alphabetic or Indic Unicode base letters (excluding combining vowel signs)
  const letterCount = (normalized.match(/[a-z\u0904-\u0939\u0958-\u0961\u0985-\u09B9\u0A05-\u0A39\u0A85-\u0AB9\u0B05-\u0B39\u0B85-\u0BB9\u0C05-\u0C39\u0C85-\u0CB9\u0D05-\u0D39]/gi) ?? []).length;
  if (letterCount < 3) return false;
  // Don't learn plain English age numbers like "forty five" as a misheard correction for another age
  if (slot === 'age' && /^(i am |my age is )?(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)/.test(normalized)) {
    return false;
  }
  return true;
}

export function fsmStepToDialectSlot(step: FsmStep): DialectSlot | null {
  switch (step) {
    case 'Q1_AGE':
      return 'age';
    case 'Q2_GENDER':
      return 'gender';
    case 'Q3_LOCATION':
      return 'location';
    case 'Q4_OCCUPATION':
      return 'occupation';
    case 'Q5_INCOME':
      return 'incomeBand';
    case 'Q6_DOCUMENTS':
      return 'documents';
    case 'Q7_DISABILITY':
      return 'disabilityUdid';
    case 'Q8_CATEGORY':
      return 'category';
    default:
      return null;
  }
}

function cloneSeeds(): DialectMapping[] {
  return SEEDED_DIALECT_MAPPINGS.map((m) => ({ ...m }));
}

export function loadDialectMemory(): DialectMapping[] {
  const storage = getStorage();
  if (!storage) {
    if (!memoryFallbackStore) {
      memoryFallbackStore = cloneSeeds();
    }
    return memoryFallbackStore.map((m) => ({ ...m }));
  }

  try {
    const raw = storage.getItem(DIALECT_MEMORY_STORAGE_KEY);
    if (!raw) {
      const seeded = cloneSeeds();
      storage.setItem(DIALECT_MEMORY_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = cloneSeeds();
      storage.setItem(DIALECT_MEMORY_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    // Filter out any corrupted or PII-tainted entries defensively
    const clean = (parsed as DialectMapping[]).filter(
      (item) =>
        item &&
        typeof item.phrase === 'string' &&
        typeof item.canonicalValue === 'string' &&
        !containsDialectPii(item.phrase) &&
        !containsDialectPii(item.canonicalValue),
    );
    return clean;
  } catch {
    return cloneSeeds();
  }
}

function persistDialectMemory(items: DialectMapping[]): DialectMapping[] {
  const safeItems = items.filter(
    (item) => !containsDialectPii(item.phrase) && !containsDialectPii(item.canonicalValue),
  );
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DIALECT_MEMORY_STORAGE_KEY, JSON.stringify(safeItems));
    } catch {
      // Ignore storage quota errors
    }
  } else {
    memoryFallbackStore = safeItems.map((m) => ({ ...m }));
  }
  return safeItems;
}

export function resetDialectMemory(): DialectMapping[] {
  const seeded = cloneSeeds();
  return persistDialectMemory(seeded);
}

/**
 * Saves or updates a PII-free dialect mapping in persistent Dialect Memory.
 * Returns null if PII is detected or the phrase/value is invalid.
 */
export function saveDialectMapping(input: SaveDialectInput): DialectMapping | null {
  if (containsDialectPii(input.phrase) || containsDialectPii(input.canonicalValue)) {
    return null;
  }
  const normalizedPhrase = normalizeDialectPhrase(input.phrase);
  const cleanValue = input.canonicalValue.trim();
  if (normalizedPhrase.length < 2 || !cleanValue) {
    return null;
  }

  const current = loadDialectMemory();
  const existingIdx = current.findIndex(
    (item) => item.phrase === normalizedPhrase && item.slot === input.slot,
  );

  if (existingIdx >= 0) {
    const updated: DialectMapping = {
      ...current[existingIdx],
      canonicalValue: cleanValue,
      language: input.language,
      learnedAt: new Date().toISOString(),
      uses: current[existingIdx].uses + 1,
      source: input.source ?? current[existingIdx].source,
    };
    const next = [...current];
    next[existingIdx] = updated;
    persistDialectMemory(next);
    return updated;
  }

  const created: DialectMapping = {
    id: `dm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    phrase: normalizedPhrase,
    language: input.language,
    slot: input.slot,
    canonicalValue: cleanValue,
    learnedAt: new Date().toISOString(),
    uses: 1,
    source: input.source ?? 'correction',
  };

  persistDialectMemory([created, ...current]);
  return created;
}

export function deleteDialectMapping(id: string): DialectMapping[] {
  const current = loadDialectMemory();
  const next = current.filter((item) => item.id !== id);
  return persistDialectMemory(next);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function phraseMatchesText(normalizedText: string, phrase: string): boolean {
  if (!phrase || !normalizedText) return false;
  // For ASCII-only phrases, require word boundaries to avoid substring accidents (e.g. "bandi" inside "bandit")
  if (/^[a-z0-9\s-]+$/i.test(phrase)) {
    const re = new RegExp(`(?:^|\\s)${escapeRegExp(phrase)}(?:$|\\s)`, 'i');
    return re.test(normalizedText);
  }
  // For Indic scripts, direct normalized inclusion works reliably across agglutinative suffixes
  return normalizedText.includes(phrase);
}

/**
 * Matches an utterance against Learned Dialect Memory (learned/manual entries first, longest phrase first).
 */
export function matchDialectMemory(
  rawText: string,
  slotFilter?: DialectSlot,
): DialectMapping[] {
  if (!rawText || !rawText.trim()) return [];
  const normalizedText = normalizeDialectPhrase(rawText);
  if (!normalizedText) return [];

  const all = loadDialectMemory();
  const candidates = slotFilter ? all.filter((m) => m.slot === slotFilter) : all;

  // Prioritize caller-learned & manual mappings over seeds, then longer phrases first
  const sorted = [...candidates].sort((a, b) => {
    const aPriority = a.source === 'seed' ? 0 : 1;
    const bPriority = b.source === 'seed' ? 0 : 1;
    if (bPriority !== aPriority) return bPriority - aPriority;
    return b.phrase.length - a.phrase.length;
  });

  const matched: DialectMapping[] = [];
  const matchedSlots = new Set<string>();

  for (const item of sorted) {
    if (phraseMatchesText(normalizedText, item.phrase)) {
      // Allow multiple distinct document matches; single best match per other slot
      const dedupeKey = item.slot === 'documents' ? `${item.slot}:${item.canonicalValue}` : item.slot;
      if (matchedSlots.has(dedupeKey)) continue;
      matchedSlots.add(dedupeKey);
      matched.push(item);
    }
  }

  return matched;
}

export function incrementDialectUsage(ids: string[]): void {
  if (ids.length === 0) return;
  const idSet = new Set(ids);
  const current = loadDialectMemory();
  let changed = false;
  const next = current.map((item) => {
    if (!idSet.has(item.id)) return item;
    changed = true;
    return { ...item, uses: item.uses + 1 };
  });
  if (changed) {
    persistDialectMemory(next);
  }
}

/**
 * Extracts explicit "X means Y" / "X matlab Y" / "X ante Y" teaching statements from caller corrections.
 * Example: "No, 'polam pani' means farmer" -> { slangPhrase: 'polam pani', clarificationText: 'farmer' }
 */
export function extractExplicitTeachingPair(
  rawText: string,
): { slangPhrase: string; clarificationText: string } | null {
  if (!rawText || containsDialectPii(rawText)) return null;
  const cleaned = rawText
    .replace(/^(no|nope|nah|wrong|actually|wait|nahi|nahin|kadu|kaadu|galat|not right)[\s,.:;-]+/i, '')
    .trim();

  const match = cleaned.match(
    /^['"“”‘’]?([^'"“”‘’]{2,48}?)['"“”‘’]?\s+(?:means|mean|matlab|ka matlab|ante|antey|artha|is|stands for)\s+(.+)$/i,
  );
  if (!match) return null;

  const slangPhrase = normalizeDialectPhrase(match[1]);
  const clarificationText = match[2].trim();
  if (slangPhrase.length < 2 || clarificationText.length < 2) return null;
  return { slangPhrase, clarificationText };
}

/**
 * Builds PII-free top few-shot examples for optional Gemini NLU prompting.
 */
export function getTopDialectFewShotExamples(
  limit = 16,
): Array<{ phrase: string; language: SupportedLanguage; slot: DialectSlot; canonicalValue: string }> {
  const items = loadDialectMemory();
  const sorted = [...items].sort((a, b) => {
    const aLearned = a.source === 'seed' ? 0 : 1;
    const bLearned = b.source === 'seed' ? 0 : 1;
    if (bLearned !== aLearned) return bLearned - aLearned;
    return b.uses - a.uses;
  });

  return sorted
    .filter((item) => !containsDialectPii(item.phrase) && !containsDialectPii(item.canonicalValue))
    .slice(0, limit)
    .map(({ phrase, language, slot, canonicalValue }) => ({
      phrase,
      language,
      slot,
      canonicalValue,
    }));
}

/**
 * Exports all PII-free Dialect Memory mappings as a LoRA / Whisper fine-tuning JSONL dataset.
 */
export function exportDialectMemoryJsonl(): string {
  const items = loadDialectMemory();
  const lines: string[] = [];

  for (const item of items) {
    // Double-check strict zero-PII enforcement before export
    if (containsDialectPii(item.phrase) || containsDialectPii(item.canonicalValue)) {
      continue;
    }
    const record = {
      messages: [
        {
          role: 'system',
          content:
            'You are JanSahayak Voice NLU. Map rural Indian dialect and code-mixed speech to canonical welfare slots. Never store or output PII.',
        },
        {
          role: 'user',
          content: item.phrase,
        },
        {
          role: 'assistant',
          content: JSON.stringify({
            slot: item.slot,
            canonical_value: item.canonicalValue,
            language: item.language,
          }),
        },
      ],
      metadata: {
        language: item.language,
        slot: item.slot,
        canonicalValue: item.canonicalValue,
        source: item.source,
        uses: item.uses,
        learnedAt: item.learnedAt,
        piiVerifiedClean: true,
      },
    };
    lines.push(JSON.stringify(record));
  }

  return lines.join('\n');
}
