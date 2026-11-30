import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  FunctionDeclaration,
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from '@google/genai';
import { WebSocketServer } from 'ws';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

// Overridable server-side Gemini model IDs (safe defaults; override in .env if needed)
const GEMINI_SEARCH_MODEL = process.env.GEMINI_SEARCH_MODEL?.trim() || 'gemini-4-hydrogen';
const GEMINI_NLU_MODEL = process.env.GEMINI_NLU_MODEL?.trim() || 'gemini-3.1-flash-lite';
const GEMINI_TTS_MODEL = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-3.8-flash-lite-tts';
const GEMINI_TRANSCRIBE_MODEL =
  process.env.GEMINI_TRANSCRIBE_MODEL?.trim() || 'gemini-3.5-transcribe';
const GEMINI_LIVE_MODEL = process.env.GEMINI_LIVE_MODEL?.trim() || 'gemini-3.8-live';

const SUPPORTED_LANG_NAMES: Record<string, string> = {
  en: 'Indian English',
  hi: 'Hindi',
  te: 'Telugu',
  ta: 'Tamil',
  kn: 'Kannada',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
  gu: 'Gujarati',
  pa: 'Punjabi',
  or: 'Odia',
};

const VALID_LANG_CODES = new Set(Object.keys(SUPPORTED_LANG_NAMES));

// In-memory LRU caches so repeated prompts stream in <10ms
const pcmCache = new Map<string, Buffer>();
const wavCache = new Map<string, Buffer>();
const MAX_AUDIO_CACHE = 100;

function getGeminiClient(apiVersion?: string): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildIndianTtsStyle(langName: string, pace: string): string {
  if (pace === 'extra_slow') {
    return `Slow, warm, patient, crystal-clear Indian helpline voice speaking naturally in ${langName} with gentle pauses between phrases.`;
  }
  if (pace === 'slow') {
    return `Clear, steady, slightly unhurried, friendly Indian helpline voice speaking naturally in ${langName}.`;
  }
  return `Clear, warm, natural, conversational Indian helpline voice speaking crisply and smoothly in ${langName}.`;
}

function setCacheBounded(cache: Map<string, Buffer>, key: string, value: Buffer) {
  if (cache.size >= MAX_AUDIO_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, value);
}

function formatDialectFewShotBlock(rawExamples: unknown): string {
  if (!Array.isArray(rawExamples) || rawExamples.length === 0) return '';
  const safeLines: string[] = [];
  for (const item of rawExamples.slice(0, 16)) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as { phrase?: unknown }).phrase === 'string' &&
      typeof (item as { slot?: unknown }).slot === 'string' &&
      typeof (item as { canonicalValue?: unknown }).canonicalValue === 'string'
    ) {
      const phrase = (item as { phrase: string }).phrase.slice(0, 64);
      const slot = (item as { slot: string }).slot.slice(0, 24);
      const val = (item as { canonicalValue: string }).canonicalValue.slice(0, 48);
      // Defensive PII guard before putting into prompt
      if (/\d{6,}|\[REDACTED\]|[A-Z]{4}0[A-Z0-9]{6}/i.test(phrase) || /\d{6,}/i.test(val)) {
        continue;
      }
      safeLines.push(`  - "${phrase}" -> ${slot}: ${val}`);
    }
  }
  return safeLines.length > 0
    ? `\nLEARNED DIALECT & SLANG MEMORY (use these mappings immediately):\n${safeLines.join('\n')}`
    : '';
}

function scrubSensitivePiiServer(raw: string): string {
  return raw
    .replace(/\b(?:\d[\s-]?){12}\b/g, '[REDACTED]')
    .replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED]')
    .replace(/\b(?:otp|pin|passcode)\s*(?:is|:)?\s*\d{4,6}\b/gi, '[REDACTED]')
    .replace(/\b\d{9,18}\b/g, '[REDACTED]');
}

function formatGeminiErrorMessage(err: unknown, fallback: string): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached — check your API key or billing plan in Settings > Secrets.',
    };
  }
  if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(raw)) {
    return {
      status: 403,
      message: 'Invalid or unauthorized Gemini API key — check Settings > Secrets.',
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 404,
      message:
        'Configured Gemini model ID was not found for this API key — override GEMINI_*_MODEL in .env or continue in Guided Call mode.',
    };
  }
  return { status: 502, message: fallback };
}

interface GroundedWebSource {
  title: string;
  uri: string;
}

