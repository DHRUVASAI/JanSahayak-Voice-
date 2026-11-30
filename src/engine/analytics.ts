import { LANGUAGE_LABELS } from '../data/i18n';
import { CallSentiment, HandoffCase, SupportedLanguage, TranscriptEntry } from '../types/welfare';

export interface SentimentDatum {
  key: CallSentiment;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

export interface LanguageDatum {
  code: SupportedLanguage;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

export interface CompletedCallAnalytics {
  totalCalls: number;
  sentimentData: SentimentDatum[];
  languageData: LanguageDatum[];
  dominantLanguage: string;
  positiveShare: number;
}

const SENTIMENT_META: Record<CallSentiment, { label: string; color: string }> = {
  positive: { label: 'Confident / Positive', color: '#1B7A56' },
  neutral: { label: 'Calm / Neutral', color: '#4D535E' },
  concerned: { label: 'Needs Care / Concerned', color: '#B4690E' },
};

const LANGUAGE_PALETTE = [
  '#C85A3A',
  '#1B7A56',
  '#2D5B7B',
  '#B4690E',
  '#6E5075',
  '#4D535E',
];

const POSITIVE_TOKENS =
  /\b(thank|thanks|good|great|helpful|works|yes|haan|avunu|sari|dhanyavad|shukriya|nandri|dhanyavaadagalu)\b|(धन्यवाद|शुक्रिया|बढ़िया|ధన్యవాదాలు|బాగుంది|நன்றி|ಧನ್ಯವಾದ|നന്ദി|ধন্যবাদ|આભાર|ਧੰਨਵਾਦ|ଧନ୍ୟବାଦ)/i;

const CONCERNED_TOKENS =
  /\b(worried|confused|problem|difficult|missing|lost|don't know|pata nahi|teliyadu|noise|wrong|trouble|help)\b|(परेशान|समस्या|गलत|पता नहीं|సమస్య|తెలియదు|தெரியாது|ಗೊತ್ತಿಲ್ಲ|അറിയില്ല|माहित नाही)/i;

/**
 * Classifies caller sentiment from transcript turns, noise events, redactions, and missing papers.
 */
export function inferCallSentiment(
  transcript: TranscriptEntry[],
  meta?: { noiseEvents?: number; redactionCount?: number; missingPapersCount?: number },
): CallSentiment {
  const citizenTurns = transcript.filter((t) => t.speaker === 'citizen');
  let score = 0;

  for (const turn of citizenTurns) {
    if (POSITIVE_TOKENS.test(turn.text)) score += 1;
    if (CONCERNED_TOKENS.test(turn.text)) score -= 2;
    if (turn.badge === 'redacted') score -= 1;
    if (turn.badge === 'confirmed') score += 0.5;
  }

  if ((meta?.noiseEvents ?? 0) >= 2) score -= 2;
  if ((meta?.redactionCount ?? 0) >= 1) score -= 1;
  if ((meta?.missingPapersCount ?? 0) >= 3) score -= 1;

  if (score >= 2) return 'positive';
  if (score <= -1) return 'concerned';
  return 'neutral';
}

export function resolveCaseSentiment(item: HandoffCase): CallSentiment {
  if (item.metadata?.sentiment) return item.metadata.sentiment;
  if (item.transcript.length > 0) {
    return inferCallSentiment(item.transcript, {
      noiseEvents: item.metadata?.noiseEvents ?? 0,
      redactionCount: item.metadata?.redactionCount ?? 0,
      missingPapersCount: item.papers.missing.length,
    });
  }
  // Deterministic fallback for seeded cases without full transcripts
  if (item.status === 'visit_done' || item.status === 'filed' || item.status === 'done') {
    return 'positive';
  }
  if (item.papers.missing.length >= 2) {
    return 'concerned';
  }
  return 'neutral';
}

export function computeCompletedCallAnalytics(cases: HandoffCase[]): CompletedCallAnalytics {
  const totalCalls = cases.length;

  const sentimentCounts: Record<CallSentiment, number> = {
    positive: 0,
    neutral: 0,
    concerned: 0,
  };

  const langCounts = new Map<SupportedLanguage, number>();

  for (const item of cases) {
    const sentiment = resolveCaseSentiment(item);
    sentimentCounts[sentiment] += 1;

    langCounts.set(item.language, (langCounts.get(item.language) ?? 0) + 1);
  }

  const sentimentOrder: CallSentiment[] = ['positive', 'neutral', 'concerned'];
  const sentimentData: SentimentDatum[] = sentimentOrder.map((key) => ({
    key,
    label: SENTIMENT_META[key].label,
    count: sentimentCounts[key],
    percentage: totalCalls > 0 ? Math.round((sentimentCounts[key] / totalCalls) * 100) : 0,
    color: SENTIMENT_META[key].color,
  }));

  const sortedLangs = Array.from(langCounts.entries()).sort((a, b) => b[1] - a[1]);
  const languageData: LanguageDatum[] = sortedLangs.map(([code, count], idx) => ({
    code,
    label: LANGUAGE_LABELS[code] ?? code.toUpperCase(),
    count,
    percentage: totalCalls > 0 ? Math.round((count / totalCalls) * 100) : 0,
    color: LANGUAGE_PALETTE[idx % LANGUAGE_PALETTE.length],
  }));

  const dominantLanguage = languageData[0]?.label ?? '—';
  const positiveShare =
    totalCalls > 0 ? Math.round((sentimentCounts.positive / totalCalls) * 100) : 0;

  return {
    totalCalls,
    sentimentData,
    languageData,
    dominantLanguage,
    positiveShare,
  };
}
