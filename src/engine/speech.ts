import { LANGUAGE_SPEECH_CODES } from '../data/i18n';
import { SupportedLanguage } from '../types/welfare';

export type VoicePace = 'extra_slow' | 'slow' | 'normal';

export interface SpeechStreamSession {
  pushSentence: (sentence: string) => void;
  finish: () => void;
  cancel: () => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string; confidence: number };
    };
  };
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

// Preferred clear Indian TTS voice names across Chrome, Edge, Safari, Android & macOS
const PREFERRED_INDIAN_VOICE_HINTS = [
  'google हिन्दी',
  'google telugu',
  'google తెలుగు',
  'google tamil',
  'google தமிழ்',
  'google kannada',
  'google malayalam',
  'google marathi',
  'google bengali',
  'google gujarati',
  'google punjabi',
  'google odia',
  'neerja',
  'prabhat',
  'swara',
  'madhur',
  'shruti',
  'mohan',
  'pallavi',
  'valluvar',
  'sapna',
  'gagan',
  'sobhna',
  'midhun',
  'aarohi',
  'tanishaa',
  'dhwani',
  'veena',
  'rishi',
  'lekha',
  'heera',
  'ravi',
  'kalpana',
  'india',
  'indian',
];

const PCM_SAMPLE_RATE = 24000;

let cachedVoices: SpeechSynthesisVoice[] = [];
let sharedAudioCtx: AudioContext | null = null;
let activeAudioSources: AudioBufferSourceNode[] = [];
let activeAbortControllers: AbortController[] = [];
let browserFallbackWatchdog: number | null = null;
let playbackToken = 0;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function getOrCreateSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

/**
 * Unlocks a single persistent Web Audio AudioContext synchronously inside a user gesture
 * (e.g., "Start Voice Call", "Unmute Mic", "Send").
 * Prevents browser autoplay restrictions from blocking audio mid-conversation after async turns.
 */
export function unlockAudioEngine(): void {
  const ctx = getOrCreateSharedAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const silentBuffer = ctx.createBuffer(1, 1, PCM_SAMPLE_RATE);
    const source = ctx.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore
  }
}

function loadAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (isSpeechSynthesisSupported()) {
  loadAvailableVoices();
  try {
    window.speechSynthesis.onvoiceschanged = () => {
      loadAvailableVoices();
    };
  } catch {
    // ignore
  }
}

/**
 * Cleans abbreviations, dashes, and slashes into natural spoken phrases
 * so both HD Gemini TTS and browser SpeechSynthesis read every word clearly.
 */