function extractGroundingSources(response: unknown): GroundedWebSource[] {
  const candidates = (
    response as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
        };
      }>;
    }
  )?.candidates;
  const chunks = candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundedWebSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (typeof uri === 'string' && /^https?:\/\//i.test(uri) && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        uri,
        title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 90) : uri,
      });
      if (sources.length >= 4) break;
    }
  }
  return sources;
}

async function runSearchGroundedWelfareQa(
  ai: GoogleGenAI,
  question: string,
  langCode: string,
  catalogueContext?: string,
): Promise<{ answer: string; sources: GroundedWebSource[] }> {
  const langName = SUPPORTED_LANG_NAMES[langCode] ?? 'Indian English';
  const safeQuestion = scrubSensitivePiiServer(question).slice(0, 500);
  const catalogueNote =
    typeof catalogueContext === 'string' && catalogueContext.trim()
      ? `\nLocal JanSahayak 85-scheme catalogue reference:\n${catalogueContext.trim().slice(0, 1200)}`
      : '';

  const response = await ai.models.generateContent({
    model: GEMINI_SEARCH_MODEL,
    contents: `Caller welfare question (answer concisely in ${langName}): "${safeQuestion}"${catalogueNote}`,
    config: {
      systemInstruction: `You are JanSahayak Voice, a free Indian rural welfare helpline mediator (Connector & Mediator, never an applier).
Use Google Search to give accurate, up-to-date Indian Central and State (especially Telangana) government welfare scheme facts, benefit amounts, eligibility rules, and deadlines.
HARD SAFETY RULES:
- Reply in ${langName} in 2 concise, warm, plain-spoken sentences suitable for reading aloud on a phone call (no markdown, no bullet lists, no URLs read aloud).
- NEVER recommend PMGDISHA (closed in March 2024).
- NEVER claim the caller is pre-approved — always say eligibility is "likely" and verified in person at home by the verified local village agent (CSC VLE / Postman / Bank Mitra).
- NEVER ask for Aadhaar numbers, OTPs, or bank account/IFSC details over the phone.
- If asked whether applying for welfare schemes cancels a ration card, clarify that holding an eligible NFSA ration card does not get cancelled just by applying for PM-KISAN or pensions.`,
      tools: [{ googleSearch: {} }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const answer = scrubSensitivePiiServer((response.text ?? '').replace(/[*#`]/g, '').trim());
  const sources = extractGroundingSources(response);
  return { answer, sources };
}

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/aac',
  'audio/flac',
]);

const RECORD_CALLER_FACTS_TOOL: FunctionDeclaration = {
  name: 'record_caller_facts',
  description:
    'Saves confirmed welfare intake facts mentioned by the rural citizen into the JanSahayak 8-Fact Verification Ledger and updates eligible scheme matches. Never pass Aadhaar numbers, OTPs, or bank account numbers.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      age: { type: Type.INTEGER, description: 'Caller age in years (1-110)' },
      gender: {
        type: Type.STRING,
        description: 'male, female, other, or prefer_not_to_say',
      },
      village: { type: Type.STRING, description: 'Village or town name' },
      district: { type: Type.STRING, description: 'District name' },
      state: { type: Type.STRING, description: 'Indian state name (e.g. Telangana)' },
      occupation: {
        type: Type.STRING,
        description:
          'One of: farmer, wage_worker, job_seeker, street_vendor, homemaker, artisan, small_business, student, senior_retired',
      },
      incomeBand: {
        type: Type.STRING,
        description: 'One of: low, medium, higher, unknown (never exact rupees)',
      },
      documents: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description:
          'Yes/No held papers from: aadhaar, ration_card, bank_account, land_papers, job_card, e_shram, ayushman, lpg, or none',
      },
      disabilityUdid: { type: Type.STRING, description: 'yes, no, or unknown' },
      category: {
        type: Type.STRING,
        description: 'One of: sc, st, obc, minority, general, prefer_not_to_say, unknown',
      },
    },
  },
};

const SEARCH_WELFARE_INFO_TOOL: FunctionDeclaration = {
  name: 'search_welfare_info',
  description:
    'Searches live official Indian government welfare scheme information (deadlines, payouts, eligibility updates) via Google Search when the caller asks a specific question.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: { type: Type.STRING, description: 'The caller welfare question to verify' },
    },
    required: ['query'],
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'jansahayak-voice',
      zeroKeyReady: true,
      optionalAiConfigured: getGeminiClient() !== null,
    });
  });

  app.get('/api/tts/status', (_req, res) => {
    const available = getGeminiClient() !== null;
    res.status(200).json({
      hdIndianVoiceAvailable: available,
      searchGroundingAvailable: available,
      audioTranscribeAvailable: available,
      liveVoiceAvailable: available,
    });
  });

  // Google Search Grounded Welfare Q&A powered by gemini-4-hydrogen + googleSearch tool.
  app.post('/api/search-qa', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(200).json({ grounded: false });
      return;
    }

    const rawQuestion = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const langCode =
      typeof req.body?.language === 'string' && VALID_LANG_CODES.has(req.body.language)
        ? req.body.language
        : 'en';
    const catalogueContext =
      typeof req.body?.catalogueContext === 'string' ? req.body.catalogueContext : undefined;

    if (!rawQuestion) {
      res.status(400).json({ grounded: false, error: 'Question text is required.' });
      return;
    }

    // Hard block on closed PMGDISHA scheme promotion even in Search Q&A
    if (/\bpmgdisha\b/i.test(rawQuestion)) {
      res.status(200).json({
        grounded: true,
        answer:
          'PMGDISHA closed in March 2024 and is no longer accepting new applications. Your verified local village agent can check current active skill and digital literacy schemes for you at home.',
        sources: [],
      });
      return;
    }

    try {
      const result = await runSearchGroundedWelfareQa(ai, rawQuestion, langCode, catalogueContext);
      if (!result.answer) {
        res.status(200).json({ grounded: false });
        return;
      }
      res.status(200).json({
        grounded: true,
        answer: result.answer,
        sources: result.sources,
      });
    } catch (err) {
      const formatted = formatGeminiErrorMessage(err, 'Live search grounding temporarily unavailable.');
      // Return 200 with grounded:false so Guided Call seamlessly uses the 85-scheme catalogue without console noise
      res.status(200).json({ grounded: false, error: formatted.message });
    }
  });

  // Dedicated HD Audio Transcription powered by gemini-3.5-transcribe for rural dialects & noisy lines.
  app.post('/api/transcribe', express.json({ limit: '8mb' }), async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        transcribed: false,
        error: 'HD audio transcription requires GEMINI_API_KEY.',
      });
      return;
    }

    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
    const langCode =
      typeof req.body?.language === 'string' && VALID_LANG_CODES.has(req.body.language)
        ? req.body.language
        : 'en';
    const langName = SUPPORTED_LANG_NAMES[langCode] ?? 'Indian English';

    const rawHints: unknown[] = Array.isArray(req.body?.dialectHints) ? req.body.dialectHints : [];
    const safeHints = rawHints
      .filter((h: unknown): h is string => typeof h === 'string' && h.trim().length > 0)
      .slice(0, 16)
      .map((h: string) => scrubSensitivePiiServer(h).slice(0, 40))
      .filter(Boolean);

    if (!audioBase64 || audioBase64.length < 32) {
      res.status(400).json({ transcribed: false, error: 'Valid audio clip is required.' });
      return;
    }

    const hintInstruction =
      safeHints.length > 0
        ? ` Common regional welfare/dialect phrases to recognize accurately: ${safeHints.join(', ')}.`
        : '';

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_TRANSCRIBE_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: `Transcribe this Indian citizen phone call audio verbatim in the exact spoken language (likely ${langName} or code-mixed Indian English/Hindi/Telugu/regional speech). Output ONLY the plain transcript text with no speaker labels, timestamps, or commentary.${hintInstruction}`,
            },
          ],
        },
      });

      const cleaned = scrubSensitivePiiServer((response.text ?? '').trim());
      if (!cleaned) {
        res.status(200).json({ transcribed: false, error: 'No clear speech detected in the clip.' });
        return;
      }

      res.status(200).json({ transcribed: true, text: cleaned });
    } catch (err) {
      const formatted = formatGeminiErrorMessage(err, 'Audio transcription failed.');
      res.status(formatted.status).json({ transcribed: false, error: formatted.message });
    }
  });

  // Low-latency streaming PCM TTS via Gemini 3.8 Flash Lite TTS.
  // Streams raw 24kHz 16-bit LE mono PCM chunks so first audio plays in ~350ms.
  app.post('/api/tts-stream', async (req, res) => {
    const ai = getGeminiClient('v1beta');
    if (!ai) {
      res.status(204).end();
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const langCode =
      typeof req.body?.language === 'string' && VALID_LANG_CODES.has(req.body.language)
        ? req.body.language
        : 'en';
    const pace =
      req.body?.pace === 'extra_slow' || req.body?.pace === 'slow' ? req.body.pace : 'normal';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required for TTS.' });
      return;
    }

    const clippedText = rawText.slice(0, 1200);
    const cacheKey = `${langCode}:${pace}:${clippedText}`;
    const cachedPcm = pcmCache.get(cacheKey);
    if (cachedPcm) {
      res.setHeader('Content-Type', 'audio/l16;rate=24000;channels=1');
      res.setHeader('X-TTS-Cache', 'HIT');
      res.status(200).send(cachedPcm);
      return;
    }

    const langName = SUPPORTED_LANG_NAMES[langCode] ?? 'Indian English';
    const style = buildIndianTtsStyle(langName, pace);

    try {
      const responseStream = await ai.models.generateContentStream({
        model: GEMINI_TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: clippedText,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      let headersSent = false;
      const collected: Buffer[] = [];

      for await (const chunk of responseStream) {
        const data = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (data) {
          const buf = Buffer.from(data, 'base64');
          if (buf.length > 0) {
            if (!headersSent) {
              res.status(200);
              res.setHeader('Content-Type', 'audio/l16;rate=24000;channels=1');
              res.setHeader('Transfer-Encoding', 'chunked');
              res.setHeader('Cache-Control', 'no-store');
              headersSent = true;
            }
            collected.push(buf);
            res.write(buf);
          }
        }
      }

      if (!headersSent) {
        res.status(204).end();
        return;
      }

      res.end();
      const fullPcm = Buffer.concat(collected);
      if (fullPcm.length > 0) {
        setCacheBounded(pcmCache, cacheKey, fullPcm);
      }
    } catch {
      if (!res.headersSent) {
        // Return 204 so client transparently falls back to browser Web Speech without noisy 502 errors
        res.status(204).end();
      } else {
        res.end();
      }
    }
  });

  // Unary WAV TTS fallback route
  app.post('/api/tts', async (req, res) => {
    const ai = getGeminiClient('v1beta');
    if (!ai) {
      res.status(204).end();
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const langCode =
      typeof req.body?.language === 'string' && VALID_LANG_CODES.has(req.body.language)
        ? req.body.language
        : 'en';
    const pace =
      req.body?.pace === 'extra_slow' || req.body?.pace === 'slow' ? req.body.pace : 'normal';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required for TTS.' });
      return;
    }

    const clippedText = rawText.slice(0, 1200);
    const cacheKey = `${langCode}:${pace}:${clippedText}`;
    const cached = wavCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.status(200).send(cached);
      return;
    }

    const langName = SUPPORTED_LANG_NAMES[langCode] ?? 'Indian English';
    const style = buildIndianTtsStyle(langName, pace);

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [{ text: clippedText, speechMetadata: { style } }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(204).end();
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      setCacheBounded(wavCache, cacheKey, wavBuffer);
      res.setHeader('Content-Type', 'audio/wav');
      res.status(200).send(wavBuffer);
    } catch {
      res.status(204).end();
    }
  });

  // Fast AI/ML Natural-Language Understanding engine (gemini-3.1-flash-lite + MINIMAL thinking -> ~250-450ms).
  // Understands ANY rural Indian phrasing, dialect, Hinglish/Tenglish, multi-fact replies, corrections, and side questions.
  app.post('/api/understand', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(200).json({ enhanced: false });
      return;
    }

    const {
      step,
      utterance,
      language,
      awaitingConfirmation,
      pendingSummary,
      activeNearMissQuestion,
      dialectExamples,
      qaContext,
    } = req.body ?? {};
    if (typeof step !== 'string' || typeof utterance !== 'string') {
      res.status(400).json({ enhanced: false, error: 'Invalid payload' });
      return;
    }

    const langName = SUPPORTED_LANG_NAMES[language] ?? 'Indian English';
    const dialectBlock = formatDialectFewShotBlock(dialectExamples);
    const groundedQaBlock =
      typeof qaContext === 'string' && qaContext.trim()
        ? `\nGROUNDED 85-SCHEME CATALOGUE CONTEXT (use ONLY these facts when answering questions, zero hallucinated schemes or fees):\n${qaContext.trim().slice(0, 1200)}`
        : '';

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_NLU_MODEL,
        contents: `You are the fast ML speech understanding engine for JanSahayak Voice, an Indian rural welfare voice helpline.
Current conversation step: "${step}"
Awaiting read-back yes/no confirmation: ${Boolean(awaitingConfirmation)} ${pendingSummary ? `(Pending summary: "${pendingSummary}")` : ''}
${activeNearMissQuestion ? `Active follow-up question: "${activeNearMissQuestion}"` : ''}
Active language: ${language || 'en'} (${langName})
Caller's spoken utterance (already PII-redacted): "${utterance}"${dialectBlock}${groundedQaBlock}

CRITICAL RULES:
- Accept ANY natural phrasing, regional slang, Hinglish/Tenglish/Tanglish, number words ("forty five", "pachas", "aravai rendu", "saath ke upar" -> 62), indirect answers ("polam pani" / "kheti" / "vyavasayam" / "hal chalata hoon" -> farmer, "unemployed" / "jobless" / "looking for work" / "seeking a job" / "berozgar" / "nirudyogi" -> job_seeker [NOT wage_worker], "coolie" / "majdoori" / "roju kooli" / "I drive an auto" -> wage_worker, "thela" / "bandi" -> street_vendor, "intlo unta" / "ghar sambhalti" -> homemaker, "we are poor / BPL / struggling" -> low, "I'm retired / old" -> senior_retired, "I stitch clothes / tailor / carpenter / weaver" -> artisan, "I study in college" -> student, "no documents" -> none).
- If the caller gives MULTIPLE facts in one sentence (e.g. "arre anna, naaku 62 years, Gajwel lo polam pani chestha, ration card undi"), extract ALL of them!
- If awaitingConfirmation is true:
  - Any agreement ("yes", "okay", "ok", "fine", "correct", "right", "haan", "ji", "theek hai", "avunu", "sare", "aam", "houdu", "ho", "haa", "sure", "go ahead") -> intent: "confirm".
  - Any disagreement with a new value ("no I am 55", "actually Warangal", "not farmer, tailor") -> intent: "correction" AND populate the corrected fact!
  - Pure disagreement ("no", "wrong", "nahi", "kaadu") -> intent: "deny".
- If caller asks a question (e.g., "Will I lose my ration card?", "How much does IGNOAPS give?", "Why do you need my village?", "Is this service free?") -> intent: "question" and provide a warm, accurate 1-2 sentence contextualReply in ${langName}, strictly grounded in the provided catalogue context and safety rules (never invent schemes or fees; never ask for Aadhaar/OTP/bank details on phone).
- If caller says they don't know / not sure -> intent: "unknown".
- If caller wants a human operator -> intent: "human".
- If caller asks to repeat -> intent: "repeat".
- NEVER output Aadhaar numbers, OTPs, or bank account numbers.

Return strict JSON matching the schema. Leave unused fields empty.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                description:
                  'One of: answer, confirm, deny, correction, unknown, human, repeat, question, unclear',
              },
              detectedLanguage: {
                type: Type.STRING,
                description: 'One of: en, hi, te, ta, kn, ml, mr, bn, gu, pa, or',
              },
              age: {
                type: Type.INTEGER,
                description: 'Caller age 1-110 if mentioned, else 0',
              },
              gender: {
                type: Type.STRING,
                description: 'male, female, other, prefer_not_to_say, or empty string',
              },
              village: { type: Type.STRING },
              district: { type: Type.STRING },
              state: { type: Type.STRING },
              occupation: {
                type: Type.STRING,
                description:
                  'farmer, wage_worker, job_seeker, street_vendor, homemaker, artisan, small_business, student, senior_retired, or empty string',
              },
              incomeBand: {
                type: Type.STRING,
                description: 'low, medium, higher, unknown, or empty string',
              },
              documents: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Any subset of: aadhaar, ration_card, bank_account, land_papers, job_card, e_shram, ayushman, lpg, or ["none"] if caller says they have none',
              },
              disabilityUdid: {
                type: Type.STRING,
                description: 'yes, no, unknown, or empty string',
              },
              category: {
                type: Type.STRING,
                description: 'sc, st, obc, minority, general, prefer_not_to_say, unknown, or empty string',
              },
              nearMissAnswer: {
                type: Type.STRING,
                description: 'yes, no, unknown, or empty string',
              },
              contextualReply: {
                type: Type.STRING,
                description: 'Brief 1-sentence helpful reply ONLY when intent is question',
              },
            },
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      const detected =
        typeof parsed?.detectedLanguage === 'string' && VALID_LANG_CODES.has(parsed.detectedLanguage)
          ? parsed.detectedLanguage
          : language || 'en';

      res.status(200).json({
        enhanced: true,
        ...parsed,
        detectedLanguage: detected,
      });
    } catch {
      res.status(200).json({ enhanced: false });
    }
  });

  // Streaming AI understanding route (SSE): streams spoken reply sentences token-by-token
  // so browser TTS starts speaking Sentence #1 BEFORE full completion, then emits structured JSON slots.
  app.post('/api/understand-stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (event: string, data: unknown) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    const ai = getGeminiClient();
    if (!ai) {
      sendEvent('result', { enhanced: false });
      res.end();
      return;
    }

    const {
      step,
      utterance,
      language,
      awaitingConfirmation,
      pendingSummary,
      activeNearMissQuestion,
      dialectExamples,
      qaContext,
    } = req.body ?? {};
    if (typeof step !== 'string' || typeof utterance !== 'string') {
      sendEvent('result', { enhanced: false });
      res.end();
      return;
    }

    const langName = SUPPORTED_LANG_NAMES[language] ?? 'Indian English';
    const dialectBlock = formatDialectFewShotBlock(dialectExamples);
    const groundedQaBlock =
      typeof qaContext === 'string' && qaContext.trim()
        ? `\nGROUNDED 85-SCHEME CATALOGUE CONTEXT (use ONLY these facts, zero hallucinations):\n${qaContext.trim().slice(0, 1200)}`
        : '';

    try {
      const responseStream = await ai.models.generateContentStream({
        model: GEMINI_NLU_MODEL,
        contents: `You are the real-time speech understanding engine for JanSahayak Voice, an Indian rural welfare voice helpline.
Current conversation step: "${step}"
Awaiting read-back yes/no confirmation: ${Boolean(awaitingConfirmation)} ${pendingSummary ? `(Pending summary: "${pendingSummary}")` : ''}
${activeNearMissQuestion ? `Active follow-up question: "${activeNearMissQuestion}"` : ''}
Active language: ${language || 'en'} (${langName})
Caller's spoken utterance (already PII-redacted): "${utterance}"${dialectBlock}${groundedQaBlock}

OUTPUT FORMAT (STRICT TWO-LINE PROTOCOL — NO MARKDOWN):
Line 1: SPEECH: <Only if the caller asked a question (e.g. "Is this free?", "Will I lose my ration card?", "How much does IGNOAPS give?", "Why do you need my village?"), write a warm, grounded 1-2 sentence answer in ${langName} ending with a period. Otherwise leave blank after SPEECH:>
Line 2: JSON: <compact single-line JSON with "intent" ("answer"|"confirm"|"deny"|"correction"|"unknown"|"human"|"repeat"|"question"|"unclear"), "detectedLanguage" ("en"|"hi"|"te"|"ta"|"kn"|"ml"|"mr"|"bn"|"gu"|"pa"|"or"), and ONLY the extracted fields actually mentioned by the caller from: age (1-110), gender ("male"|"female"|"other"|"prefer_not_to_say"), village, district, state, occupation ("farmer"|"wage_worker"|"job_seeker"|"street_vendor"|"homemaker"|"artisan"|"small_business"|"student"|"senior_retired"), incomeBand ("low"|"medium"|"higher"|"unknown"), documents (array of "aadhaar"|"ration_card"|"bank_account"|"land_papers"|"job_card"|"e_shram"|"ayushman"|"lpg"|"none"), disabilityUdid ("yes"|"no"|"unknown"), category ("sc"|"st"|"obc"|"minority"|"general"|"prefer_not_to_say"|"unknown"), nearMissAnswer ("yes"|"no"|"unknown")>

RULES:
- Extract ALL facts mentioned in one utterance across multiple questions (including regional slang like polam pani, kheti, roju kooli, bandi, thela, intlo unta, saath ke upar, aravai rendu). Omit unmentioned keys completely!
- NEVER invent schemes or fees, and NEVER ask for or output Aadhaar numbers, OTPs, or bank account details.
- Always emit Line 1 (SPEECH:) first so voice playback starts immediately, then Line 2 (JSON:).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      let fullBuffer = '';
      let emittedSpeechLen = 0;
      let speechDone = false;

      for await (const chunk of responseStream) {
        const piece = chunk.text ?? '';
        if (!piece) continue;
        fullBuffer += piece;

        if (!speechDone) {
          const speechPrefixIdx = fullBuffer.indexOf('SPEECH:');
          if (speechPrefixIdx >= 0) {
            const afterPrefix = fullBuffer.slice(speechPrefixIdx + 'SPEECH:'.length);
            const jsonMarkerIdx = afterPrefix.search(/\r?\n\s*JSON:/i);
            const speechPortion =
              jsonMarkerIdx >= 0 ? afterPrefix.slice(0, jsonMarkerIdx) : afterPrefix;
            const trimmedStart = speechPortion.replace(/^\s+/, '');
            if (trimmedStart.length > emittedSpeechLen) {
              const delta = trimmedStart.slice(emittedSpeechLen);
              emittedSpeechLen = trimmedStart.length;
              if (delta) {
                sendEvent('delta', { text: delta });
              }
            }
            if (jsonMarkerIdx >= 0) {
              speechDone = true;
            }
          }
        }
      }

      // Parse structured JSON payload from Line 2
      const jsonIdx = fullBuffer.search(/JSON:\s*/i);
      let parsed: Record<string, unknown> = {};
      if (jsonIdx >= 0) {
        const rawJsonPart = fullBuffer.slice(jsonIdx).replace(/^JSON:\s*/i, '').trim();
        const firstBrace = rawJsonPart.indexOf('{');
        const lastBrace = rawJsonPart.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          parsed = JSON.parse(rawJsonPart.slice(firstBrace, lastBrace + 1));
        }
      } else {
        const firstBrace = fullBuffer.indexOf('{');
        const lastBrace = fullBuffer.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          parsed = JSON.parse(fullBuffer.slice(firstBrace, lastBrace + 1));
        }
      }

      // Always prefer the exact streamed SPEECH line as contextualReply so transcript & live TTS stay 100% in sync
      const speechLineMatch = fullBuffer.match(/SPEECH:\s*([^\r\n]+)/i);
      const streamedSpeech = speechLineMatch ? speechLineMatch[1].trim() : '';
      if (streamedSpeech) {
        parsed.contextualReply = streamedSpeech;
      }

      const detected =
        typeof parsed?.detectedLanguage === 'string' && VALID_LANG_CODES.has(parsed.detectedLanguage)
          ? parsed.detectedLanguage
          : language || 'en';

      sendEvent('result', {
        enhanced: Object.keys(parsed).length > 0,
        ...parsed,
        detectedLanguage: detected,
        streamedSpeechText: streamedSpeech || undefined,
      });
      res.end();
    } catch {
      sendEvent('result', { enhanced: false });
      res.end();
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = http.createServer(app);

  // Real-time bidirectional Live Voice WebSocket bridge powered by gemini-3.8-live.
  const liveWss = new WebSocketServer({ server: httpServer, path: '/api/live-voice' });

  liveWss.on('connection', async (clientWs, req) => {
    const ai = getGeminiClient();
    if (!ai) {
      clientWs.send(
        JSON.stringify({ type: 'error', message: 'Live AI Voice requires GEMINI_API_KEY.' }),
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url ?? '/api/live-voice', `http://localhost:${PORT}`);
    const rawLang = reqUrl.searchParams.get('lang') ?? 'en';
    const langCode = VALID_LANG_CODES.has(rawLang) ? rawLang : 'en';
    const langName = SUPPORTED_LANG_NAMES[langCode] ?? 'Indian English';

    let closed = false;
    let session: Awaited<ReturnType<typeof ai.live.connect>> | null = null;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await ai.live.connect({
        model: GEMINI_LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [
            {
              functionDeclarations: [RECORD_CALLER_FACTS_TOOL, SEARCH_WELFARE_INFO_TOOL],
            },
          ],
          systemInstruction: `You are JanSahayak Voice, a warm, calm, patient rural Indian welfare voice mediator speaking in ${langName} (and switching seamlessly if the caller speaks another Indian language).
ROLE & HARD GUARDRAILS:
1. You are a Connector and Mediator, NOT an applier. You check eligibility across 85 active Central and Telangana government schemes and arrange a verified local village agent (CSC VLE, Postman, or Bank Mitra) home visit.
2. Start the call immediately with a brief warm greeting in ${langName}, explain that no app, reading, or typing is needed, and explicitly state: "I will NEVER ask for your Aadhaar number, OTP, or bank account details on this call."
3. Collect 8 simple facts naturally one or two at a time: age, gender, village/district/state, occupation, income band (low/medium/higher — never exact rupees), documents held (Yes/No only), disability certificate (UDID), and category (SC/ST/OBC/minority/general/prefer not to say).
4. Whenever the caller shares any of those facts, IMMEDIATELY call the \`record_caller_facts\` tool so their live case ledger and matched schemes update in real time!
5. If the caller asks a specific question about latest scheme payouts, deadlines, or rules, call \`search_welfare_info\` to get verified up-to-date Google Search facts, answer briefly, and smoothly continue.
6. NEVER recommend PMGDISHA (closed March 2024). Always describe matched schemes as "likely — verified at home with your papers", never guaranteed/pre-approved.
7. Keep every spoken turn concise (1–3 warm sentences) so rural callers on phone lines can follow easily.`,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (closed) return;
            const content = message.serverContent;
            if (content?.interrupted) {
              sendSafe({ type: 'interrupted' });
            }
            if (content?.inputTranscription?.text) {
              const safeIn = scrubSensitivePiiServer(content.inputTranscription.text);
              if (safeIn.trim()) {
                sendSafe({ type: 'input_transcript', text: safeIn });
              }
            }
            if (content?.outputTranscription?.text) {
              const safeOut = scrubSensitivePiiServer(content.outputTranscription.text);
              if (safeOut.trim()) {
                sendSafe({ type: 'output_transcript', text: safeOut });
              }
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ type: 'audio', audio: part.inlineData.data });
              }
            }

            // Handle Live API tool calls asynchronously and sync with UI
            const toolCalls = message.toolCall?.functionCalls ?? [];
            for (const call of toolCalls) {
              if (call.name === 'record_caller_facts' && call.args) {
                sendSafe({ type: 'facts_extracted', facts: call.args });
                session?.sendToolResponse({
                  functionResponses: [
                    {
                      id: call.id,
                      name: call.name,
                      response: {
                        saved: true,
                        note: 'Ledger and matched schemes updated. Continue naturally to any remaining facts.',
                      },
                    },
                  ],
                });
              } else if (call.name === 'search_welfare_info') {
                const queryArg =
                  typeof (call.args as { query?: unknown })?.query === 'string'
                    ? (call.args as { query: string }).query
                    : '';
                void runSearchGroundedWelfareQa(ai, queryArg, langCode)
                  .then((qa) => {
                    if (qa.sources.length > 0) {
                      sendSafe({ type: 'search_sources', sources: qa.sources });
                    }
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            answer:
                              qa.answer ||
                              'Verified village agent will confirm exact latest rules during the home visit.',
                            sourceCount: qa.sources.length,
                          },
                        },
                      ],
                    });
                  })
                  .catch(() => {
                    session?.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: {
                            answer:
                              'Live search was temporarily unavailable; share our standard welfare guidance and mention the village agent will verify at home.',
                          },
                        },
                      ],
                    });
                  });
              }
            }
          },
          onerror: (err) => {
            const formatted = formatGeminiErrorMessage(
              err,
              'Live voice connection encountered an error.',
            );
            sendSafe({
              type: 'error',
              message: formatted.message,
            });
          },
          onclose: () => {
            if (!closed && clientWs.readyState === clientWs.OPEN) {
              clientWs.close();
            }
          },
        },
      });

      if (closed) {
        session.close();
        return;
      }

      sendSafe({ type: 'ready' });
      // Trigger the warm safety-promise greeting immediately on connect
      session.sendRealtimeInput({
        text: `The citizen just answered the phone. Greet them warmly in ${langName}, state the safety promise (never ask for Aadhaar number, OTP, or bank details), and ask their age to begin.`,
      });
    } catch (err) {
      const formatted = formatGeminiErrorMessage(err, 'Failed to start Gemini Live session.');
      sendSafe({ type: 'error', message: formatted.message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (closed || !session) return;
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; data?: string; text?: string };
        if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          const safeText = scrubSensitivePiiServer(msg.text.trim());
          session.sendRealtimeInput({ text: safeText });
        }
      } catch {
        // ignore malformed frames
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
      session = null;
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`JanSahayak Voice running at http://localhost:${PORT}`);
  });
}

startServer();
