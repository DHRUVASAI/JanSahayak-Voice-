import {
  CategoryOption,
  FsmStep,
  GenderOption,
  GroundingSource,
  IncomeBand,
  OccupationOption,
  SupportedLanguage,
  TriState,
} from '../types/welfare';

export type MlIntent =
  | 'answer'
  | 'confirm'
  | 'deny'
  | 'correction'
  | 'unknown'
  | 'human'
  | 'repeat'
  | 'question'
  | 'unclear';

export interface MlUnderstandingResult {
  enhanced: boolean;
  intent?: MlIntent;
  detectedLanguage?: SupportedLanguage;
  age?: number;
  gender?: GenderOption | 'prefer_not_to_say' | '';
  village?: string;
  district?: string;
  state?: string;
  occupation?: OccupationOption | '';
  incomeBand?: IncomeBand | '';
  documents?: string[];
  disabilityUdid?: TriState | '';
  category?: CategoryOption | '';
  nearMissAnswer?: TriState | '';
  contextualReply?: string;
  streamedSpeechText?: string;
}

export interface MlDialectFewShot {
  phrase: string;
  language: SupportedLanguage;
  slot: string;
  canonicalValue: string;
}

export interface MlUnderstandParams {
  step: FsmStep;
  utterance: string;
  language: SupportedLanguage;
  awaitingConfirmation: boolean;
  pendingSummary?: string;
  activeNearMissQuestion?: string;
  dialectExamples?: MlDialectFewShot[];
  qaContext?: string;
}

export interface AiCapabilities {
  hdIndianVoiceAvailable: boolean;
  searchGroundingAvailable: boolean;
  audioTranscribeAvailable: boolean;
  liveVoiceAvailable: boolean;
}

export interface SearchGroundedQaResult {
  grounded: boolean;
  answer?: string;
  sources?: GroundingSource[];
  error?: string;
}

export interface AudioTranscribeResult {
  transcribed: boolean;
  text?: string;
  error?: string;
}

export async function fetchAiCapabilities(): Promise<AiCapabilities> {
  const fallback: AiCapabilities = {
    hdIndianVoiceAvailable: false,
    searchGroundingAvailable: false,
    audioTranscribeAvailable: false,
    liveVoiceAvailable: false,
  };
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return fallback;
  }
  try {
    const res = await fetch('/api/tts/status');
    if (!res.ok) return fallback;
    const data = (await res.json()) as Partial<AiCapabilities>;
    const hd = Boolean(data?.hdIndianVoiceAvailable);
    return {
      hdIndianVoiceAvailable: hd,
      searchGroundingAvailable: Boolean(data?.searchGroundingAvailable ?? hd),
      audioTranscribeAvailable: Boolean(data?.audioTranscribeAvailable ?? hd),
      liveVoiceAvailable: Boolean(data?.liveVoiceAvailable ?? hd),
    };
  } catch {
    return fallback;
  }
}

/**
 * Calls server-side `POST /api/search-qa` powered by `gemini-4-hydrogen` + Google Search grounding.
 * Returns up-to-date government scheme answers with verified web citations, falling back cleanly when zero-key.
 */
export async function searchGroundedQa(params: {
  question: string;
  language: SupportedLanguage;
  catalogueContext?: string;
}): Promise<SearchGroundedQaResult> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { grounded: false };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const resp = await fetch('/api/search-qa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const errData = (await resp.json().catch(() => ({}))) as { error?: string };
      return { grounded: false, error: errData.error };
    }
    const data = (await resp.json()) as SearchGroundedQaResult;
    if (data?.grounded && typeof data.answer === 'string' && data.answer.trim()) {
      return {
        grounded: true,
        answer: data.answer.trim(),
        sources: Array.isArray(data.sources) ? data.sources : [],
      };
    }
    return { grounded: false, error: data?.error };
  } catch {
    return { grounded: false };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Calls server-side `POST /api/transcribe` powered by `gemini-3.5-transcribe`.
 * Transcribes recorded microphone audio clips with rural Indian dialect awareness.
 */
export async function transcribeAudioClip(params: {
  audioBase64: string;
  mimeType: string;
  language: SupportedLanguage;
  dialectHints?: string[];
}): Promise<AudioTranscribeResult> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { transcribed: false, error: 'Browser fetch unavailable.' };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);

  try {
    const resp = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    const data = (await resp.json().catch(() => ({}))) as AudioTranscribeResult;
    if (!resp.ok) {
      return { transcribed: false, error: data.error || 'Transcription failed.' };
    }
    if (data?.transcribed && typeof data.text === 'string' && data.text.trim()) {
      return { transcribed: true, text: data.text.trim() };
    }
    return { transcribed: false, error: data?.error || 'Could not hear speech clearly.' };
  } catch {
    return { transcribed: false, error: 'Transcription request timed out.' };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Unary ML understanding fallback (`POST /api/understand`).
 */
export async function understandUtteranceWithMl(
  params: MlUnderstandParams,
): Promise<MlUnderstandingResult> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { enhanced: false };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3200);

  try {
    const resp = await fetch('/api/understand', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
    if (!resp.ok) return { enhanced: false };
    const data = (await resp.json()) as MlUnderstandingResult;
    if (data && data.enhanced) {
      return data;
    }
    return { enhanced: false };
  } catch {
    return { enhanced: false };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Real-time SSE streaming ML understanding (`POST /api/understand-stream`).
 * Streams spoken reply deltas immediately via `onSpeechDelta` so TTS synthesis begins
 * on Sentence #1 BEFORE full AI generation completes, then resolves with structured JSON slots.
 * Silently falls back to unary `/api/understand` or zero-key `{ enhanced: false }` if unavailable.
 */
export async function streamUnderstandUtteranceWithMl(
  params: MlUnderstandParams,
  callbacks?: {
    onSpeechDelta?: (delta: string) => void;
  },
): Promise<MlUnderstandingResult> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { enhanced: false };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 9000);

  try {
    const resp = await fetch('/api/understand-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    if (!resp.ok || !resp.body) {
      return understandUtteranceWithMl(params);
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: MlUnderstandingResult | null = null;

    const processEventBlock = (block: string) => {
      const lines = block.split(/\r?\n/);
      let eventName = 'message';
      let dataPayload = '';
      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataPayload += line.slice(5).trim();
        }
      }
      if (!dataPayload) return;
      try {
        const parsed = JSON.parse(dataPayload);
        if (eventName === 'delta' && typeof parsed?.text === 'string' && parsed.text) {
          callbacks?.onSpeechDelta?.(parsed.text);
        } else if (eventName === 'result') {
          finalResult = parsed as MlUnderstandingResult;
        }
      } catch {
        // ignore malformed SSE chunk
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf('\n\n');
        while (boundary >= 0) {
          const eventBlock = buffer.slice(0, boundary).trim();
          buffer = buffer.slice(boundary + 2);
          if (eventBlock) processEventBlock(eventBlock);
          boundary = buffer.indexOf('\n\n');
        }
      }
      if (done) break;
    }

    if (buffer.trim()) {
      processEventBlock(buffer.trim());
    }

    if (finalResult) {
      return finalResult;
    }
    return { enhanced: false };
  } catch {
    return { enhanced: false };
  } finally {
    window.clearTimeout(timer);
  }
}