export function prepareTextForClearSpeech(text: string, _language: SupportedLanguage): string {
  return text
    .replace(/\bJS-([A-Z]{2})-(\d{4})\b/g, (_match, stateCode: string, digits: string) => {
      const letters = `J S, ${stateCode.split('').join(' ')}`;
      const spacedDigits = digits.split('').join(' ');
      return `${letters}, ${spacedDigits}`;
    })
    .replace(/\bCSC VLE\b/g, 'village service agent')
    .replace(/\bUDID\b/g, 'disability certificate')
    .replace(/\bOTP\b/g, 'O T P')
    .replace(/\bIFSC\b/g, 'I F S C')
    .replace(/\bPMFBY\b/g, 'crop insurance scheme')
    .replace(/\bIGNOAPS\b/g, 'old age pension')
    .replace(/\bNFSA\b/g, 'ration card scheme')
    .replace(/\bPM-JAY\b/g, 'Ayushman health cover')
    .replace(/\bPMAY-G\b/g, 'rural housing scheme')
    .replace(/\bPM-KISAN\b/g, 'PM Kisan farmer support')
    .replace(/\bLPG\b/g, 'cooking gas')
    .replace(/\bKYC\b/g, 'K Y C')
    .replace(/\bOBC\b/g, 'O B C')
    .replace(/\bSC\b/g, 'S C')
    .replace(/\bST\b/g, 'S T')
    .replace(/\[REDACTED\]/g, 'private number removed')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*\/\s*/g, ' or ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * VOX-05: Filters known silence/static STT hallucinations (e.g. Whisper/WebSpeech phantom captions)
 * so open-mic silence never triggers false turns.
 */
export function isPhantomSilenceHallucination(transcript: string, confidence?: number): boolean {
  const cleaned = transcript.trim().toLowerCase().replace(/[.,!?;:'"…]+/g, '').trim();
  if (!cleaned) return true;
  if (
    /^(thank you for watching|thanks for watching|subtitles by|subscribe|like and subscribe|amara org|mbc|you|bye bye|blank audio|music|applause)$/i.test(
      cleaned,
    )
  ) {
    return true;
  }
  if (typeof confidence === 'number' && confidence > 0 && confidence < 0.22 && cleaned.length <= 4) {
    return true;
  }
  return false;
}

/**
 * Strictly selects a browser voice matching the requested Indian language.
 * NEVER assigns an English voice to read Hindi/Telugu/Tamil/etc. script.
 */
export function selectClearIndianVoice(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const targetLocale = LANGUAGE_SPEECH_CODES[language].toLowerCase();
  const langPrefix = language.toLowerCase();

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const vLang = (v.lang || '').toLowerCase().replace('_', '-');
    const vName = (v.name || '').toLowerCase();
    let score = 0;

    if (vLang === targetLocale) {
      score += 120;
    } else if (vLang.startsWith(`${langPrefix}-`) || vLang === langPrefix) {
      score += 90;
    } else {
      return 0;
    }

    if (PREFERRED_INDIAN_VOICE_HINTS.some((hint) => vName.includes(hint))) {
      score += 35;
    }
    if (vName.includes('natural') || vName.includes('neural') || vName.includes('google')) {
      score += 20;
    }
    if (v.localService) {
      score += 5;
    }
    return score;
  };

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const v of voices) {
    const sc = scoreVoice(v);
    if (sc > bestScore) {
      bestScore = sc;
      best = v;
    }
  }
  return best;
}

export function getActiveIndianVoiceLabel(
  language: SupportedLanguage,
  hdIndianVoiceAvailable = false,
): string {
  if (hdIndianVoiceAvailable) {
    return `Clear Studio Indian Voice (${LANGUAGE_SPEECH_CODES[language]})`;
  }
  const voices = loadAvailableVoices();
  const chosen = selectClearIndianVoice(voices, language);
  if (chosen) {
    return `${chosen.name} (${chosen.lang})`;
  }
  return `Indian Voice (${LANGUAGE_SPEECH_CODES[language]})`;
}

export async function checkHdIndianVoiceStatus(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/tts/status');
    if (!res.ok) return false;
    const data = (await res.json()) as { hdIndianVoiceAvailable?: boolean };
    return Boolean(data?.hdIndianVoiceAvailable);
  } catch {
    return false;
  }
}

function cleanupActiveAudio(): void {
  if (browserFallbackWatchdog !== null) {
    window.clearTimeout(browserFallbackWatchdog);
    browserFallbackWatchdog = null;
  }
  for (const ctrl of activeAbortControllers) {
    try {
      ctrl.abort();
    } catch {
      // ignore
    }
  }
  activeAbortControllers = [];

  for (const src of activeAudioSources) {
    try {
      src.onended = null;
      src.stop();
      src.disconnect();
    } catch {
      // ignore
    }
  }
  activeAudioSources = [];
}

export function stopSpeaking(): void {
  playbackToken += 1;
  cleanupActiveAudio();
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

function paceToPlaybackRate(pace: VoicePace): number {
  if (pace === 'extra_slow') return 0.82;
  if (pace === 'slow') return 0.9;
  return 1.0;
}

function speakSentenceWithBrowserFallback(
  cleanText: string,
  language: SupportedLanguage,
  token: number,
  pace: VoicePace,
  onStart?: () => void,
): Promise<void> {
  return new Promise((resolve) => {
    if (token !== playbackToken || !isSpeechSynthesisSupported() || !cleanText.trim()) {
      resolve();
      return;
    }

    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      if (browserFallbackWatchdog !== null) {
        window.clearTimeout(browserFallbackWatchdog);
        browserFallbackWatchdog = null;
      }
      resolve();
    };

    try {
      window.speechSynthesis.cancel();
      const targetLang = LANGUAGE_SPEECH_CODES[language];
      const voices = loadAvailableVoices();
      const chosenVoice = selectClearIndianVoice(voices, language);
      const rate = pace === 'extra_slow' ? 0.74 : pace === 'slow' ? 0.85 : 1.0;

      const estMs = Math.max(3500, Math.min(20000, cleanText.length * 95));
      browserFallbackWatchdog = window.setTimeout(done, estMs);

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = chosenVoice?.lang || targetLang;
      utterance.rate = rate;
      utterance.pitch = 0.98;
      utterance.volume = 1.0;
      if (chosenVoice) utterance.voice = chosenVoice;

      utterance.onstart = () => {
        if (token === playbackToken) onStart?.();
      };
      utterance.onend = done;
      utterance.onerror = done;

      window.speechSynthesis.speak(utterance);
    } catch {
      done();
    }
  });
}

/**
 * Streams a single sentence's raw 24kHz PCM from `/api/tts-stream` directly into the
 * persistent unlocked AudioContext and resolves when that sentence finishes playing.
 */
async function playSentenceStreamPcm(
  responsePromise: Promise<Response | null>,
  audioCtx: AudioContext,
  token: number,
  pace: VoicePace,
  onStart?: () => void,
): Promise<boolean> {
  const response = await responsePromise;
  if (token !== playbackToken) return true;
  if (!response) return false;

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || response.status !== 200 || !contentType.includes('audio/l16') || !response.body) {
    return false;
  }

  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume();
    } catch {
      // continue attempting playback
    }
  }

  const reader = response.body.getReader();
  const playbackRate = paceToPlaybackRate(pace);
  let remainderByte: number | null = null;
  let nextStartTime = 0;
  let started = false;
  const sentenceSources: AudioBufferSourceNode[] = [];

  const scheduleInt16Chunk = (bytes: Uint8Array) => {
    if (token !== playbackToken || bytes.length === 0) return;

    let combined: Uint8Array;
    if (remainderByte !== null) {
      combined = new Uint8Array(bytes.length + 1);
      combined[0] = remainderByte;
      combined.set(bytes, 1);
      remainderByte = null;
    } else {
      combined = bytes;
    }

    const usableLen = combined.length - (combined.length % 2);
    if (combined.length % 2 === 1) {
      remainderByte = combined[combined.length - 1];
    }
    if (usableLen < 2) return;

    const sampleCount = usableLen / 2;
    const float32 = new Float32Array(sampleCount);
    const view = new DataView(combined.buffer, combined.byteOffset, usableLen);
    for (let i = 0; i < sampleCount; i++) {
      float32[i] = view.getInt16(i * 2, true) / 32768;
    }

    const audioBuffer = audioCtx.createBuffer(1, sampleCount, PCM_SAMPLE_RATE);
    audioBuffer.copyToChannel(float32, 0);

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = playbackRate;
    source.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (!started) {
      started = true;
      nextStartTime = now + 0.03;
      onStart?.();
    } else if (nextStartTime < now + 0.008) {
      nextStartTime = now + 0.008;
    }

    source.start(nextStartTime);
    nextStartTime += audioBuffer.duration / playbackRate;
    activeAudioSources.push(source);
    sentenceSources.push(source);
  };

  while (true) {
    const { done, value } = await reader.read();
    if (token !== playbackToken) {
      try {
        await reader.cancel();
      } catch {
        // ignore
      }
      return true;
    }
    if (value && value.length > 0) {
      scheduleInt16Chunk(value);
    }
    if (done) break;
  }

  const finalSrc = sentenceSources.length > 0 ? sentenceSources[sentenceSources.length - 1] : null;
  if (!finalSrc) return false;

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    finalSrc.onended = done;
    const remainingMs = Math.max(60, Math.ceil((nextStartTime - audioCtx.currentTime) * 1000) + 140);
    window.setTimeout(done, remainingMs);
  });

  return true;
}

/**
 * Creates a pipelined sentence-by-sentence TTS speech stream.
 * - Begins speaking Sentence #1 as soon as it is pushed (sub-400ms startup).
 * - Lookahead-prefetches Sentence #2+ from `/api/tts-stream` in parallel while Sentence #1 plays
 *   so multi-sentence AI and FSM responses flow with zero gaps!
 * - Calls `onEnd()` once `finish()` has been invoked and all queued sentences finish playing.
 */
export function beginSpeechStream(
  language: SupportedLanguage,
  options?: {
    muted?: boolean;
    pace?: VoicePace;
    onStart?: () => void;
    onEnd?: () => void;
  },
): SpeechStreamSession {
  stopSpeaking();
  const token = ++playbackToken;
  const pace: VoicePace = options?.pace ?? 'normal';

  if (options?.muted || typeof window === 'undefined' || typeof fetch !== 'function') {
    let ended = false;
    return {
      pushSentence: () => {},
      finish: () => {
        if (!ended && token === playbackToken) {
          ended = true;
          options?.onEnd?.();
        }
      },
      cancel: () => {
        if (token === playbackToken) stopSpeaking();
      },
    };
  }

  interface QueuedSentence {
    cleanText: string;
    fetchPromise: Promise<Response | null>;
  }

  const queue: QueuedSentence[] = [];
  let streamFinished = false;
  let pumping = false;
  let notifiedStart = false;
  let notifiedEnd = false;

  const fireStartOnce = () => {
    if (!notifiedStart && token === playbackToken) {
      notifiedStart = true;
      options?.onStart?.();
    }
  };

  const fireEndOnce = () => {
    if (!notifiedEnd && token === playbackToken) {
      notifiedEnd = true;
      activeAudioSources = [];
      options?.onEnd?.();
    }
  };

  const prefetchSentence = (cleanText: string): Promise<Response | null> => {
    const controller = new AbortController();
    activeAbortControllers.push(controller);
    return fetch('/api/tts-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, language, pace }),
      signal: controller.signal,
    }).catch(() => null);
  };

  const pumpQueue = async () => {
    if (pumping) return;
    pumping = true;

    try {
      const audioCtx = getOrCreateSharedAudioContext();

      while (queue.length > 0 && token === playbackToken) {
        const nextItem = queue.shift()!;
        let playedViaStream = false;

        if (audioCtx) {
          try {
            playedViaStream = await playSentenceStreamPcm(
              nextItem.fetchPromise,
              audioCtx,
              token,
              pace,
              fireStartOnce,
            );
          } catch {
            playedViaStream = false;
          }
        }

        if (token !== playbackToken) return;

        if (!playedViaStream) {
          await speakSentenceWithBrowserFallback(
            nextItem.cleanText,
            language,
            token,
            pace,
            fireStartOnce,
          );
        }
      }
    } finally {
      pumping = false;
      if (token === playbackToken && streamFinished && queue.length === 0) {
        fireEndOnce();
      }
    }
  };

  return {
    pushSentence: (rawSentence: string) => {
      if (token !== playbackToken || streamFinished) return;
      const cleanText = prepareTextForClearSpeech(rawSentence, language);
      if (!cleanText) return;
      // Immediately start lookahead-fetching PCM for this sentence while earlier sentence plays!
      queue.push({ cleanText, fetchPromise: prefetchSentence(cleanText) });
      void pumpQueue();
    },
    finish: () => {
      if (token !== playbackToken) return;
      streamFinished = true;
      if (!pumping && queue.length === 0) {
        fireEndOnce();
      }
    },
    cancel: () => {
      if (token === playbackToken) {
        stopSpeaking();
      }
    },
  };
}

/**
 * Convenience wrapper that splits a complete utterance into sentences and streams them
 * through the pipelined sentence TTS engine so Sentence #1 begins playing immediately.
 */
export function speakText(
  text: string,
  language: SupportedLanguage,
  options?: {
    muted?: boolean;
    pace?: VoicePace;
    onStart?: () => void;
    onEnd?: () => void;
  },
): void {
  const session = beginSpeechStream(language, options);
  const sentences = text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0 && text.trim()) {
    session.pushSentence(text.trim());
  } else {
    for (const sentence of sentences) {
      session.pushSentence(sentence);
    }
  }
  session.finish();
}

/**
 * Lightweight Web Audio API microphone Voice Activity Detector (VAD).
 * Feeds real-time voice amplitude (0..1) and speech presence into the Voice Orb.
 */
export async function startVoiceActivityMonitor(callbacks: {
  onLevel: (level: number, voiceActive: boolean) => void;
}): Promise<() => void> {
  if (
    typeof window === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return () => {};
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      stream.getTracks().forEach((t) => t.stop());
      return () => {};
    }

    const audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let active = true;
    let rafId = 0;
    let lastEmit = 0;

    const sample = (now: number) => {
      if (!active) return;
      if (now - lastEmit >= 60) {
        lastEmit = now;
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const centered = (dataArray[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        const normalized = Math.min(1, rms * 4.5);
        callbacks.onLevel(normalized, normalized > 0.12);
      }
      rafId = window.requestAnimationFrame(sample);
    };

    rafId = window.requestAnimationFrame(sample);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      try {
        source.disconnect();
        void audioCtx.close();
      } catch {
        // ignore
      }
      stream.getTracks().forEach((t) => t.stop());
      callbacks.onLevel(0, false);
    };
  } catch {
    return () => {};
  }
}

const PAUSE_TOLERANCE_MS = 1650;

export function startListening(params: {
  language: SupportedLanguage;
  onSpeechStart?: () => void;
  onSpeechEnd?: () => void;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}): (() => void) | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    params.onError('unsupported');
    params.onEnd();
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = LANGUAGE_SPEECH_CODES[params.language];
  // VOX-04: continuous mode + 1.65s pause tolerance so callers can pause 1.5s mid-sentence to think!
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 2;

  let deliveredFinal = false;
  let stoppedManually = false;
  let accumulatedFinal = '';
  let lastConfidence = 1;
  let silenceTimer: number | null = null;

  const clearSilenceTimer = () => {
    if (silenceTimer !== null) {
      window.clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const commitIfReady = () => {
    clearSilenceTimer();
    const candidate = accumulatedFinal.trim();
    if (!candidate || deliveredFinal || stoppedManually) return;
    if (isPhantomSilenceHallucination(candidate, lastConfidence)) {
      accumulatedFinal = '';
      return;
    }
    deliveredFinal = true;
    try {
      recognition.stop();
    } catch {
      // ignore
    }
    params.onFinal(candidate);
  };

  recognition.onspeechstart = () => {
    clearSilenceTimer();
    params.onSpeechStart?.();
  };

  recognition.onspeechend = () => {
    params.onSpeechEnd?.();
  };

  recognition.onresult = (event) => {
    if (deliveredFinal || stoppedManually) return;
    clearSilenceTimer();

    let interim = '';
    let finals = '';
    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      const alt = res[0];
      if (!alt) continue;
      if (res.isFinal) {
        finals += `${alt.transcript} `;
        if (typeof alt.confidence === 'number') {
          lastConfidence = alt.confidence;
        }
      } else {
        interim += alt.transcript;
      }
    }

    accumulatedFinal = finals.trim();
    const livePreview = `${accumulatedFinal} ${interim}`.trim();
    if (livePreview && !isPhantomSilenceHallucination(livePreview, lastConfidence)) {
      params.onInterim?.(livePreview);
    }

    // Wait 1.65s after finalized segment (or pause) before submitting so mid-sentence pauses aren't cut off
    if (accumulatedFinal && !interim.trim()) {
      silenceTimer = window.setTimeout(commitIfReady, PAUSE_TOLERANCE_MS);
    }
  };

  recognition.onerror = (event) => {
    clearSilenceTimer();
    params.onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    clearSilenceTimer();
    params.onSpeechEnd?.();
    if (!deliveredFinal && !stoppedManually && accumulatedFinal.trim()) {
      const candidate = accumulatedFinal.trim();
      if (!isPhantomSilenceHallucination(candidate, lastConfidence)) {
        deliveredFinal = true;
        params.onFinal(candidate);
      }
    }
    params.onEnd();
  };

  try {
    recognition.start();
  } catch {
    params.onError('start_failed');
    params.onEnd();
    return null;
  }

  return () => {
    stoppedManually = true;
    clearSilenceTimer();
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}
